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
}

/**
 * Fuzil do Kaze: tiro por raio (hitscan) saindo do centro da tela.
 * Botão esquerdo atira (segurar = automático), R recarrega.
 */
export class Arma {
  pente = config.arma.pente;
  reserva = config.arma.reserva;
  /** Segundos restantes da recarga (0 = pronta). */
  recarregando = 0;
  private desdeUltimoTiro = Infinity;

  aoAtirar: () => void = () => {};
  aoAcertar: (acerto: Acerto) => void = () => {};

  constructor(
    private fisica: Fisica,
    private colisorDono: Collider,
  ) {}

  passo(dt: number, entrada: Entrada, camera: THREE.Camera, mirando: boolean): void {
    const a = config.arma;
    this.desdeUltimoTiro += dt;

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

    const precisaRecarregar = this.pente === 0 || entrada.apertou('KeyR');
    if (precisaRecarregar && this.pente < a.pente && this.reserva > 0) {
      this.recarregando = a.tempoRecarga;
      return;
    }

    if (entrada.segurando('Mouse0') && this.pente > 0 && this.desdeUltimoTiro >= 1 / a.cadencia) {
      this.desdeUltimoTiro = 0;
      this.pente--;
      this.atirar(camera, mirando);
    }
  }

  private atirar(camera: THREE.Camera, mirando: boolean): void {
    const a = config.arma;
    const origem = camera.getWorldPosition(new THREE.Vector3());
    const dir = camera.getWorldDirection(new THREE.Vector3());

    // Espalhamento aleatório dentro de um cone.
    const cone = (mirando ? a.espalhamentoMirando : a.espalhamento) * GRAU;
    const eixo = new THREE.Vector3().randomDirection().cross(dir).normalize();
    dir.applyAxisAngle(eixo, Math.random() * cone);

    this.aoAtirar();
    const raio = new RAPIER.Ray(origem, dir);
    const hit = this.fisica.mundo.castRay(raio, a.alcance, true, undefined, undefined, this.colisorDono);
    if (hit) {
      this.aoAcertar({
        ponto: origem.addScaledVector(dir, hit.timeOfImpact),
        colisor: hit.collider,
        dano: a.dano,
      });
    }
  }
}
