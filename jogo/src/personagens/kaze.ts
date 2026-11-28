import * as THREE from 'three';
import { config } from '../data/config';
import type { Entrada } from '../core/entrada';
import { RAPIER, type Fisica } from '../core/fisica';

/** Ponta do cano da arma, em coordenadas locais do Kaze (x direita, y alto, z frente = -Z). */
const BOCA_LOCAL = new THREE.Vector3(0.35, 1.2, -0.85);

/**
 * Kaze, o personagem do jogador. Provisório: cápsula com um "visor" para
 * mostrar a frente e um fuzil de caixa na mão direita.
 * Movimento com o controlador cinemático do Rapier (degraus e rampas pelo autostep).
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
  /** Segundos desde que o Kaze esteve no chão pela última vez (coyote time). */
  private tempoNoAr = 0;
  /** True só no passo em que o pulo começou (para o tutorial). */
  pulou = false;
  /** Estado do último passo, para a arma e o tutorial. */
  correndo = false;
  andando = false;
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

    // Fuzil provisório: um bloco e um cano, na mão direita, apontando para -Z.
    const fuzil = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.2, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x33363d, roughness: 0.6, metalness: 0.4 }),
    );
    fuzil.position.set(BOCA_LOCAL.x, BOCA_LOCAL.y, BOCA_LOCAL.z + 0.35);
    fuzil.castShadow = true;
    this.malha.add(corpo, visor, fuzil);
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
    this.noChao = false;
    this.tempoNoAr = 0;
  }

  /** Pés do Kaze no mundo, no último passo de física. */
  get posicao(): THREE.Vector3 {
    return this.atual;
  }

  /** Velocidade horizontal atual (m/s). */
  get velocidadeHorizontal(): number {
    return Math.hypot(this.velocidade.x, this.velocidade.z);
  }

  /** Ponto da ponta do cano no mundo, para o tiro sair dali. `yaw` é o olhar da câmera. */
  boca(yaw: number): THREE.Vector3 {
    return BOCA_LOCAL.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw).add(this.atual);
  }

  /** Um passo de física. `yaw` é a direção da câmera. Rode antes de `fisica.passo`. */
  passo(dt: number, entrada: Entrada, yaw: number, mirando: boolean): void {
    const k = config.kaze;
    const j = config.jetpack;
    this.pulou = false;

    // Direção desejada, relativa à câmera.
    const frente = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const direita = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const desejo = new THREE.Vector3();
    if (entrada.segurando('KeyW')) desejo.add(frente);
    if (entrada.segurando('KeyS')) desejo.sub(frente);
    if (entrada.segurando('KeyD')) desejo.add(direita);
    if (entrada.segurando('KeyA')) desejo.sub(direita);
    const temDesejo = desejo.lengthSq() > 0;
    if (temDesejo) desejo.normalize();

    this.correndo = entrada.segurando('ShiftLeft') && !mirando && temDesejo;
    const vel = mirando ? k.velocidadeMirando : this.correndo ? k.velocidadeCorrer : k.velocidadeAndar;
    desejo.multiplyScalar(vel);

    // Horizontal: acelera até a velocidade desejada e desacelera ao soltar.
    // No ar, a aceleração é reduzida pelo controle no ar.
    const fator = this.noChao ? 1 : k.controleNoAr;
    const passo = (temDesejo ? k.aceleracao : k.desaceleracao) * fator * dt;
    const dx = desejo.x - this.velocidade.x;
    const dz = desejo.z - this.velocidade.z;
    const falta = Math.hypot(dx, dz);
    if (falta <= passo) {
      this.velocidade.x = desejo.x;
      this.velocidade.z = desejo.z;
    } else {
      this.velocidade.x += (dx / falta) * passo;
      this.velocidade.z += (dz / falta) * passo;
    }
    this.andando = this.velocidadeHorizontal > 0.5;

    // Vertical: coyote time, pulo, jetpack e gravidade.
    this.usandoJetpack = false;
    if (this.noChao) this.tempoNoAr = 0;
    else this.tempoNoAr += dt;
    if (this.noChao && this.velocidade.y <= 0) this.velocidade.y = -1;

    const podePular = this.noChao || this.tempoNoAr <= k.tempoCoyote;
    if (podePular && entrada.apertou('Space')) {
      this.velocidade.y = k.velocidadePulo;
      this.tempoNoAr = Infinity; // um pulo só por saída da beirada
      this.pulou = true;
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

  /** Atualiza a malha com a posição interpolada e vira para onde a câmera olha. */
  interpolar(alfa: number, yaw: number): void {
    this.posicaoVisual.lerpVectors(this.anterior, this.atual, alfa);
    this.malha.position.copy(this.posicaoVisual);
    this.malha.rotation.y = yaw;
  }
}
