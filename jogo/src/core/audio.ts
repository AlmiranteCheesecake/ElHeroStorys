import * as THREE from 'three';
import { config } from '../data/config';

/** Tempo do fade da música (s). */
const FADE_MUSICA = 1.2;

export type Canal = 'musica' | 'efeitos' | 'voz';

/**
 * Áudio com Web Audio: um volume geral e um por canal (música, efeitos, voz).
 * O AudioContext só pode começar depois de um clique; chame `destravar()` no
 * primeiro botão.
 *
 * Dois contextos: `contexto` (jogo: música, vozes, efeitos da fase) e
 * `contextoUi` (sons dos menus). Pausar o jogo suspende só o primeiro, então
 * tudo o que soa na fase congela no lugar e os botões da Pausa continuam com som.
 */
export class Audio {
  readonly contexto = new AudioContext();
  private contextoUi = new AudioContext();
  private geralUi: GainNode;
  private pausado = false;
  private geral: GainNode;
  private canais: Record<Canal, GainNode>;
  private buffers = new Map<string, AudioBuffer>();
  private musicaAtual: AudioBufferSourceNode | null = null;
  private ganhoMusica: GainNode | null = null;

  constructor() {
    this.geral = this.contexto.createGain();
    this.geral.connect(this.contexto.destination);
    this.geralUi = this.contextoUi.createGain();
    this.geralUi.connect(this.contextoUi.destination);
    this.canais = {
      musica: this.criarCanal(),
      efeitos: this.criarCanal(),
      voz: this.criarCanal(),
    };
    this.aplicarVolumes();
  }

  private criarCanal(): GainNode {
    const g = this.contexto.createGain();
    g.connect(this.geral);
    return g;
  }

  destravar(): void {
    if (this.contexto.state === 'suspended' && !this.pausado) void this.contexto.resume();
    if (this.contextoUi.state === 'suspended') void this.contextoUi.resume();
  }

  /** Congela tudo o que toca no jogo (Pausa, Derrota). */
  pausarJogo(): void {
    this.pausado = true;
    if (this.contexto.state === 'running') void this.contexto.suspend();
  }

  retomarJogo(): void {
    this.pausado = false;
    if (this.contexto.state === 'suspended') void this.contexto.resume();
  }

  /** Relê os volumes do config (chame depois de mudar nas Configurações). */
  aplicarVolumes(): void {
    this.geral.gain.value = config.audio.geral;
    this.canais.musica.gain.value = config.audio.musica;
    this.canais.efeitos.gain.value = config.audio.efeitos;
    this.canais.voz.gain.value = config.audio.voz;
    // Sons dos menus contam como efeitos.
    this.geralUi.gain.value = config.audio.geral * config.audio.efeitos;
  }

  /** Decodifica bytes já baixados (pré-carga) e guarda com a URL como nome. */
  async decodificar(url: string, dados: ArrayBuffer): Promise<AudioBuffer> {
    const buffer = await this.contexto.decodeAudioData(dados);
    this.buffers.set(url, buffer);
    return buffer;
  }

  tem(url: string): boolean {
    return this.buffers.has(url);
  }

  /**
   * Sons de interface provisórios, sintetizados (sem arquivo).
   * Trocar pelos do Kenney Interface Sounds quando entrarem em public/assets/audio/sfx.
   */
  bip(tipo: 'passar' | 'clicar' | 'voltar' | 'escudo'): void {
    // O escudo é som do jogo; os outros são de menu e tocam mesmo com o jogo pausado.
    const ctx = tipo === 'escudo' ? this.contexto : this.contextoUi;
    const saida = tipo === 'escudo' ? this.canais.efeitos : this.geralUi;
    if (ctx.state !== 'running') return;
    const agora = ctx.currentTime;
    if ((tipo === 'passar' || tipo === 'escudo') && agora - this.ultimoBip < 0.03) return;
    this.ultimoBip = agora;

    const som = {
      passar: { onda: 'triangle', de: 900, ate: 1100, dur: 0.045, vol: 0.12 },
      clicar: { onda: 'square', de: 520, ate: 780, dur: 0.08, vol: 0.08 },
      voltar: { onda: 'square', de: 600, ate: 330, dur: 0.09, vol: 0.08 },
      // Impacto no escudo: provisório, um estalo agudo.
      escudo: { onda: 'sawtooth', de: 1400, ate: 700, dur: 0.12, vol: 0.1 },
    }[tipo];
    const osc = ctx.createOscillator();
    const ganho = ctx.createGain();
    osc.type = som.onda as OscillatorType;
    osc.frequency.setValueAtTime(som.de, agora);
    osc.frequency.exponentialRampToValueAtTime(som.ate, agora + som.dur);
    ganho.gain.setValueAtTime(som.vol, agora);
    ganho.gain.exponentialRampToValueAtTime(0.0001, agora + som.dur);
    osc.connect(ganho).connect(saida);
    osc.start(agora);
    osc.stop(agora + som.dur + 0.02);
  }
  private ultimoBip = 0;

