import * as THREE from 'three';
import type { Audio } from '../core/audio';
import { SONS, umDe } from '../core/sons';
import type { Kaze } from '../personagens/kaze';
import type { Arma } from '../armas/arma';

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
  private loopJetpack: AudioBufferSourceNode | null = null;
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
      this.loopJetpack = this.audio.tocar(SONS.jetpackLoop, 'efeitos', 0.4);
      if (this.loopJetpack) this.loopJetpack.loop = true;
    } else if (!kaze.usandoJetpack && this.jetpackAntes) {
      this.loopJetpack?.stop();
      this.loopJetpack = null;
      this.audio.tocar(SONS.jetpackDesligar, 'efeitos', 0.6);
    }
    this.jetpackAntes = kaze.usandoJetpack;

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
        this.audio.tocar(umDe(SONS.tiroFuzil), 'efeitos', 0.8);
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
    this.loopJetpack?.stop();
    this.loopJetpack = null;
    this.jetpackAntes = false;
  }
}
