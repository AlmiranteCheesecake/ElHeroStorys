import * as THREE from 'three';
import type { Collider } from '@dimforge/rapier3d-compat';
import { RAPIER, type Fisica } from '../../core/fisica';
import { config } from '../../data/config';
import { Pool } from '../../core/pool';

interface Bala {
  malha: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  vida: number;
  dano: number;
  origem: THREE.Vector3;
  dono: Collider | null;
}

interface Faisca {
  malha: THREE.Mesh;
  vida: number;
}

const VIDA_FAISCA = 0.15;

/**
 * Balas dos inimigos: esferas visíveis que voam devagar. Cada passo, a bala
 * faz um raio do ponto anterior ao novo, então não atravessa parede.
 * Balas e faíscas vêm de pools (nada é criado durante o tiroteio).
 */
export class Projeteis {
  private balas: Pool<Bala>;
  private faiscas: Pool<Faisca>;
  private geoBala = new THREE.SphereGeometry(config.projeteis.raio, 8, 8);
  private matBala = new THREE.MeshBasicMaterial({ color: 0xffb040 });
  private geoFaisca = new THREE.SphereGeometry(0.07, 6, 6);
  private matFaisca = new THREE.MeshBasicMaterial({ color: 0xffe08a });

  constructor(
    private cena: THREE.Scene,
    private fisica: Fisica,
    /** Diz se um colisor é inimigo (as balas passam por eles). */
    private ehInimigo: (handle: number) => boolean,
  ) {
    const n = config.projeteis.quantidade;
    this.balas = new Pool<Bala>(() => {
      const malha = new THREE.Mesh(this.geoBala, this.matBala);
      malha.visible = false;
      cena.add(malha);
      return { malha, pos: new THREE.Vector3(), vel: new THREE.Vector3(), vida: 0, dano: 0, origem: new THREE.Vector3(), dono: null };
    }, n);
    this.faiscas = new Pool<Faisca>(() => {
      const malha = new THREE.Mesh(this.geoFaisca, this.matFaisca);
      malha.visible = false;
      cena.add(malha);
      return { malha, vida: 0 };
    }, n);
  }

  /** Dispara uma bala de `origem` na direção `dir` (normalizada). Sem bala livre, não faz nada. */
  disparar(origem: THREE.Vector3, dir: THREE.Vector3, dano: number, dono: Collider): void {
    const b = this.balas.pegar();
    if (!b) return;
    b.pos.copy(origem);
    b.origem.copy(origem);
    b.vel.copy(dir).multiplyScalar(config.projeteis.velocidade);
    b.vida = config.projeteis.vida;
    b.dano = dano;
    b.dono = dono;
    b.malha.position.copy(origem);
    b.malha.visible = true;
  }

  /**
   * Anda com as balas. `aoAcertarAlvo(dano, origem)` roda quando uma bala pega o Kaze.
   * `handleAlvo` é o colisor do Kaze.
   */
  atualizar(dt: number, handleAlvo: number, aoAcertarAlvo: (dano: number, origem: THREE.Vector3) => void): void {
    for (const b of this.balas.lista()) {
      const anterior = b.pos.clone();
      b.pos.addScaledVector(b.vel, dt);
      b.vida -= dt;
      const seg = b.pos.clone().sub(anterior);
      const len = seg.length();
      let acertou = false;
      if (len > 0) {
        seg.divideScalar(len);
        const dono = b.dono;
        const hit = this.fisica.mundo.castRay(
          new RAPIER.Ray(anterior, seg),
          len,
          true,
          undefined,
          undefined,
          dono ?? undefined,
          undefined,
          (c) => !this.ehInimigo(c.handle),
        );
        if (hit) {
          acertou = true;
          if (hit.collider.handle === handleAlvo) {
            aoAcertarAlvo(b.dano, b.origem);
          } else {
            this.faisca(anterior.clone().addScaledVector(seg, hit.timeOfImpact));
          }
        }
      }
      if (acertou || b.vida <= 0) {
        b.malha.visible = false;
        b.dono = null;
        this.balas.devolver(b);
      } else {
        b.malha.position.copy(b.pos);
      }
    }

    for (const f of this.faiscas.lista()) {
      f.vida -= dt;
      if (f.vida <= 0) {
        f.malha.visible = false;
        this.faiscas.devolver(f);
      } else {
        f.malha.scale.setScalar(f.vida / VIDA_FAISCA);
      }
    }
  }

  private faisca(ponto: THREE.Vector3): void {
    const f = this.faiscas.pegar();
    if (!f) return;
    f.vida = VIDA_FAISCA;
    f.malha.position.copy(ponto);
    f.malha.scale.setScalar(1);
    f.malha.visible = true;
  }

  liberar(): void {
    for (const b of this.balas.lista()) this.cena.remove(b.malha);
    for (const f of this.faiscas.lista()) this.cena.remove(f.malha);
    this.geoBala.dispose();
    this.matBala.dispose();
    this.geoFaisca.dispose();
    this.matFaisca.dispose();
  }
}
