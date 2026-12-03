import * as THREE from 'three';
import { config } from '../data/config';

/**
 * Lenço do Kaze: uma corrente de segmentos com física de Verlet (cada ponto guarda a posição
 * anterior, e a inércia faz a ponta ficar para trás quando o Kaze corre, pula ou gira).
 * O vento é uma onda suave somada à força contrária ao movimento. Só visual.
 * A simulação roda em coordenadas de mundo; os segmentos são desenhados no espaço do Kaze.
 */

const SEGMENTOS = 7;
const COMPRIMENTO = 0.11;
// Nó do lenço: no pescoço, um pouco atrás e abaixo do topo da cápsula.
const ANCORA_LOCAL = new THREE.Vector3(0, 1.22, 0.2);
const UP = new THREE.Vector3(0, 1, 0);
const GRAVIDADE = -4; // tecido leve: cai devagar, sem virar uma haste

export class Lenco {
  private atual: THREE.Vector3[] = [];
  private antes: THREE.Vector3[] = [];
  private malhas: THREE.Mesh[] = [];
  private ancoraAnterior = new THREE.Vector3();
  private tempo = 0;
  private iniciado = false;

  constructor(pai: THREE.Object3D) {
    const material = new THREE.MeshStandardMaterial({ color: 0xb8212b, roughness: 0.7 });
    // Pano achatado (mais largo que grosso) para parecer tecido, não um bastão.
    const geometria = new THREE.CylinderGeometry(0.075, 0.09, 1, 8, 1, true);
    geometria.scale(1, 1, 0.3);
    geometria.translate(0, 0.5, 0); // a base fica na origem: o segmento cresce para cima
    for (let i = 0; i <= SEGMENTOS; i++) {
      this.atual.push(new THREE.Vector3());
      this.antes.push(new THREE.Vector3());
      if (i < SEGMENTOS) {
        const m = new THREE.Mesh(geometria, material);
        m.castShadow = true;
        m.matrixAutoUpdate = true;
        pai.add(m);
        this.malhas.push(m);
      }
    }
    this.geometria = geometria;
    this.material = material;
  }

  private geometria: THREE.BufferGeometry;
  private material: THREE.Material;

  /** `malha` é o grupo do Kaze (já com a posição e o giro do quadro). Rode a cada quadro visual. */
  atualizar(dt: number, malha: THREE.Object3D): void {
    if (dt <= 0) return;
    this.tempo += dt;
    malha.updateMatrixWorld(true);
    const ancora = ANCORA_LOCAL.clone().applyMatrix4(malha.matrixWorld);
    const f = config.feel;

    if (!this.iniciado || ancora.distanceTo(this.atual[0]) > 3) {
      // Primeiro quadro ou teleporte (checkpoint): a corrente começa esticada para trás.
      this.iniciado = true;
      const atras = new THREE.Vector3(0, -0.15, 1).normalize().applyQuaternion(malha.quaternion);
      for (let i = 0; i <= SEGMENTOS; i++) {
        const p = ancora.clone().addScaledVector(atras, i * COMPRIMENTO);
        this.atual[i].copy(p);
        this.antes[i].copy(p);
      }
      this.ancoraAnterior.copy(ancora);
    }

    // Velocidade da âncora (movimento do Kaze) e vento lento que muda de direção.
    const velAncora = ancora.clone().sub(this.ancoraAnterior).divideScalar(dt);
    this.ancoraAnterior.copy(ancora);
    const vento = new THREE.Vector3(
      Math.sin(this.tempo * 1.7) * 0.7 + Math.sin(this.tempo * 0.6) * 0.4,
      Math.sin(this.tempo * 2.3) * 0.15,
      Math.cos(this.tempo * 1.3) * 0.5,
    ).multiplyScalar(f.lencoVento);

    // A âncora segue o pescoço; os outros pontos são empurrados pela inércia e pelo vento.
    this.atual[0].copy(ancora);
    this.antes[0].copy(ancora);
    const amort = f.lencoAmortecimento;
    for (let i = 1; i <= SEGMENTOS; i++) {
      const p = this.atual[i];
      const v = p.clone().sub(this.antes[i]).multiplyScalar(amort);
      this.antes[i].copy(p);
      // Movimento contrário ao do Kaze, mais forte nas pontas; vento e gravidade leve.
      const peso = i / SEGMENTOS;
      p.add(v);
      p.addScaledVector(velAncora, -dt * 0.35 * peso);
      p.addScaledVector(vento, dt * dt * 4 * peso);
      p.y += GRAVIDADE * dt * dt * peso;
    }

    // Restrições de comprimento: cada segmento mantém COMPRIMENTO em relação ao anterior.
    for (let rodada = 0; rodada < 3; rodada++) {
      this.atual[0].copy(ancora);
      for (let i = 1; i <= SEGMENTOS; i++) {
        const a = this.atual[i - 1];
        const b = this.atual[i];
        const d = b.clone().sub(a);
        const len = d.length() || 1e-6;
        b.copy(a).addScaledVector(d, COMPRIMENTO / len);
      }
    }

    // Desenho: cada segmento vai de um ponto ao seguinte, em coordenadas locais do Kaze.
    const inversa = malha.matrixWorld.clone().invert();
    for (let i = 0; i < SEGMENTOS; i++) {
      const a = this.atual[i].clone().applyMatrix4(inversa);
      const b = this.atual[i + 1].clone().applyMatrix4(inversa);
      const m = this.malhas[i];
      const dir = b.clone().sub(a);
      const len = dir.length() || 1e-6;
      m.position.copy(a);
      m.quaternion.setFromUnitVectors(UP, dir.divideScalar(len));
      // Afina e alarga um pouco ao longo do pano.
      m.scale.set(1 - i * 0.06, len, 1);
    }
  }

  /** Esconde ou mostra junto com o corpo do Kaze. */
  set visivel(v: boolean) {
    for (const m of this.malhas) m.visible = v;
  }

  liberar(): void {
    for (const m of this.malhas) m.removeFromParent();
    this.geometria.dispose();
    this.material.dispose();
  }
}
