import * as THREE from 'three';
import { RAPIER, type Fisica } from '../../core/fisica';
import { config } from '../../data/config';
import type { Kaze } from '../kaze';
import type { Grade } from './navegacao';
import type { Projeteis } from './projeteis';
import { novoModelo, type Modelo } from '../modelo';

/** Estados da IA: parado/alerta, ir para cobertura, atacar, recuperar, tomar dano, morrer. */
export type Estado = 'alerta' | 'cobertura' | 'atacar' | 'recuperar' | 'dano' | 'morrer';

/** O que a IA precisa do mundo a cada passo. */
export interface Contexto {
  kaze: Kaze;
  fisica: Fisica;
  grade: Grade;
  projeteis: Projeteis;
  /** Pontos de cobertura do mapa e onde cada inimigo já está indo (para não se empilharem). */
  coberturas: THREE.Vector3[];
  ocupadas: THREE.Vector3[];
  /** Dano no Kaze vindo de um golpe corpo a corpo (o Combate decide escudo e indicador). */
  acertarKaze(dano: number, origem: THREE.Vector3): void;
}

/** Altura do centro da cápsula (m) e meia-altura/raio, iguais ao Kaze. */
const CENTRO = 0.9;
const MEIA_ALTURA = 0.5;
const RAIO = 0.4;
const GRAU = Math.PI / 180;
const TEMPO_DANO = 0.2;

/**
 * Base dos inimigos: cápsula vermelha (provisória), colisor cinemático com controlador
 * do Rapier, movimento pela grade de navegação, linha de visão por raycast e a morte.
 * Cada tipo (atirador, taco) implementa `pensar`.
 */
export abstract class Inimigo {
  readonly malha = new THREE.Group();
  readonly corpo: RAPIER.RigidBody;
  readonly colisor: RAPIER.Collider;
  protected controlador: RAPIER.KinematicCharacterController;
  protected material: THREE.MeshStandardMaterial;
  vida: number;
  estado: Estado = 'alerta';
  morto = false;
  /** Já sumiu da cena (pode ser descartado pela lista). */
  removido = false;
  /** Tempo do estado atual (s). */
  protected tempo: number;
  /** Relógio do inimigo, para os brilhos pulsando. */
  protected relogio = 0;
  protected caminho: THREE.Vector3[] = [];
  private replanejar = 0;
  protected yaw = 0;
  private tempoMorte = 0;
  /** Modelo animado, quando já carregou (antes disso, segue a cápsula provisória). */
  protected modelo: Modelo | null = null;
  private corpoMalha: THREE.Mesh;
  /** Tempo restante do flash branco no acerto (s). */
  private flashTempo = 0;

