import * as THREE from 'three';
import type { Audio } from '../core/audio';
import { SONS, umDe } from '../core/sons';
import type { Kaze } from '../personagens/kaze';
import type { Arma } from '../armas/arma';
import { config } from '../data/config';

/** Passos do Kaze: intervalo entre um passo e outro, andando e correndo (s). */
const PASSO_ANDAR = 0.5;
const PASSO_CORRER = 0.33;

/**
 * Sons da fase que dependem do estado do Kaze e da arma: pulo, pouso, passos, jetpack,
 * escudo, tiro, recarga e arma vazia, além dos ambientes em loop.
 * A fase chama `aoPasso` a cada passo de física e `aoArma` depois do passo da arma.
 */
export class SonsFase {
  private jetpackAntes = false;
  private loopJetpack: { fonte: AudioBufferSourceNode; ganho: GainNode } | null = null;
  /** Tempo até o próximo bip de aviso de combustível baixo (s). */
  private tempoAviso = 0;
  private escudoAntes = 0;
  private tempoPasso = 0;
  private ambientes: AudioBufferSourceNode[] = [];

  constructor(private audio: Audio) {}

  aoPasso(dt: number, kaze: Kaze): void {
    if (kaze.pulou) this.audio.tocar(SONS.pulo, 'efeitos', 0.7);
    if (kaze.pousouVelocidade > 2) this.audio.tocar(SONS.aterrissagem, 'efeitos', Math.min(1, kaze.pousouVelocidade / 10));

    // Jetpack: ligar, manter em loop enquanto voa, desligar ao pousar.
    if (kaze.usandoJetpack && !this.jetpackAntes) {
      this.audio.tocar(SONS.jetpackLigar, 'efeitos', 0.7);
      this.loopJetpack = this.audio.tocarLoop(SONS.jetpackLoop, 'efeitos', 0.4);
    } else if (!kaze.usandoJetpack && this.jetpackAntes) {
      this.loopJetpack?.fonte.stop();
      this.loopJetpack = null;
      this.audio.tocar(SONS.jetpackDesligar, 'efeitos', 0.6);
    }
    this.jetpackAntes = kaze.usandoJetpack;

    // O som do jetpack acompanha o combustível (mais grave e mais fraco quando está acabando).
    const frac = kaze.combustivel / config.jetpack.combustivelMaximo;
    if (this.loopJetpack && kaze.usandoJetpack) {
      this.loopJetpack.ganho.gain.value = 0.2 + 0.4 * frac; // o canal de efeitos já aplica o volume das Configurações
      this.loopJetpack.fonte.playbackRate.value = 0.85 + 0.25 * frac;
    }
    // Aviso: um bip a cada 0,7 s enquanto voa com pouco combustível.
    if (kaze.usandoJetpack && frac < config.feel.avisoCombustivel) {
      this.tempoAviso -= dt;
      if (this.tempoAviso <= 0) {
        this.tempoAviso = 0.7;
        this.audio.tocar(SONS.armaVazia, 'efeitos', 0.35, 1.5);
      }
    } else {
      this.tempoAviso = 0;
    }

    // Escudo: ativar quando o tempo sobe do zero; acabar quando volta a zero.
    if (kaze.escudoAtivo > 0 && this.escudoAntes <= 0) this.audio.tocar(SONS.escudoAtivar, 'efeitos', 0.7);
    if (kaze.escudoAtivo <= 0 && this.escudoAntes > 0) this.audio.tocar(SONS.escudoAcabar, 'efeitos', 0.6);
    this.escudoAntes = kaze.escudoAtivo;

    // Passos: só no chão, andando ou correndo.
    if (kaze.noChao && (kaze.andando || kaze.correndo)) {
      this.tempoPasso -= dt;
      if (this.tempoPasso <= 0) {
        this.tempoPasso = kaze.correndo ? PASSO_CORRER : PASSO_ANDAR;
        this.audio.tocar(umDe(SONS.passoConcreto), 'efeitos', 0.45);
      }
    } else {
      this.tempoPasso = 0;
    }
  }

  /** Eventos da arma neste passo (tiro, recarga, arma vazia). */
  aoArma(arma: Arma): void {
    switch (arma.evento) {
      case 'tiro':
        // Variação de tom pequena: cada tiro soa um pouco diferente.
        this.audio.tocar(umDe(SONS.tiroFuzil), 'efeitos', 0.8, 0.94 + Math.random() * 0.12);
        break;
      case 'recarga':
        this.audio.tocar(SONS.recargaFuzil, 'efeitos', 0.8);
        break;
      case 'vazia':
        this.audio.tocar(SONS.armaVazia, 'efeitos', 0.7);
        break;
    }
  }

  /** Escudo bloqueou um tiro. */
  aoBloquearTiro(): void {
    this.audio.tocar(SONS.escudoBloquear, 'efeitos', 0.8);
  }

  /** Ambientes em loop da cidade (vento, cidade à noite, sirene ao longe, fogo). */
  iniciarAmbiente(pos?: THREE.Vector3): void {
    this.pararAmbiente();
    const loops: [string, number][] = [
      [SONS.ambVento, 0.25],
      [SONS.ambCidade, 0.3],
      [SONS.ambSirene, 0.12],
    ];
    for (const [url, vol] of loops) {
      const fonte = this.audio.tocar(url, 'efeitos', vol);
      if (fonte) {
        fonte.loop = true;
        this.ambientes.push(fonte);
      }
    }
    if (pos) {
      const fogo = this.audio.tocarEm(SONS.ambFogo, pos, 1.2);
      if (fogo) {
        fogo.loop = true;
        this.ambientes.push(fogo);
      }
    }
  }

  pararAmbiente(): void {
    for (const f of this.ambientes) f.stop();
    this.ambientes = [];
    this.loopJetpack?.fonte.stop();
    this.loopJetpack = null;
    this.jetpackAntes = false;
  }
}
