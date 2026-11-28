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

  /**
   * Caixa fixa girada em volta do eixo X (rampas). `angulo` em radianos:
   * positivo inclina o lado -Z para cima.
   */
  caixaInclinada(
    x: number,
    y: number,
    z: number,
    largura: number,
    espessura: number,
    comprimento: number,
    angulo: number,
  ): RAPIER.Collider {
    const corpo = this.mundo.createRigidBody(
      RAPIER.RigidBodyDesc.fixed()
        .setTranslation(x, y, z)
        .setRotation({ x: Math.sin(angulo / 2), y: 0, z: 0, w: Math.cos(angulo / 2) }),
    );
    return this.mundo.createCollider(
      RAPIER.ColliderDesc.cuboid(largura / 2, espessura / 2, comprimento / 2),
      corpo,
    );
  }

  /** Cilindro fixo com eixo vertical e base em `y` (centro em x, z). */
  cilindroFixo(x: number, y: number, z: number, raio: number, altura: number): RAPIER.Collider {
    const corpo = this.mundo.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, y + altura / 2, z));
    return this.mundo.createCollider(RAPIER.ColliderDesc.cylinder(altura / 2, raio), corpo);
  }

  /** Remove um colisor (alvo abatido, portão aberto). */
  remover(colisor: RAPIER.Collider): void {
    this.mundo.removeCollider(colisor, true);
  }

  liberar(): void {
    this.mundo.free();
  }
}

export { RAPIER };
