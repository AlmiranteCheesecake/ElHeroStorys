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

/** Escudo para bloquear balas: esfera do escudo e só a parte da frente (cone de `cosAngulo`). */
export interface Bloqueio {
  centro: THREE.Vector3;
  frente: THREE.Vector3;
  raio: number;
  cosAngulo: number;
  aoBloquear(ponto: THREE.Vector3): void;
}

const VIDA_FAISCA = 0.15;

/**
 * Balas dos inimigos: esferas visíveis que voam devagar. Cada passo, a bala
 * faz um raio do ponto anterior ao novo, então não atravessa parede. Com o escudo
 * ativo, a bala é barrada antes de chegar ao Kaze. Balas e faíscas vêm de pools.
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

  /** Chamado quando uma bala sai (para o som). */
  aoDisparar: ((origem: THREE.Vector3) => void) | null = null;

  /** Dispara uma bala de `origem` na direção `dir` (normalizada). Sem bala livre, não faz nada. */
  disparar(origem: THREE.Vector3, dir: THREE.Vector3, dano: number, dono: Collider): void {
    const b = this.balas.pegar();
    if (!b) return;
    this.aoDisparar?.(origem);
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
   * Anda com as balas. `aoAcertarAlvo(dano, origem)` roda quando uma bala pega o Kaze
   * (`handleAlvo` é o colisor dele). `escudo`, se ativo, barra as balas da frente.
   */
  atualizar(
    dt: number,
    handleAlvo: number,
    aoAcertarAlvo: (dano: number, origem: THREE.Vector3) => void,
    escudo: Bloqueio | null = null,
  ): void {
    for (const b of this.balas.lista()) {
      const anterior = b.pos.clone();
      b.pos.addScaledVector(b.vel, dt);
      b.vida -= dt;
      const seg = b.pos.clone().sub(anterior);
      const len = seg.length();
      let acertou = false;

      // 1. O escudo: a bala que entra na calota da frente é barrada.
      if (escudo && len > 0) {
        const p = entradaNaEsfera(anterior, b.pos, escudo.centro, escudo.raio);
        if (p && p.clone().sub(escudo.centro).normalize().dot(escudo.frente) >= escudo.cosAngulo) {
          escudo.aoBloquear(p);
          this.faisca(p);
          acertou = true;
        }
      }

      // 2. O resto: raio do passo, contra o Kaze ou o cenário.
      if (!acertou && len > 0) {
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

  /** Faísca num ponto (impacto de bala em cenário ou no escudo). */
  faisca(ponto: THREE.Vector3): void {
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

/**
 * Ponto em que o segmento a→b entra na esfera (centro, raio), se entrar; null se não.
 * Só conta a entrada (não quem já começou dentro da esfera).
 */
function entradaNaEsfera(a: THREE.Vector3, b: THREE.Vector3, centro: THREE.Vector3, raio: number): THREE.Vector3 | null {
  const d = b.clone().sub(a);
  const f = a.clone().sub(centro);
  const A = d.dot(d);
  const B = 2 * f.dot(d);
  const C = f.dot(f) - raio * raio;
  const disc = B * B - 4 * A * C;
  if (disc < 0 || A === 0) return null;
  const t = (-B - Math.sqrt(disc)) / (2 * A);
  if (t < 0 || t > 1) return null;
  return a.clone().addScaledVector(d, t);
}
