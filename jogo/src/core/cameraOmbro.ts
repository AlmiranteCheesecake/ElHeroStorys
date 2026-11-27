import * as THREE from 'three';
import type { Collider } from '@dimforge/rapier3d-compat';
import { config } from '../data/config';
import type { Entrada } from './entrada';
import { RAPIER, type Fisica } from './fisica';

const GRAU = Math.PI / 180;

/**
 * Câmera em terceira pessoa por cima do ombro direito.
 * Botão direito aproxima (mira). A câmera encurta se bater numa parede.
 */
export class CameraOmbro {
  /** Ângulos do olhar, em radianos. yaw = 0 olha para -Z. */
  yaw = 0;
  pitch = -0.15;
  /** 0 = normal, 1 = mirando; suavizado. */
  private fatorMira = 0;
  private pivo = new THREE.Vector3();
  private desejada = new THREE.Vector3();
  private rot = new THREE.Euler(0, 0, 0, 'YXZ');
  private q = new THREE.Quaternion();
  /** Transição de entrada: de um enquadramento fixo até o ombro. */
  private intro: { pos: THREE.Vector3; quat: THREE.Quaternion; fov: number; t: number; duracao: number } | null = null;

  constructor(
    private camera: THREE.PerspectiveCamera,
    private fisica: Fisica,
    private colisorIgnorado: Collider,
  ) {}

  /** Lê o mouse; rode a cada quadro para a mira responder rápido. */
  olhar(entrada: Entrada, mirando: boolean): void {
    const { dx, dy } = entrada.lerMouse();
    const sens = config.entrada.sensibilidade * (mirando ? config.entrada.sensibilidadeMirando : 1) * GRAU;
    this.yaw -= dx * sens;
    this.pitch -= dy * sens * (config.entrada.inverterY ? -1 : 1);
    this.limitarPitch();
  }

  /**
   * Começa num enquadramento fixo (ex.: o do último quadrinho), fica parada
   * por `espera` segundos e desliza até o ombro em `duracao` segundos.
   */
  iniciarIntro(posicao: THREE.Vector3, alvo: THREE.Vector3, fov: number, duracao: number, espera = 0): void {
    const m = new THREE.Matrix4().lookAt(posicao, alvo, new THREE.Vector3(0, 1, 0));
    this.intro = { pos: posicao.clone(), quat: new THREE.Quaternion().setFromRotationMatrix(m), fov, t: -espera, duracao };
  }

  get emIntro(): boolean {
    return this.intro !== null;
  }

  /** Recuo da arma: sobe a mira. */
  recuar(graus: number): void {
    this.pitch += graus * GRAU;
    this.limitarPitch();
  }

  private limitarPitch(): void {
    this.pitch = THREE.MathUtils.clamp(this.pitch, config.camera.pitchMinimo * GRAU, config.camera.pitchMaximo * GRAU);
  }

  /** Posiciona a câmera atrás do alvo (pés do Kaze, já interpolado). */
  atualizar(dt: number, alvo: THREE.Vector3, mirando: boolean): void {
    const c = config.camera;
    const k = 1 - Math.exp(-c.suavizacao * dt);
    this.fatorMira += ((mirando ? 1 : 0) - this.fatorMira) * k;

    const distancia = THREE.MathUtils.lerp(c.distancia, c.distanciaMirando, this.fatorMira);
    const fov = THREE.MathUtils.lerp(c.fov, c.fovMirando, this.fatorMira);
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    this.rot.set(this.pitch, this.yaw, 0);
    this.q.setFromEuler(this.rot);
    this.pivo.set(alvo.x, alvo.y + c.altura, alvo.z);
    this.desejada.set(c.ombro, 0, distancia).applyQuaternion(this.q).add(this.pivo);

    // Encurta a câmera se houver parede entre o Kaze e ela.
    const dir = this.desejada.clone().sub(this.pivo);
    const total = dir.length();
    dir.divideScalar(total);
    const raio = new RAPIER.Ray(this.pivo, dir);
    const hit = this.fisica.mundo.castRay(raio, total, true, undefined, undefined, this.colisorIgnorado);
    const ate = hit ? Math.max(0.3, hit.timeOfImpact - 0.2) : total;

    this.camera.position.copy(this.pivo).addScaledVector(dir, ate);
    this.camera.quaternion.copy(this.q);

    if (this.intro) {
      const i = this.intro;
      i.t += dt;
      const x = THREE.MathUtils.clamp(i.t / i.duracao, 0, 1);
      const k = x * x * (3 - 2 * x); // suave no começo e no fim
      this.camera.position.lerpVectors(i.pos, this.camera.position, k);
      this.camera.quaternion.slerpQuaternions(i.quat, this.q, k);
      this.camera.fov = THREE.MathUtils.lerp(i.fov, fov, k);
      this.camera.updateProjectionMatrix();
      if (x >= 1) this.intro = null;
    }
  }
}
