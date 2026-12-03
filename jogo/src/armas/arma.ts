import * as THREE from 'three';
import type { Collider } from '@dimforge/rapier3d-compat';
import { config } from '../data/config';
import type { Entrada } from '../core/entrada';
import { RAPIER, type Fisica } from '../core/fisica';

const GRAU = Math.PI / 180;

export interface Acerto {
  ponto: THREE.Vector3;
  colisor: Collider;
  dano: number;
  /** Normal da superfície no ponto, virada para quem atirou (para as faíscas e a marca). */
  normal: THREE.Vector3;
}

/** Como o Kaze está agora, para a dispersão e a origem do tiro. */
export interface EstadoTiro {
  mirando: boolean;
  correndo: boolean;
  andando: boolean;
  /** Ponta do cano, no mundo. */
  boca: THREE.Vector3;
}

/**
 * Fuzil do Kaze. Tiro por raio com correção de paralaxe:
 * 1. Um raio sai do centro da tela (é ali que a mira aponta) e acha o ponto do impacto.
 * 2. Outro raio sai da ponta do cano até esse ponto, e é ele que causa o dano.
 * Assim o tiro sai da arma e cai onde a mira está, mesmo com a câmera de lado.
 * Botão esquerdo atira (segurar = automático), R recarrega.
 */
export class Arma {
  pente = config.arma.pente;
  reserva = config.arma.reserva;
  /** Segundos restantes da recarga (0 = pronta). */
  recarregando = 0;
  /** Dispersão atual em graus (a mira usa para abrir e fechar). */
  dispersao = 0;
  /** Dispersão extra acumulada pelos tiros, que volta sozinha. */
  private abertura = 0;
  private desdeUltimoTiro = Infinity;
  /** Segundos sem nenhuma bala (pente e reserva vazios), para a reserva de emergência. */
  private semBalas = 0;

  /** Um tiro saiu (recuo da câmera e do fuzil). */
  aoAtirar: () => void = () => {};
  /**
   * Visual do tiro: `boca` é a ponta do cano, `fim` onde a bala parou (ou o alcance),
   * `acerto` é o que foi atingido (ou null).
   */
  aoTiro: (boca: THREE.Vector3, fim: THREE.Vector3, acerto: Acerto | null) => void = () => {};
  aoAcertar: (acerto: Acerto) => void = () => {};

  constructor(
    private fisica: Fisica,
    private colisorDono: Collider,
  ) {}

  /** O que aconteceu neste passo, para o som: 'tiro', 'recarga', 'vazia' ou null. */
  evento: 'tiro' | 'recarga' | 'vazia' | null = null;

  passo(dt: number, entrada: Entrada, camera: THREE.Camera, estado: EstadoTiro): void {
    const a = config.arma;
    this.evento = null;
    this.desdeUltimoTiro += dt;
    this.abertura = Math.max(0, this.abertura - a.recuperacaoAbertura * dt);
    this.dispersao = this.dispersaoBase(estado) + this.abertura;

    if (this.recarregando > 0) {
      this.recarregando -= dt;
      if (this.recarregando <= 0) {
        const falta = Math.min(a.pente - this.pente, this.reserva);
        this.pente += falta;
        this.reserva -= falta;
        this.recarregando = 0;
      }
      return;
    }

    // Munição de emergência: zerou tudo e ficou assim por um tempo, ganha uma reserva.
    if (this.pente === 0 && this.reserva === 0) {
      this.semBalas += dt;
      if (this.semBalas >= a.emergencia.tempo) {
        this.reserva = a.emergencia.balas;
        this.semBalas = 0;
      }
    } else {
      this.semBalas = 0;
    }

    const precisaRecarregar = this.pente === 0 || entrada.apertou('KeyR');
    if (precisaRecarregar && this.pente < a.pente && this.reserva > 0) {
      this.recarregando = a.tempoRecarga;
      this.evento = 'recarga';
      return;
    }

    if (entrada.segurando('Mouse0') && this.pente > 0 && this.desdeUltimoTiro >= 1 / a.cadencia) {
      this.desdeUltimoTiro = 0;
      this.pente--;
      this.abertura = Math.min(a.aberturaMaxima, this.abertura + a.aberturaPorTiro);
      this.atirar(camera, estado);
      this.evento = 'tiro';
    } else if (entrada.apertou('Mouse0') && this.pente === 0 && this.reserva === 0) {
      this.evento = 'vazia';
    }
  }

  /** Dispersão sem a abertura dos tiros: depende de parado, andando, correndo e de mirar. */
  private dispersaoBase(e: EstadoTiro): number {
    const s = config.arma.espalhamento;
    const base = e.correndo ? s.correndo : e.andando ? s.andando : s.parado;
    return e.mirando ? base * config.arma.fatorMirando : base;
  }

  private atirar(camera: THREE.Camera, estado: EstadoTiro): void {
    const a = config.arma;
    const origem = camera.getWorldPosition(new THREE.Vector3());
    const dir = camera.getWorldDirection(new THREE.Vector3());

    // Espalhamento aleatório dentro de um cone.
    const cone = this.dispersao * GRAU;
    const eixo = new THREE.Vector3().randomDirection().cross(dir).normalize();
    dir.applyAxisAngle(eixo, Math.random() * cone);

    this.aoAtirar();

    // 1. Onde a mira aponta: o primeiro obstáculo no centro da tela (ou o alcance).
    const centro = new RAPIER.Ray(origem, dir);
    const hitCentro = this.fisica.mundo.castRay(centro, a.alcance, true, undefined, undefined, this.colisorDono);
    const ponto = origem.clone().addScaledVector(dir, hitCentro ? hitCentro.timeOfImpact : a.alcance);

    // 2. Do cano até esse ponto: é este raio que acerta.
    const boca = estado.boca;
    const ate = ponto.clone().sub(boca);
    const distancia = ate.length();
    if (distancia < 0.05) return;
    ate.divideScalar(distancia);
    const raio = new RAPIER.Ray(boca, ate);
    const hit = this.fisica.mundo.castRay(raio, distancia + 0.05, true, undefined, undefined, this.colisorDono);
    const acerto: Acerto | null = hit
      ? {
          ponto: boca.clone().addScaledVector(ate, hit.timeOfImpact),
          colisor: hit.collider,
          dano: a.dano,
          normal: ate.clone().negate(),
        }
      : null;
    this.aoTiro(boca, acerto ? acerto.ponto : ponto, acerto);
    if (acerto) this.aoAcertar(acerto);
  }
}
