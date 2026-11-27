import * as THREE from 'three';
import { config } from '../data/config';
import type { Entrada } from '../core/entrada';
import { RAPIER, type Fisica } from '../core/fisica';

/**
 * Kaze, o personagem do jogador. Provisório: cápsula com um "visor" para
 * mostrar a frente. Movimento com o controlador cinemático do Rapier.
 * Controles: WASD anda, Shift corre, Espaço pula (segurar no ar = jetpack), Q escudo.
 */
export class Kaze {
  readonly malha = new THREE.Group();
  readonly corpo: RAPIER.RigidBody;
  readonly colisor: RAPIER.Collider;
  private controlador: RAPIER.KinematicCharacterController;

  /** Posições antes e depois do último passo, para interpolar na renderização. */
  private anterior = new THREE.Vector3();
  private atual = new THREE.Vector3();
  readonly posicaoVisual = new THREE.Vector3();

  private velocidade = new THREE.Vector3();
  noChao = false;
  vida = config.kaze.vidaMaxima;
  combustivel = config.jetpack.combustivelMaximo;
  private esperaRecarga = 0;
  /** Segundos restantes do escudo ativo e da recarga. */
  escudoAtivo = 0;
  escudoRecarga = 0;
  usandoJetpack = false;

  constructor(fisica: Fisica, inicio: THREE.Vector3) {
    const k = config.kaze;
    this.corpo = fisica.mundo.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(inicio.x, inicio.y + k.meiaAltura + k.raio, inicio.z),
    );
    this.colisor = fisica.mundo.createCollider(RAPIER.ColliderDesc.capsule(k.meiaAltura, k.raio), this.corpo);

    this.controlador = fisica.mundo.createCharacterController(0.02);
    this.controlador.enableSnapToGround(0.3);
    this.controlador.setApplyImpulsesToDynamicBodies(true);
    this.aplicarConfig();

