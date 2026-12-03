import * as THREE from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Carregador } from '../core/carregador';

/** Modelos de personagem (GLB com esqueleto e animações), caminhos relativos a public/. */
export const MODELOS = {
  capangaAtirador: 'assets/modelos/personagens/capanga_atirador.glb',
  capangaTaco: 'assets/modelos/personagens/capanga_taco.glb',
  marretao: 'assets/modelos/personagens/marretao.glb',
  senhor: 'assets/modelos/personagens/senhor.glb',
} as const;

let carregador: Carregador | null = null;

/** Liga o carregador do jogo (com cache) ao módulo. Chame uma vez, ao criar o jogo. */
export function definirCarregador(c: Carregador): void {
  carregador = c;
}

/**
 * Uma cópia de um personagem animado. Cada cópia tem o próprio mixer, então
 * vários capangas podem estar em animações diferentes ao mesmo tempo.
 */
export class Modelo {
  readonly raiz: THREE.Object3D;
  private mixer: THREE.AnimationMixer;
  private acoes = new Map<string, THREE.AnimationAction>();
  private atual: THREE.AnimationAction | null = null;
  private materiais: THREE.MeshStandardMaterial[] = [];

  constructor(gltf: GLTF) {
    this.raiz = clone(gltf.scene);
    this.raiz.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        // Material próprio desta cópia, para o flash de acerto não afetar os outros inimigos.
        o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m instanceof THREE.MeshStandardMaterial) this.materiais.push(m);
        }
      }
    });
    this.mixer = new THREE.AnimationMixer(this.raiz);
    for (const clip of gltf.animations) this.acoes.set(clip.name, this.mixer.clipAction(clip));
  }

  temAnimacao(nome: string): boolean {
    return this.acoes.has(nome);
  }

  /**
   * Troca para a animação `nome` com transição suave (crossfade). `uma` = toca uma vez e
   * fica no último quadro (morte, dano). Sem efeito se já for a atual ou se não existir.
   */
  tocar(nome: string, opcoes: { uma?: boolean; fade?: number } = {}): void {
    const acao = this.acoes.get(nome);
    if (!acao || acao === this.atual) return;
    acao.reset();
    if (opcoes.uma) {
      acao.setLoop(THREE.LoopOnce, 1);
      acao.clampWhenFinished = true;
    } else {
      acao.setLoop(THREE.LoopRepeat, Infinity);
    }
    acao.play();
    this.atual?.crossFadeTo(acao, opcoes.fade ?? 0.2, false);
    this.atual = acao;
  }

  atualizar(dt: number): void {
    this.mixer.update(dt);
  }

  /** Flash branco na cópia (0 = normal, 1 = branco total). Usado no acerto. */
  piscar(intensidade: number): void {
    for (const m of this.materiais) {
      m.emissive.setRGB(1, 1, 1);
      m.emissiveIntensity = intensidade;
    }
  }
}

/** Uma cópia nova do modelo `url`. O GLB é baixado uma vez só (cache do carregador). */
export async function novoModelo(url: string): Promise<Modelo> {
  if (!carregador) throw new Error('Carregador de modelos não definido.');
  return new Modelo(await carregador.modelo(url));
}