  async carregar(url: string): Promise<AudioBuffer> {
    const existente = this.buffers.get(url);
    if (existente) return existente;
    const resposta = await fetch(url);
    const buffer = await this.contexto.decodeAudioData(await resposta.arrayBuffer());
    this.buffers.set(url, buffer);
    return buffer;
  }

  /** Toca um som já carregado. Retorna o nó, para parar se precisar. */
  tocar(url: string, canal: Canal = 'efeitos', volume = 1, taxa = 1): AudioBufferSourceNode | null {
    const buffer = this.buffers.get(url);
    if (!buffer) return null;
    const fonte = this.contexto.createBufferSource();
    const ganho = this.contexto.createGain();
    ganho.gain.value = volume;
    fonte.buffer = buffer;
    fonte.playbackRate.value = taxa; // tom: mais alto com taxa > 1
    fonte.connect(ganho).connect(this.canais[canal]);
    fonte.start();
    return fonte;
  }

  /**
   * Loop com ganho próprio (ex.: jetpack, que acompanha o combustível). Devolve a fonte e o
   * ganho: mude `ganho.gain.value` para ajustar o volume. Pare com `fonte.stop()`.
   */
  tocarLoop(url: string, canal: Canal = 'efeitos', volume = 1): { fonte: AudioBufferSourceNode; ganho: GainNode } | null {
    const buffer = this.buffers.get(url);
    if (!buffer) return null;
    const fonte = this.contexto.createBufferSource();
    const ganho = this.contexto.createGain();
    ganho.gain.value = volume;
    fonte.buffer = buffer;
    fonte.loop = true;
    fonte.connect(ganho).connect(this.canais[canal]);
    fonte.start();
    return { fonte, ganho };
  }

  /**
   * Toca um som na posição `pos` do mundo (áudio 3D): fica mais baixo ao longe e vem
   * do lado certo. Usa o ouvinte definido por `atualizarOuvinte`.
   */
  tocarEm(url: string, pos: THREE.Vector3, volume = 1, canal: Canal = 'efeitos', taxa = 1): AudioBufferSourceNode | null {
    const buffer = this.buffers.get(url);
    if (!buffer) return null;
    const ctx = this.contexto;
    const fonte = ctx.createBufferSource();
    const ganho = ctx.createGain();
    const painel = ctx.createPanner();
    ganho.gain.value = volume;
    painel.panningModel = 'HRTF';
    painel.distanceModel = 'inverse';
    painel.refDistance = 4;
    painel.rolloffFactor = 1.2;
    painel.positionX.value = pos.x;
    painel.positionY.value = pos.y;
    painel.positionZ.value = pos.z;
    fonte.buffer = buffer;
    fonte.playbackRate.value = taxa;
    fonte.connect(ganho).connect(painel).connect(this.canais[canal]);
    fonte.start();
    return fonte;
  }

  /** Posição e direção para onde o ouvinte (a câmera) está olhando. Chame a cada quadro. */
  atualizarOuvinte(pos: THREE.Vector3, frente: THREE.Vector3): void {
    const l = this.contexto.listener;
    l.positionX.value = pos.x;
    l.positionY.value = pos.y;
    l.positionZ.value = pos.z;
    l.forwardX.value = frente.x;
    l.forwardY.value = frente.y;
    l.forwardZ.value = frente.z;
    l.upX.value = 0;
    l.upY.value = 1;
    l.upZ.value = 0;
  }

  /**
   * Toca em loop (ambiente, música). Se já está tocando a mesma música, não reinicia.
   * Troca com transição: a anterior desce e a nova sobe em ~1,2 s.
   */
  tocarMusica(url: string): void {
    if (this.musicaUrl === url && this.musicaAtual) return;
    this.pararMusica();
    this.musicaUrl = url;
    const buffer = this.buffers.get(url);
    if (!buffer) return;
    const ctx = this.contexto;
    const fonte = ctx.createBufferSource();
    const ganho = ctx.createGain();
    fonte.buffer = buffer;
    fonte.loop = true;
    ganho.gain.setValueAtTime(0, ctx.currentTime);
    ganho.gain.linearRampToValueAtTime(1, ctx.currentTime + FADE_MUSICA);
    fonte.connect(ganho).connect(this.canais.musica);
    fonte.start();
    this.musicaAtual = fonte;
    this.ganhoMusica = ganho;
  }

  /** Para a música com fade (a fonte é descartada no fim do fade). */
  pararMusica(): void {
    const fonte = this.musicaAtual;
    const ganho = this.ganhoMusica;
    if (fonte && ganho) {
      const ctx = this.contexto;
      const t = ctx.currentTime;
      ganho.gain.cancelScheduledValues(t);
      ganho.gain.setValueAtTime(ganho.gain.value, t);
      ganho.gain.linearRampToValueAtTime(0, t + FADE_MUSICA);
      fonte.stop(t + FADE_MUSICA + 0.05);
    }
    this.musicaAtual = null;
    this.ganhoMusica = null;
    this.musicaUrl = '';
  }
  private musicaUrl = '';
}
