import type * as THREE from 'three';
import type { Hud } from './hud';
import type { Layout } from './layout';

/** O que o tutorial precisa saber a cada passo de física. */
export interface EstadoTutorial {
  /** Pés do Kaze no mundo. */
  posicao: THREE.Vector3;
  /** Olhar da câmera, em radianos. */
  yaw: number;
  andando: boolean;
  correndo: boolean;
  /** Pulou neste passo. */
  pulou: boolean;
  mirando: boolean;
  /** Recarga em andamento. */
  recarregando: boolean;
}

type Etapa = 'andar' | 'correr' | 'pular' | 'mirar' | 'atirar' | 'recarregar';
const ORDEM: Etapa[] = ['andar', 'correr', 'pular', 'mirar', 'atirar', 'recarregar'];

/** Quanto, de cada ação, conta como feita. */
const ANDAR_METROS = 2;
const GIRO_RAD = 0.4;
const TEMPO_CORRER = 0.5;
const TEMPO_MIRAR = 0.3;
/** Pausa entre uma dica sumir e a próxima aparecer (s). */
const PAUSA_ENTRE_DICAS = 0.8;

/**
 * Trecho do telhado: uma dica por vez (andar e olhar → correr → pular → mirar →
 * atirar nos alvos → recarregar). Cada dica some quando o jogador faz a ação.
 * Quando os alvos caem, `aoAlvosCompletos` abre a saída.
 */
export class Tutorial {
  /** Dispara uma vez, quando o último alvo cai. */
  aoAlvosCompletos: () => void = () => {};
  /** Dispara quando o tutorial termina (depois de recarregar). */
  aoTerminar: () => void = () => {};

  private indice = 0;
  private pausa = -1;
  private abatidos = 0;
  private terminado = false;
  private andou = 0;
  private girou = 0;
  private tempoCorrendo = 0;
  private tempoMirando = 0;
  private ultimaPosicao: THREE.Vector3 | null = null;
  private ultimoYaw: number | null = null;

  constructor(
    private hud: Hud,
    private layout: Layout['tutorial'],
    private total: number,
  ) {}

  iniciar(): void {
    this.hud.mostrarObjetivo(this.layout.objetivos.inicio);
    this.mostrarEtapa();
  }

  get concluido(): boolean {
    return this.terminado;
  }

  /** Chamado pela fase quando um alvo cai. */
  alvoAbatido(): void {
    this.abatidos++;
    if (this.abatidos === this.total) {
      this.hud.mostrarObjetivo(this.layout.objetivos.saida);
      this.aoAlvosCompletos();
    }
    this.mostrarEtapa();
  }

  passo(dt: number, s: EstadoTutorial): void {
    if (this.terminado) return;

    // A pausa atrasa só a dica seguinte; o que o jogador fizer nela já conta.
    if (this.pausa >= 0) {
      this.pausa -= dt;
      if (this.pausa <= 0) {
        this.pausa = -1;
        this.mostrarEtapa();
      }
    }

    // Acumuladores de quanto o jogador já fez (medidos mesmo fora da etapa atual).
    if (this.ultimaPosicao) {
      if (s.andando) this.andou += s.posicao.distanceTo(this.ultimaPosicao);
    }
    this.ultimaPosicao = s.posicao.clone();
    if (this.ultimoYaw !== null) this.girou += Math.abs(wrap(s.yaw - this.ultimoYaw));
    this.ultimoYaw = s.yaw;
    // Tempo somado, não seguido: segurar Shift por 0,5 s no total já vale.
    if (s.correndo) this.tempoCorrendo += dt;
    if (s.mirando) this.tempoMirando += dt;

    const etapa = ORDEM[this.indice];
    let feito = false;
    switch (etapa) {
      case 'andar':
        feito = this.andou >= ANDAR_METROS && this.girou >= GIRO_RAD;
        break;
      case 'correr':
        feito = this.tempoCorrendo >= TEMPO_CORRER;
        break;
      case 'pular':
        feito = s.pulou;
        break;
      case 'mirar':
        feito = this.tempoMirando >= TEMPO_MIRAR;
        break;
      case 'atirar':
        feito = this.abatidos >= this.total;
        break;
      case 'recarregar':
        feito = s.recarregando;
        break;
    }
    if (feito) this.avancar();
  }

  private avancar(): void {
    this.indice++;
    if (this.indice >= ORDEM.length) {
      this.terminado = true;
      this.hud.mostrarDica(null);
      this.aoTerminar();
      return;
    }
    this.hud.mostrarDica(null);
    this.pausa = PAUSA_ENTRE_DICAS;
  }

  private mostrarEtapa(): void {
    // Durante a pausa entre dicas, a próxima ainda não aparece (ela entra quando a pausa acaba).
    if (this.terminado || this.pausa >= 0) return;
    const id = ORDEM[this.indice];
    const dica = this.layout.dicas.find((d) => d.id === id);
    if (!dica) return;
    const texto = dica.texto.replace('{abatidos}', String(this.abatidos)).replace('{total}', String(this.total));
    this.hud.mostrarDica(texto);
  }
}

/** Diferença de ângulo no intervalo (-π, π]. */
function wrap(a: number): number {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
