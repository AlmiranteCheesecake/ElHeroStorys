import * as THREE from 'three';
import { texturaBolinha } from '../core/textura';

/**
 * Fumaça provisória do jetpack: pontos cinza que nascem no bocal e sobem devagar.
 * Um vetor fixo de partículas, reaproveitado em anel (sem criar objetos por quadro).
 */
const TOTAL = 90;
const TAXA = 40; // partículas por segundo enquanto o jetpack está ligado
const VIDA = 0.7; // segundos

export class Fumaca {
  readonly pontos: THREE.Points;
  private posicoes = new Float32Array(TOTAL * 3);
  private velocidades = new Float32Array(TOTAL * 3);
  private vidas = new Float32Array(TOTAL);
  private cursor = 0;
  private acumulado = 0;
  private geometria = new THREE.BufferGeometry();
  private material = new THREE.PointsMaterial({
    color: 0xc4cad8,
    size: 0.42,
    map: texturaBolinha(),
    alphaTest: 0.02,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });

  constructor(cena: THREE.Scene) {
    this.posicoes.fill(-999); // escondidas até nascerem
    this.geometria.setAttribute('position', new THREE.BufferAttribute(this.posicoes, 3));
    this.pontos = new THREE.Points(this.geometria, this.material);
    this.pontos.frustumCulled = false;
    cena.add(this.pontos);
  }

  /**
   * Emite enquanto `ligada`: `origem` é o bocal e `para_tras` a direção em que a fumaça sai.
   */
  emitir(origem: THREE.Vector3, paraTras: THREE.Vector3, dt: number, ligada: boolean, intensidade = 1): void {
    if (!ligada || intensidade <= 0) return;
    // A taxa acompanha a intensidade (combustível alto = mais fumaça).
    this.acumulado += dt * TAXA * intensidade;
    while (this.acumulado >= 1) {
      this.acumulado -= 1;
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % TOTAL;
      this.vidas[i] = VIDA;
      this.posicoes[i * 3] = origem.x + (Math.random() - 0.5) * 0.1;
      this.posicoes[i * 3 + 1] = origem.y + (Math.random() - 0.5) * 0.1;
      this.posicoes[i * 3 + 2] = origem.z + (Math.random() - 0.5) * 0.1;
      this.velocidades[i * 3] = paraTras.x * 1.4 + (Math.random() - 0.5) * 0.4;
      this.velocidades[i * 3 + 1] = -0.6 + Math.random() * 0.4;
      this.velocidades[i * 3 + 2] = paraTras.z * 1.4 + (Math.random() - 0.5) * 0.4;
    }
  }

  atualizar(dt: number): void {
    for (let i = 0; i < TOTAL; i++) {
      if (this.vidas[i] <= 0) continue;
      this.vidas[i] -= dt;
      if (this.vidas[i] <= 0) {
        this.posicoes[i * 3 + 1] = -999;
        continue;
      }
      this.posicoes[i * 3] += this.velocidades[i * 3] * dt;
      this.posicoes[i * 3 + 1] += this.velocidades[i * 3 + 1] * dt + 0.4 * dt; // sobe um pouco
      this.posicoes[i * 3 + 2] += this.velocidades[i * 3 + 2] * dt;
    }
    (this.geometria.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  liberar(): void {
    this.pontos.removeFromParent();
    this.geometria.dispose();
    this.material.dispose();
  }
}
