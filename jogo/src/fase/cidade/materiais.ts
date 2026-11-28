import * as THREE from 'three';

/**
 * Materiais estilizados da cidade: cores chapadas, pouco brilho e emissivos
 * só para janelas acesas, neon, fogo e os alvos. Cada cor vira um material
 * só (cache), para não criar um por prédio.
 */
export class Materiais {
  private paredes = new Map<string, THREE.MeshStandardMaterial>();
  private neons = new Map<string, THREE.MeshStandardMaterial>();

  readonly janelaAcesa = new THREE.MeshStandardMaterial({
    color: 0xffc46b,
    emissive: 0xffa040,
    emissiveIntensity: 1.4,
    roughness: 0.4,
  });
  readonly janelaApagada = new THREE.MeshStandardMaterial({ color: 0x1b2236, roughness: 0.35, metalness: 0.2 });
  readonly varanda = new THREE.MeshStandardMaterial({ color: 0x4a4f5e, roughness: 0.7, metalness: 0.4 });
  readonly asfalto = new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.95 });
  readonly calcada = new THREE.MeshStandardMaterial({ color: 0x6d7384, roughness: 0.9 });
  readonly faixa = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, emissive: 0x888888, emissiveIntensity: 0.4 });
  readonly concreto = new THREE.MeshStandardMaterial({ color: 0x5a5f6e, roughness: 0.9 });
  readonly metal = new THREE.MeshStandardMaterial({ color: 0x3f4450, roughness: 0.5, metalness: 0.6 });
  readonly madeira = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.85 });
  readonly barril = new THREE.MeshStandardMaterial({ color: 0x8a3b1e, roughness: 0.6, metalness: 0.3 });
  readonly barrilAceso = new THREE.MeshStandardMaterial({
    color: 0xff7a1a,
    emissive: 0xff5a10,
    emissiveIntensity: 3,
    roughness: 0.6,
  });
  readonly caixaDagua = new THREE.MeshStandardMaterial({ color: 0x9aa3b5, roughness: 0.7, metalness: 0.2 });
  readonly alvo = new THREE.MeshStandardMaterial({ color: 0xff4d4d, emissive: 0xff2020, emissiveIntensity: 0.6 });
  readonly placa = new THREE.MeshStandardMaterial({ color: 0xf2d65a, roughness: 0.6 });

  /** Parede com a cor do prédio (sem brilho). */
  parede(cor: string): THREE.MeshStandardMaterial {
    let m = this.paredes.get(cor);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: new THREE.Color(cor), roughness: 0.9 });
      this.paredes.set(cor, m);
    }
    return m;
  }

  /** Letreiro de neon: cor chapada que também brilha. */
  neon(cor: string): THREE.MeshStandardMaterial {
    let m = this.neons.get(cor);
    if (!m) {
      const c = new THREE.Color(cor);
      m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, roughness: 0.4 });
      this.neons.set(cor, m);
    }
    return m;
  }
}
