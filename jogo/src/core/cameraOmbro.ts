import * as THREE from 'three';
import type { Collider } from '@dimforge/rapier3d-compat';
import { config } from '../data/config';
import type { Entrada } from './entrada';
import { RAPIER, type Fisica } from './fisica';

const GRAU = Math.PI / 180;

/**
 * Câmera em terceira pessoa por cima de um ombro (direito por padrão, V troca).
 * Botão direito aproxima (mira). Uma esfera invisível puxa a câmera para perto
 * quando há parede entre o Kaze e ela.
 */
export class CameraOmbro {
  /** Ângulos do olhar, em radianos. yaw = 0 olha para -Z. */
  yaw = 0;
  pitch = -0.15;
  /** Deslocamento do recuo ainda não devolvido (radianos). */
  private recuo = 0;
  /** +1 = ombro direito, -1 = ombro esquerdo. */
  private lado = 1;
  /** 0 = normal, 1 = mirando; suavizado. */
  private fatorMira = 0;
  /** 0 = no chão, 1 = voando com o jetpack; suavizado. */
  private fatorVoo = 0;
  /** Tremor de aterrissagem ainda não passado (m), cai sozinho. */
  private impacto = 0;
  private pivo = new THREE.Vector3();
  /** Ombro usado neste quadro (pode ser o outro, se o preferido estiver encurtado). */
  private ladoEfetivo = 1;
  private rot = new THREE.Euler(0, 0, 0, 'YXZ');
  private q = new THREE.Quaternion();
  private esfera = new RAPIER.Ball(config.camera.raioColisao);
  private rotNula = { x: 0, y: 0, z: 0, w: 1 };
  /** Transição de entrada: de um enquadramento fixo até o ombro. */
  private intro: { pos: THREE.Vector3; quat: THREE.Quaternion; fov: number; t: number; duracao: number } | null = null;

  constructor(
    private camera: THREE.PerspectiveCamera,
    private fisica: Fisica,
    private colisorIgnorado: Collider,
  ) {}

  /** Troca de ombro (tecla V). */
  trocarOmbro(): void {
    this.lado = -this.lado;
  }

  /** Distância da câmera ao Kaze neste quadro (menor que o normal = parede encurtando). */
  distanciaAtual = config.camera.distancia;

  /** Ombro que está sendo usado neste quadro (direito = true). */
  get ladoDireito(): boolean {
    return this.ladoEfetivo > 0;
  }

  /**
   * Para um ombro (+1 direito, -1 esquerdo): direção do pivô até a câmera e quanto
   * dá para afastar antes de bater numa parede (a esfera não atravessa quinas).
   */
  private afastamento(lado: number, distancia: number): { dir: THREE.Vector3; ate: number } {
    const vetor = new THREE.Vector3(config.camera.ombro * lado, 0, distancia).applyQuaternion(this.q);
    const total = vetor.length();
    const dir = vetor.divideScalar(total);
    // shapeVel = direção (norma 1), então o tempo de impacto é a distância percorrida.
    const hit = this.fisica.mundo.castShape(
      this.pivo,
      this.rotNula,
      dir,
      this.esfera,
      0,
      total,
      true,
      undefined,
      undefined,
      this.colisorIgnorado,
    );
    // Nunca mais perto que o raio do Kaze + folga: a câmera não entra no corpo dele.
    const ate = hit ? Math.max(config.camera.distanciaMinima, hit.time_of_impact) : total;
    return { dir, ate };
  }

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

  /**
   * Recuo da arma: a câmera sobe um pouco a cada tiro e volta sozinha (não é
   * acumulado no pitch, senão a mira iria para o céu depois de alguns tiros).
   */
  recuar(graus: number): void {
    this.recuo += graus * GRAU;
  }

  private limitarPitch(): void {
    this.pitch = THREE.MathUtils.clamp(this.pitch, config.camera.pitchMinimo * GRAU, config.camera.pitchMaximo * GRAU);
  }

  /** Posiciona a câmera atrás e ao lado do alvo (pés do Kaze, já interpolado). */
  /** Ângulos atuais do olhar (para a depuração). */
  get angulos(): { yaw: number; pitch: number } {
    return { yaw: this.yaw, pitch: this.pitch + this.recuo };
  }

  /** Pousou depois de uma queda forte: a câmera treme para baixo e volta. */
  impactar(forca: number): void {
    this.impacto = Math.min(0.4, this.impacto + forca);
  }

  atualizar(dt: number, alvo: THREE.Vector3, mirando: boolean, voando = false): void {
    const c = config.camera;
    const k = 1 - Math.exp(-c.suavizacao * dt);
    this.fatorMira += ((mirando ? 1 : 0) - this.fatorMira) * k;
    this.fatorVoo += ((voando ? 1 : 0) - this.fatorVoo) * (1 - Math.exp(-c.suavizacao * 0.3 * dt));
    this.impacto *= Math.exp(-config.camera.impactoDecaimento * dt);

    const distancia = THREE.MathUtils.lerp(c.distancia, c.distanciaMirando, this.fatorMira) + this.fatorVoo * c.afastamentoVoo;
    const fov = THREE.MathUtils.lerp(c.fov, c.fovMirando, this.fatorMira);
    if (Math.abs(this.camera.fov - fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    this.recuo *= Math.exp(-config.arma.retornoRecuo * dt);
    this.rot.set(this.pitch + this.recuo, this.yaw, 0);
    this.q.setFromEuler(this.rot);
    this.pivo.set(alvo.x, alvo.y + c.altura, alvo.z);

    // Ombro preferido (V). Se uma parede encurta muito a câmera, tenta o outro ombro
    // e usa o que tiver mais espaço: assim o Kaze não tampa a mira ao encostar numa quina.
    let lado = this.lado;
    let { dir, ate } = this.afastamento(lado, distancia);
    if (ate < distancia * 0.75) {
      const outro = this.afastamento(-this.lado, distancia);
      if (outro.ate > ate + 0.5) {
        lado = -this.lado;
        ({ dir, ate } = outro);
      }
    }
    this.ladoEfetivo = lado;
    this.distanciaAtual = ate;

    this.camera.position.copy(this.pivo).addScaledVector(dir, ate);
    this.camera.position.y -= this.impacto;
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
