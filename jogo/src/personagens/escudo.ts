import * as THREE from 'three';
import { config } from '../data/config';

const GRAU = Math.PI / 180;

/**
 * Escudo de balas: calota curva na frente do Kaze. Shader simples e translúcido
 * ciano, com brilho nas bordas (fresnel) e uma ondulação no ponto onde a bala bateu.
 * Provisório, mas já no formato que o jogo final vai usar.
 */
const vertice = `
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
void main() {
  vLocal = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const fragmento = `
uniform vec3 uCor;
uniform float uAlpha;
uniform vec3 uImpacto;
uniform float uTempoImpacto;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vLocal;
void main() {
  float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vView))), 3.0);
  float d = distance(vLocal, uImpacto);
  float onda = max(sin(d * 18.0 - uTempoImpacto * 22.0), 0.0) * exp(-d * 3.0) * exp(-uTempoImpacto * 4.0);
  float a = (0.12 + fresnel * 0.8 + onda * 0.6) * uAlpha;
  vec3 cor = uCor + vec3(fresnel) * 0.6 + vec3(onda);
  gl_FragColor = vec4(cor, clamp(a, 0.0, 1.0));
}
`;

export class EscudoVisual {
  readonly malha: THREE.Mesh;
  private material: THREE.ShaderMaterial;
  private tempoImpacto = 10;

  constructor() {
    const r = config.escudo.raio;
    const a = config.escudo.anguloGraus * GRAU;
    const b = 60 * GRAU;
    // Calota voltada para -Z (a frente do Kaze), centrada no peito.
    const geo = new THREE.SphereGeometry(r, 32, 16, 3 * Math.PI / 2 - a, 2 * a, Math.PI / 2 - b, 2 * b);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vertice,
      fragmentShader: fragmento,
      uniforms: {
        uCor: { value: new THREE.Color(0x4fe8ff) },
        uAlpha: { value: 0 },
        uImpacto: { value: new THREE.Vector3() },
        uTempoImpacto: { value: this.tempoImpacto },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.malha = new THREE.Mesh(geo, this.material);
    this.malha.position.set(0, 1.0, 0);
    this.malha.visible = false;
  }

  /** Ondulação no ponto `local` (coordenadas do escudo). */
  registrarImpacto(local: THREE.Vector3): void {
    (this.material.uniforms.uImpacto.value as THREE.Vector3).copy(local);
    this.tempoImpacto = 0;
  }

  /** `forca` vai de 0 (escudo apagado) a 1 (ativo). */
  atualizar(dt: number, forca: number): void {
    this.tempoImpacto += dt;
    this.material.uniforms.uTempoImpacto.value = this.tempoImpacto;
    this.material.uniforms.uAlpha.value = forca;
    this.malha.visible = forca > 0.01;
  }
}
