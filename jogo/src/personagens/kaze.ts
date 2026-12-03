import * as THREE from 'three';
import { config } from '../data/config';
import type { Entrada } from '../core/entrada';
import { RAPIER, type Fisica } from '../core/fisica';
import { EscudoVisual } from './escudo';
import { Lenco } from './lenco';

/** Ponta do cano da arma, em coordenadas locais do Kaze (x direita, y alto, z frente = -Z). */
const BOCA_LOCAL = new THREE.Vector3(0.35, 1.2, -0.85);
/** Bocal do jetpack, nas costas (+Z é atrás). */
const BOCAL_JETPACK_LOCAL = new THREE.Vector3(0, 1.0, 0.6);
const EIXO_Y = new THREE.Vector3(0, 1, 0);

/**
 * Kaze, o personagem do jogador. Provisório: cápsula com um "visor" para
 * mostrar a frente, um fuzil de caixa na mão direita e um jetpack nas costas.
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
  /** Jetpack só existe a partir do trecho do muro (a Fase liga). */
  jetpackLiberado = false;
  /** Velocidade de queda (m/s) no passo em que o Kaze pousou; 0 nos outros. */
  pousouVelocidade = 0;
  vida = config.kaze.vidaMaxima;
  combustivel = config.jetpack.combustivelMaximo;
  private esperaRecarga = 0;
  /** Segundos restantes do escudo ativo e da recarga. */
  escudoAtivo = 0;
  escudoRecarga = 0;
  usandoJetpack = false;
  private luzBocal: THREE.PointLight;
  /** Escudo de balas na frente do Kaze (visual; a lógica de bloqueio está no Projeteis). */
  private escudoVisual = new EscudoVisual();
  /** Olhar da câmera no último passo (o escudo vai nessa direção). */
  private yawAtual = 0;
  private tempoLuz = 0;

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

    this.luzBocal = new THREE.PointLight(0xff8a2a, 0, 4, 2);
    this.luzBocal.position.copy(BOCAL_JETPACK_LOCAL);
    this.criarMalha();
    this.teleportar(inicio);
  }

  private criarMalha(): void {
    const k = config.kaze;
    // Visual escalado em torno do chão (os pés ficam no mesmo lugar); o colisor não muda.
    const s = k.escalaVisual;
    const corpo = new THREE.Mesh(
      new THREE.CapsuleGeometry(k.raio, k.meiaAltura * 2, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0x2f8cff, roughness: 0.5 }),
    );
    corpo.scale.setScalar(s);
    corpo.position.y = (k.meiaAltura + k.raio) * s;
    corpo.castShadow = true;
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.15, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x9ff7ff, emissive: 0x4fe0ff, emissiveIntensity: 2 }),
    );
    visor.position.set(0, (k.meiaAltura * 2 + k.raio * 0.8) * s, -k.raio * s);

    // Fuzil provisório: um bloco e um cano, na mão direita, apontando para -Z.
    const fuzil = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.2, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x33363d, roughness: 0.6, metalness: 0.4 }),
    );
    fuzil.position.set(BOCA_LOCAL.x, BOCA_LOCAL.y, BOCA_LOCAL.z + 0.35);
    fuzil.castShadow = true;
    this.fuzilMalha = fuzil;

    // Jetpack provisório: mochila nas costas, dois bocais que brilham e a luz do bocal.
    const mochila = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.5, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.7, metalness: 0.3 }),
    );
    mochila.position.set(0, 1.25, 0.42);
    mochila.castShadow = true;
    const materialBocal = new THREE.MeshStandardMaterial({ color: 0xffb060, emissive: 0xff6a10, emissiveIntensity: 0 });
    for (const lado of [-0.12, 0.12]) {
      const bocal = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 8), materialBocal);
      bocal.rotation.x = Math.PI / 2;
      bocal.position.set(lado, BOCAL_JETPACK_LOCAL.y, BOCAL_JETPACK_LOCAL.z);
      this.malha.add(bocal);
    }
    this.materialBocal = materialBocal;

    // Chamas do jetpack: um cone por bocal, apontando para baixo (a escala Y é a intensidade).
    const geoChama = new THREE.ConeGeometry(0.07, 0.5, 8);
    geoChama.translate(0, -0.25, 0);
    this.materialChama = new THREE.MeshBasicMaterial({
      color: 0xff9a3c,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const lado of [-0.12, 0.12]) {
      const chama = new THREE.Mesh(geoChama, this.materialChama);
      chama.position.set(lado, BOCAL_JETPACK_LOCAL.y - 0.07, BOCAL_JETPACK_LOCAL.z);
      chama.visible = false;
      this.malha.add(chama);
      this.chamas.push(chama);
    }

    this.malha.add(corpo, visor, fuzil, mochila, this.luzBocal, this.escudoVisual.malha);
    this.lenco = new Lenco(this.malha);
  }

  private materialBocal: THREE.MeshStandardMaterial | null = null;
  private materialChama: THREE.MeshBasicMaterial | null = null;
  private chamas: THREE.Mesh[] = [];
  /** Intensidade atual das chamas (0 a 1), suavizada para não piscar. */
  private intensidadeChama = 0;
  private fuzilMalha: THREE.Mesh | null = null;
  /** Recuo atual do fuzil (m), que volta sozinho. */
  private recuoFuzil = 0;
  private escudoAntes = 0;
  private lenco: Lenco | null = null;

  /** Quanto o jetpack está ligado e com combustível (0 = desligado): chama, fumaça e som acompanham. */
  get intensidadeJetpack(): number {
    return this.intensidadeChama;
  }

  /** Empurra o fuzil para trás (tiro). Volta sozinho em alguns quadros. */
  recuarFuzil(metros: number): void {
    this.recuoFuzil = Math.min(0.15, this.recuoFuzil + metros);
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
    this.usandoJetpack = false;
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
    return BOCA_LOCAL.clone().applyAxisAngle(EIXO_Y, yaw).add(this.atual);
  }

  /** Ponto do bocal do jetpack no mundo (de onde sai a fumaça). */
  escapamento(yaw: number): THREE.Vector3 {
    return BOCAL_JETPACK_LOCAL.clone().applyAxisAngle(EIXO_Y, yaw).add(this.atual);
  }

  /** Um passo de física. `yaw` é a direção da câmera. Rode antes de `fisica.passo`. */
  passo(dt: number, entrada: Entrada, yaw: number, mirando: boolean): void {
    const k = config.kaze;
    const j = config.jetpack;
    this.pulou = false;
    this.pousouVelocidade = 0;
    this.yawAtual = yaw;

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

    // Segurar Espaço no ar (com combustível) liga o jetpack.
    const querVoar =
      this.jetpackLiberado &&
      !this.noChao &&
      entrada.segurando('Space') &&
      !entrada.apertou('Space') &&
      this.combustivel > 0;

    this.correndo = entrada.segurando('ShiftLeft') && !mirando && temDesejo;
    // Com o escudo ativo o Kaze anda mais devagar (mas pode atirar).
    const vel =
      (mirando ? k.velocidadeMirando : this.correndo ? k.velocidadeCorrer : k.velocidadeAndar) *
      (this.escudoAtivo > 0 ? config.escudo.fatorVelocidade : 1);
    desejo.multiplyScalar(vel);

    // Horizontal: acelera até a velocidade desejada e desacelera ao soltar.
    // No ar, a aceleração é reduzida pelo controle no ar. Voando sem input, a velocidade
    // fica como está: o impulso do jetpack não é anulado.
    const fator = this.noChao ? 1 : k.controleNoAr;
    if (!(querVoar && !temDesejo)) {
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
    } else if (querVoar) {
      this.usandoJetpack = true;
      this.combustivel = Math.max(0, this.combustivel - dt);
      this.velocidade.y = Math.min(this.velocidade.y + j.empuxo * dt, j.velocidadeMaximaSubida);
      // Impulso para a frente (direção da câmera), até a velocidade máxima nessa direção.
      if (this.velocidade.x * frente.x + this.velocidade.z * frente.z < j.velocidadeMaximaFrente) {
        this.velocidade.x += frente.x * j.impulsoFrente * dt;
        this.velocidade.z += frente.z * j.impulsoFrente * dt;
      }
    }
    this.velocidade.y += config.fisica.gravidade * dt;

    // Recarga do combustível no chão, depois de um pequeno atraso.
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
    const noChaoAntes = this.noChao;
    const vyAntes = this.velocidade.y;
    const movimento = { x: this.velocidade.x * dt, y: this.velocidade.y * dt, z: this.velocidade.z * dt };
    this.controlador.computeColliderMovement(this.colisor, movimento);
    const m = this.controlador.computedMovement();
    const t = this.corpo.translation();
    this.corpo.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
    this.noChao = this.controlador.computedGrounded();
    if (!noChaoAntes && this.noChao) this.pousouVelocidade = Math.max(0, -vyAntes);
    // Bateu a cabeça: para de subir.
    if (this.velocidade.y > 0 && m.y < movimento.y * 0.5) this.velocidade.y = 0;

    this.anterior.copy(this.atual);
    this.atual.set(t.x + m.x, t.y + m.y - k.meiaAltura - k.raio, t.z + m.z);
  }

  /** Efeitos que não são física: luz do bocal piscando e brilho do bocal. Rode a cada quadro. */
  atualizarEfeitos(dt: number): void {
    this.tempoLuz += dt;
    this.escudoVisual.atualizar(dt, this.escudoAtivo > 0 ? 1 : 0);
    if (this.usandoJetpack) {
      // Piscada irregular: duas ondas somadas, sem depender de aleatório.
      const piscada = 0.5 + 0.5 * Math.sin(this.tempoLuz * 47) * Math.sin(this.tempoLuz * 13 + 1);
      this.luzBocal.intensity = 1 + piscada * 2.5;
    } else {
      this.luzBocal.intensity = 0;
    }
    if (this.materialBocal) this.materialBocal.emissiveIntensity = this.usandoJetpack ? 2.5 : 0;

    // Chamas: crescem com o combustível e tremulam.
    const frac = this.combustivel / config.jetpack.combustivelMaximo;
    const alvo = this.usandoJetpack ? (0.35 + 0.65 * frac) * (0.85 + 0.15 * Math.sin(this.tempoLuz * 60)) : 0;
    this.intensidadeChama += (alvo - this.intensidadeChama) * Math.min(1, dt * 18);
    for (const c of this.chamas) {
      c.visible = this.intensidadeChama > 0.02;
      c.scale.set(1, 0.2 + this.intensidadeChama * 1.2, 1);
    }

    // Escudo: brilho ao ativar (quando o tempo sobe do zero).
    if (this.escudoAtivo > 0 && this.escudoAntes <= 0) this.escudoVisual.acender();
    this.escudoAntes = this.escudoAtivo;

    // Fuzil: recuo volta à posição com mola simples.
    this.recuoFuzil *= Math.exp(-dt * 16);
    if (this.fuzilMalha) {
      this.fuzilMalha.position.z = BOCA_LOCAL.z + 0.35 - this.recuoFuzil;
      this.fuzilMalha.rotation.x = this.recuoFuzil * 2;
    }

    this.lenco?.atualizar(dt, this.malha);
  }

  /** Centro e direção da frente do escudo, no mundo (para a bala bater nele). */
  escudoGeometria(): { centro: THREE.Vector3; frente: THREE.Vector3 } {
    return {
      centro: this.atual.clone().add(new THREE.Vector3(0, 1.0, 0)),
      frente: new THREE.Vector3(-Math.sin(this.yawAtual), 0, -Math.cos(this.yawAtual)),
    };
  }

  /** Uma bala bateu no escudo no ponto `ponto` (mundo): a ondulação aparece ali. */
  registrarImpactoEscudo(ponto: THREE.Vector3): void {
    const centro = this.atual.clone().add(new THREE.Vector3(0, 1.0, 0));
    const local = ponto.clone().sub(centro).applyAxisAngle(EIXO_Y, -this.yawAtual);
    this.escudoVisual.registrarImpacto(local);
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
