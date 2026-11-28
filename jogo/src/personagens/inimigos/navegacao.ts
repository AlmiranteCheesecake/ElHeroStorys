import * as THREE from 'three';
import type { Collider } from '@dimforge/rapier3d-compat';
import { RAPIER, type Fisica } from '../../core/fisica';

/** Tamanho de cada célula da grade (m). */
const CELULA = 0.5;
/** Raio do agente: célula bloqueada se uma esfera desse raio encostar em algum obstáculo. */
const RAIO_AGENTE = 0.45;
/** Altura do teste (acima do chão, para não contar o próprio chão). */
const ALTURA_TESTE = 0.9;
const IDENTIDADE = { x: 0, y: 0, z: 0, w: 1 };
const LIMITE_BUSCA = 6000;

export interface Limites {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Grade de navegação simples. Montada uma vez a partir dos colisores fixos do mapa
 * (paredes, caixas, carros): cada célula é testada com uma esfera. O caminho é A* de 4 vizinhos.
 * Confiável para o mapa de greybox; não precisa de navmesh.
 */
export class Grade {
  private nx: number;
  private nz: number;
  private bloqueada: Uint8Array;
  private bola = new RAPIER.Ball(RAIO_AGENTE);

  constructor(
    private fisica: Fisica,
    limites: Limites,
    /** Colisor a ignorar ao montar (o próprio Kaze). */
    ignorar: Collider,
  ) {
    this.origemX = limites.minX;
    this.origemZ = limites.minZ;
    this.nx = Math.ceil((limites.maxX - limites.minX) / CELULA);
    this.nz = Math.ceil((limites.maxZ - limites.minZ) / CELULA);
    this.bloqueada = new Uint8Array(this.nx * this.nz);
    for (let i = 0; i < this.nx; i++) {
      for (let j = 0; j < this.nz; j++) {
        const x = this.origemX + (i + 0.5) * CELULA;
        const z = this.origemZ + (j + 0.5) * CELULA;
        const achou = this.fisica.mundo.intersectionWithShape(
          { x, y: ALTURA_TESTE, z },
          IDENTIDADE,
          this.bola,
          undefined,
          undefined,
          ignorar,
        );
        this.bloqueada[i * this.nz + j] = achou ? 1 : 0;
      }
    }
  }

  private origemX: number;
  private origemZ: number;

  private indice(x: number, z: number): { i: number; j: number } {
    return {
      i: Math.floor((x - this.origemX) / CELULA),
      j: Math.floor((z - this.origemZ) / CELULA),
    };
  }

  private dentro(i: number, j: number): boolean {
    return i >= 0 && j >= 0 && i < this.nx && j < this.nz;
  }

  private livre(i: number, j: number): boolean {
    return this.dentro(i, j) && this.bloqueada[i * this.nz + j] === 0;
  }

  private centro(i: number, j: number): THREE.Vector3 {
    return new THREE.Vector3(this.origemX + (i + 0.5) * CELULA, 0, this.origemZ + (j + 0.5) * CELULA);
  }

  /**
   * Caminho de `de` até `para` (pontos no chão, sem o ponto inicial). Se o destino cair
   * numa célula bloqueada, vai até a célula livre mais perto dele. Null se não achar.
   */
  caminho(de: THREE.Vector3, para: THREE.Vector3): THREE.Vector3[] | null {
    const s = this.indice(de.x, de.z);
    let g = this.indice(para.x, para.z);
    if (!this.livre(s.i, s.j)) return null;
    if (!this.livre(g.i, g.j)) {
      const perto = this.livreMaisPerto(g.i, g.j);
      if (!perto) return null;
      g = perto;
    }
    if (s.i === g.i && s.j === g.j) return [];

    const total = this.nx * this.nz;
    const inicio = s.i * this.nz + s.j;
    const fim = g.i * this.nz + g.j;
    const custo = new Float32Array(total).fill(Infinity);
    const veio = new Int32Array(total).fill(-1);
    const fechado = new Uint8Array(total);
    const heap = new Heap();
    custo[inicio] = 0;
    heap.push(0, inicio);
    let passos = 0;

    while (heap.size > 0 && passos++ < LIMITE_BUSCA) {
      const atual = heap.pop()!;
      if (fechado[atual]) continue;
      if (atual === fim) break;
      fechado[atual] = 1;
      const i = Math.floor(atual / this.nz);
      const j = atual % this.nz;
      const vizinhos: [number, number][] = [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ];
      for (const [vi, vj] of vizinhos) {
        if (!this.livre(vi, vj)) continue;
        const v = vi * this.nz + vj;
        const novo = custo[atual] + 1;
        if (novo < custo[v]) {
          custo[v] = novo;
          veio[v] = atual;
          const h = Math.abs(vi - g.i) + Math.abs(vj - g.j);
          heap.push(novo + h, v);
        }
      }
    }

    if (veio[fim] === -1 && fim !== inicio) return null;
    const rota: THREE.Vector3[] = [];
    let no = fim;
    while (no !== inicio && no !== -1) {
      rota.push(this.centro(Math.floor(no / this.nz), no % this.nz));
      no = veio[no];
    }
    return rota.reverse();
  }

  private livreMaisPerto(i: number, j: number): { i: number; j: number } | null {
    for (let r = 1; r <= 6; r++) {
      for (let di = -r; di <= r; di++) {
        for (let dj = -r; dj <= r; dj++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          if (this.livre(i + di, j + dj)) return { i: i + di, j: j + dj };
        }
      }
    }
    return null;
  }
}

/** Heap mínimo simples para o A*. */
class Heap {
  private itens: { p: number; v: number }[] = [];

  get size(): number {
    return this.itens.length;
  }

  push(p: number, v: number): void {
    const a = this.itens;
    a.push({ p, v });
    let k = a.length - 1;
    while (k > 0) {
      const pai = (k - 1) >> 1;
      if (a[pai].p <= a[k].p) break;
      [a[pai], a[k]] = [a[k], a[pai]];
      k = pai;
    }
  }

  pop(): number | undefined {
    const a = this.itens;
    if (a.length === 0) return undefined;
    const topo = a[0];
    const ultimo = a.pop()!;
    if (a.length > 0) {
      a[0] = ultimo;
      let k = 0;
      for (;;) {
        const e = 2 * k + 1;
        const d = e + 1;
        let menor = k;
        if (e < a.length && a[e].p < a[menor].p) menor = e;
        if (d < a.length && a[d].p < a[menor].p) menor = d;
        if (menor === k) break;
        [a[menor], a[k]] = [a[k], a[menor]];
        k = menor;
      }
    }
    return topo.v;
  }
}
