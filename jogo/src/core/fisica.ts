import RAPIER from '@dimforge/rapier3d-compat';
import { config } from '../data/config';

/** Inicia o WASM do Rapier. Precisa rodar uma vez antes de criar o mundo (tela Carregando). */
export async function iniciarRapier(): Promise<void> {
  await RAPIER.init();
}

/** Mundo da física de uma fase. */
export class Fisica {
  readonly mundo: RAPIER.World;

  constructor() {
    this.mundo = new RAPIER.World({ x: 0, y: config.fisica.gravidade, z: 0 });
  }

  passo(dt: number): void {
    this.mundo.gravity = { x: 0, y: config.fisica.gravidade, z: 0 };
    this.mundo.timestep = dt;
    this.mundo.step();
  }

  /** Caixa fixa (chão, parede, cobertura), com centro em (x, y, z) e medidas inteiras. */
  caixaFixa(x: number, y: number, z: number, largura: number, altura: number, profundidade: number): RAPIER.Collider {
    const corpo = this.mundo.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y, z));
    return this.mundo.createCollider(RAPIER.ColliderDesc.cuboid(largura / 2, altura / 2, profundidade / 2), corpo);
  }

  liberar(): void {
    this.mundo.free();
  }
}

export { RAPIER };