  constructor(
    protected fisica: Fisica,
    protected cena: THREE.Scene,
    pes: THREE.Vector3,
    vida: number,
    tempoReacao: number,
  ) {
    this.vida = vida;
    this.tempo = tempoReacao;
    this.corpo = fisica.mundo.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pes.x, pes.y + CENTRO, pes.z),
    );
    this.colisor = fisica.mundo.createCollider(RAPIER.ColliderDesc.capsule(MEIA_ALTURA, RAIO), this.corpo);
    this.controlador = fisica.mundo.createCharacterController(0.02);
    this.controlador.enableSnapToGround(0.3);
    this.controlador.enableAutostep(config.kaze.alturaDegrau, 0.2, true);
    this.controlador.setMaxSlopeClimbAngle(config.kaze.inclinacaoMaxima * GRAU);

    this.material = new THREE.MeshStandardMaterial({
      color: 0xc23b3b,
      roughness: 0.6,
      emissive: 0xff2a2a,
      emissiveIntensity: 0,
    });
    this.corpoMalha = new THREE.Mesh(new THREE.CapsuleGeometry(RAIO, MEIA_ALTURA * 2, 6, 12), this.material);
    this.corpoMalha.position.y = CENTRO;
    this.corpoMalha.castShadow = true;
    this.malha.add(this.corpoMalha);
    cena.add(this.malha);
  }

  /**
   * Troca a cápsula pelo modelo `url` quando ele carregar. A cápsula some, e o modelo
   * fica com os pés na origem (como a cápsula, que tem os pés no chão).
   */
  protected anexarModelo(url: string): void {
    novoModelo(url)
      .then((m) => {
        if (this.removido) return;
        this.modelo = m;
        m.raiz.scale.setScalar(config.inimigos.escalaModelo);
        this.malha.add(m.raiz);
        this.corpoMalha.visible = false;
        this.aoTrocarParaModelo();
        m.tocar(this.animacao());
      })
      .catch((erro) => console.warn(`[inimigo] Modelo indisponível, segue a cápsula: ${url}`, erro));
  }

  /** Gancho: o tipo ajusta o que sobra da versão provisória (ex.: o taco desenhado). */
  protected aoTrocarParaModelo(): void {}

  /** Nome da animação para o estado atual. Cada tipo pode trocar o mapeamento. */
  protected animacao(): string {
    switch (this.estado) {
      case 'cobertura':
        return 'andar';
      case 'dano':
        return 'dano';
      case 'morrer':
        return 'morrer';
      default:
        return 'parado';
    }
  }

  /** Pés no chão, lidos do corpo físico. */
  get pos(): THREE.Vector3 {
    const t = this.corpo.translation();
    return new THREE.Vector3(t.x, t.y - CENTRO, t.z);
  }

  /** Cada tipo decide o que fazer quando não está tomando dano nem morto. */
  protected abstract pensar(dt: number, ctx: Contexto): void;
  /** Estado depois de tomar dano (cada tipo volta para o seu). */
  protected abstract estadoDepoisDoDano(): Estado;

  /** Um passo de IA. Rode antes de `fisica.passo`. */
  passo(dt: number, ctx: Contexto): void {
    if (this.morto) return;
    this.relogio += dt;
    if (this.estado === 'dano') {
      this.tempo -= dt;
      if (this.tempo <= 0) this.estado = this.estadoDepoisDoDano();
      return;
    }
    this.pensar(dt, ctx);
  }

  receberDano(dano: number): void {
    if (this.morto) return;
    this.flashTempo = config.feel.piscadaAcerto;
    this.vida -= dano;
    if (this.vida <= 0) {
      this.morrer();
      return;
    }
    this.estado = 'dano';
    this.tempo = TEMPO_DANO;
    this.caminho = [];
  }

  private morrer(): void {
    this.morto = true;
    this.vida = 0;
    this.estado = 'morrer';
    this.tempoMorte = config.inimigos.atirador.tempoMorte;
    this.fisica.remover(this.colisor);
  }

  /** Visual: posição, giro e o corpo tombando. Rode a cada quadro. */
  atualizarVisual(dt: number): void {
    const p = this.pos;
    this.malha.position.set(p.x, p.y, p.z);
    this.malha.rotation.y = this.yaw;
    this.flashTempo = Math.max(0, this.flashTempo - dt);
    const flash = this.flashTempo > 0;
    if (flash) this.material.emissiveIntensity = 3;
    if (this.modelo) {
      this.modelo.tocar(this.animacao(), { uma: this.estado === 'dano' || this.estado === 'morrer' });
      this.modelo.atualizar(dt);
      this.modelo.piscar(flash ? 1 : 0);
    }
    if (this.morto) {
      this.malha.rotation.x = Math.min(Math.PI / 2, this.malha.rotation.x + dt * 4);
      this.tempoMorte -= dt;
      if (this.tempoMorte <= 0 && !this.removido) {
        this.removido = true;
        this.cena.remove(this.malha);
      }
    }
  }

  /** Brilho pulsando (aviso antes de atirar ou bater). `ligado` decide se aparece. */
  protected brilhar(ligado: boolean): void {
    this.material.emissiveIntensity = ligado ? 1.2 + Math.sin(this.relogio * 30) * 0.8 : 0;
  }

  protected distanciaXZ(p: THREE.Vector3, q: THREE.Vector3): number {
    return Math.hypot(p.x - q.x, p.z - q.z);
  }

  /** Olha para `alvo` (só no plano). */
  protected olhar(alvo: THREE.Vector3): void {
    const p = this.pos;
    this.yaw = Math.atan2(alvo.x - p.x, alvo.z - p.z);
  }

  /**
   * Anda até `destino` pela grade de navegação. Refaz o caminho a cada 0,5 s
   * e vai de ponto em ponto; o controlador do Rapier cuida de degraus e paredes.
   */
  protected andarPara(dt: number, destino: THREE.Vector3, velocidade: number, grade: Grade): void {
    const p = this.pos;
    this.replanejar -= dt;
    if (this.replanejar <= 0 || this.caminho.length === 0) {
      this.caminho = grade.caminho(p, destino) ?? [destino.clone()];
      this.replanejar = 0.5;
    }
    while (this.caminho.length > 1 && this.distanciaXZ(p, this.caminho[0]) < 0.3) this.caminho.shift();
    const alvo = this.caminho[0] ?? destino;
    this.olhar(alvo);
    const dx = alvo.x - p.x;
    const dz = alvo.z - p.z;
    const len = Math.hypot(dx, dz);
    if (len < 1e-4) return;
    const passo = Math.min(len, velocidade * dt);
    this.mover((dx / len) * passo, (dz / len) * passo);
  }

  /** Move o corpo (com colisão) e puxa um pouco para baixo para ficar grudado no chão. */
  protected mover(dx: number, dz: number): void {
    const t = this.corpo.translation();
    this.controlador.computeColliderMovement(this.colisor, { x: dx, y: -0.1, z: dz });
    const m = this.controlador.computedMovement();
    this.corpo.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
  }

  /** Linha de visão até o Kaze: o primeiro obstáculo do raio tem que ser o próprio Kaze. */
  protected ve(ctx: Contexto): boolean {
    const olho = this.pos.add(new THREE.Vector3(0, 1.5, 0));
    const alvo = ctx.kaze.posicao.clone().add(new THREE.Vector3(0, 1.0, 0));
    const d = alvo.clone().sub(olho);
    const len = d.length();
    if (len > config.inimigos.atirador.alcanceVisao) return false;
    d.divideScalar(len);
    const hit = ctx.fisica.mundo.castRay(new RAPIER.Ray(olho, d), len, true, undefined, undefined, this.colisor);
    return hit !== null && hit.collider.handle === ctx.kaze.colisor.handle;
  }
}