    this.criarMalha();
    this.teleportar(inicio);
  }

  private criarMalha(): void {
    const k = config.kaze;
    const corpo = new THREE.Mesh(
      new THREE.CapsuleGeometry(k.raio, k.meiaAltura * 2, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x2f8cff, roughness: 0.5 }),
    );
    corpo.position.y = k.meiaAltura + k.raio;
    corpo.castShadow = true;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.15, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x9ff7ff, emissive: 0x4fe0ff, emissiveIntensity: 2 }),
    );
    visor.position.set(0, k.meiaAltura * 2 + k.raio * 0.8, -k.raio);
    this.malha.add(corpo, visor);
  }

  /** Relê do config o que o controlador guarda internamente. */
  aplicarConfig(): void {
    const k = config.kaze;
    this.controlador.enableAutostep(k.alturaDegrau, 0.2, true);
    this.controlador.setMaxSlopeClimbAngle(k.inclinacaoMaxima * (Math.PI / 180));
  }

  /** Coloca os pés do Kaze em `pos` e zera a velocidade (checkpoints). */
  teleportar(pos: THREE.Vector3): void {
    const k = config.kaze;
    this.corpo.setTranslation({ x: pos.x, y: pos.y + k.meiaAltura + k.raio, z: pos.z }, true);
    this.atual.copy(pos);
    this.anterior.copy(pos);
    this.posicaoVisual.copy(pos);
    this.velocidade.set(0, 0, 0);
  }

  /** Um passo de física. `yaw` é a direção da câmera. Rode antes de `fisica.passo`. */
  passo(dt: number, entrada: Entrada, yaw: number, mirando: boolean): void {
    const k = config.kaze;
    const j = config.jetpack;

    // Direção desejada, relativa à câmera.
    const frente = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const direita = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const desejo = new THREE.Vector3();
    if (entrada.segurando('KeyW')) desejo.add(frente);
    if (entrada.segurando('KeyS')) desejo.sub(frente);
    if (entrada.segurando('KeyD')) desejo.add(direita);
    if (entrada.segurando('KeyA')) desejo.sub(direita);
    if (desejo.lengthSq() > 0) desejo.normalize();

    const correndo = entrada.segurando('ShiftLeft') && !mirando;
    const vel = mirando ? k.velocidadeMirando : correndo ? k.velocidadeCorrer : k.velocidadeAndar;
    desejo.multiplyScalar(vel);

    // Horizontal: controle total no chão, parcial no ar.
    if (this.noChao) {
      this.velocidade.x = desejo.x;
      this.velocidade.z = desejo.z;
    } else {
      const a = Math.min(1, k.controleNoAr * dt * 10);
      this.velocidade.x += (desejo.x - this.velocidade.x) * a;
      this.velocidade.z += (desejo.z - this.velocidade.z) * a;
    }

    // Vertical: pulo, jetpack e gravidade.
    this.usandoJetpack = false;
    if (this.noChao && this.velocidade.y <= 0) this.velocidade.y = -1;
    if (this.noChao && entrada.apertou('Space')) {
      this.velocidade.y = k.velocidadePulo;
    } else if (!this.noChao && entrada.segurando('Space') && !entrada.apertou('Space') && this.combustivel > 0) {
      this.usandoJetpack = true;
      this.combustivel = Math.max(0, this.combustivel - dt);
      this.velocidade.y = Math.min(this.velocidade.y + j.empuxo * dt, j.velocidadeMaximaSubida);
    }
    this.velocidade.y += config.fisica.gravidade * dt;

    // Recarga do combustível no chão.
    if (this.noChao) {
      this.esperaRecarga -= dt;
      if (this.esperaRecarga <= 0) {
        this.combustivel = Math.min(j.combustivelMaximo, this.combustivel + j.recargaNoChao * dt);
      }
    } else {
      this.esperaRecarga = j.atrasoRecarga;
    }

    // Escudo de balas (Q).
    if (this.escudoAtivo > 0) {
      this.escudoAtivo = Math.max(0, this.escudoAtivo - dt);
      if (this.escudoAtivo === 0) this.escudoRecarga = config.escudo.recarga;
    } else if (this.escudoRecarga > 0) {
      this.escudoRecarga = Math.max(0, this.escudoRecarga - dt);
    } else if (entrada.apertou('KeyQ')) {
      this.escudoAtivo = config.escudo.duracao;
    }

    // Move com colisão.
    const movimento = { x: this.velocidade.x * dt, y: this.velocidade.y * dt, z: this.velocidade.z * dt };
    this.controlador.computeColliderMovement(this.colisor, movimento);
    const m = this.controlador.computedMovement();
    const t = this.corpo.translation();
    this.corpo.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
    this.noChao = this.controlador.computedGrounded();
    // Bateu a cabeça: para de subir.
    if (this.velocidade.y > 0 && m.y < movimento.y * 0.5) this.velocidade.y = 0;

    this.anterior.copy(this.atual);
    this.atual.set(t.x + m.x, t.y + m.y - k.meiaAltura - k.raio, t.z + m.z);
  }

  /** Sem passo neste quadro (pausa, mouse solto): evita tremer na interpolação. */
  congelar(): void {
    this.anterior.copy(this.atual);
  }

  /** Recebe dano. `deFrente` diz se o tiro veio da frente (o escudo só bloqueia esses). */
  receberDano(quanto: number, deFrente = true): void {
    if (this.escudoAtivo > 0 && deFrente) quanto *= 1 - config.escudo.bloqueio;
    this.vida = Math.max(0, this.vida - quanto);
  }

  /** Atualiza a malha com a posição interpolada e vira para onde olha. */
  interpolar(alfa: number, yaw: number): void {
    this.posicaoVisual.lerpVectors(this.anterior, this.atual, alfa);
    this.malha.position.copy(this.posicaoVisual);
    this.malha.rotation.y = yaw;
  }
}
