import { config } from '../data/config';

export type Canal = 'musica' | 'efeitos' | 'voz';

/**
 * Áudio com Web Audio: um volume geral e um por canal (música, efeitos, voz).
 * O AudioContext só pode começar depois de um clique; chame `destravar()` no
 * primeiro botão.
 */
export class Audio {
  readonly contexto = new AudioContext();
  private geral: GainNode;
  private canais: Record<Canal, GainNode>;
  private buffers = new Map<string, AudioBuffer>();
  private musicaAtual: AudioBufferSourceNode | null = null;

  constructor() {
    this.geral = this.contexto.createGain();
    this.geral.connect(this.contexto.destination);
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
    if (this.contexto.state === 'suspended') void this.contexto.resume();
  }

  /** Relê os volumes do config (chame depois de mudar nas Configurações). */
  aplicarVolumes(): void {
    this.geral.gain.value = config.audio.geral;
    this.canais.musica.gain.value = config.audio.musica;
    this.canais.efeitos.gain.value = config.audio.efeitos;
    this.canais.voz.gain.value = config.audio.voz;
  }

  async carregar(url: string): Promise<AudioBuffer> {
    const existente = this.buffers.get(url);
    if (existente) return existente;
    const resposta = await fetch(url);
    const buffer = await this.contexto.decodeAudioData(await resposta.arrayBuffer());
    this.buffers.set(url, buffer);
    return buffer;
  }

  /** Toca um som já carregado. Retorna o nó, para parar se precisar. */
  tocar(url: string, canal: Canal = 'efeitos', volume = 1): AudioBufferSourceNode | null {
    const buffer = this.buffers.get(url);
    if (!buffer) return null;
    const fonte = this.contexto.createBufferSource();
    const ganho = this.contexto.createGain();
    ganho.gain.value = volume;
    fonte.buffer = buffer;
    fonte.connect(ganho).connect(this.canais[canal]);
    fonte.start();
    return fonte;
  }

  tocarMusica(url: string): void {
    this.pararMusica();
    const fonte = this.tocar(url, 'musica');
    if (fonte) {
      fonte.loop = true;
      this.musicaAtual = fonte;
    }
  }

  pararMusica(): void {
    this.musicaAtual?.stop();
    this.musicaAtual = null;
  }
}
