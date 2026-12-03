import type { Audio } from '../core/audio';
import { SONS } from '../core/sons';
import * as THREE from 'three';
import { RAPIER, type Fisica } from '../core/fisica';
import { config } from '../data/config';
import type { Kaze } from '../personagens/kaze';
import type { Projeteis } from '../personagens/inimigos/projeteis';
import { MODELOS, novoModelo, type Modelo } from '../personagens/modelo';
import type { Hud } from './hud';
import type { Legenda } from './cinematica';

/** O que o chefe precisa do combate: as balas e o dano no Kaze (com escudo e indicador). */
export interface Combate {
  projeteis: Projeteis;
  acertarKaze(dano: number, origem: THREE.Vector3): void;
}

export interface OpcoesChefe {
  fisica: Fisica;
  cena: THREE.Scene;
  kaze: Kaze;
  combate: Combate;
  hud: Hud;
  legenda: Legenda;
  /** Hora da virada (50% da vida): a Fase toca a cena e chama `retomarFase2`. */
  aoVirar(): void;
  /** Chefe caiu de joelhos: a Fase toca a cena final. */
  aoDerrotar(): void;
  /** Áudio do jogo (sons 3D dos ataques e do dano). */
  audio?: Audio;
  /** Tremor de câmera (força): golpes e explosões do chefe. A Fase respeita a opção de tremor. */
  tremor?: (forca: number) => void;
}

type Estado = 'parado' | 'luta' | 'cena' | 'atordoado' | 'morrendo' | 'morto';
type Ataque = 'moedor' | 'marretada' | 'investida' | 'barril';

const cfg = config.chefe;
const GRAU = Math.PI / 180;
const ALTURA_CENTRO = 1.15;
const PROVOCACOES = [
  'Volta pra casa, moleque! Ah, é... cê não tem mais casa.',
  'Vem! Vem que eu tô com saudade de quebrar alguém!',
];

/** Barril arremessado pelo chefe: corpo cinemático para o Rapier conseguir acertar com um tiro. */
interface Barril {
  malha: THREE.Mesh;
  corpo: RAPIER.RigidBody;
  colisor: RAPIER.Collider;
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  tempo: number;
  lancado: boolean;
}

interface Zona {
  malha: THREE.Mesh;
  pos: THREE.Vector3;
  tempo: number;
}

/**
 * Marretão, o chefe do beco. Provisório: cápsula vermelha bem maior que o Kaze,
 * com uma caixa laranja nas costas (o ponto fraco: enquanto ele está atordoado, o dano
 * é triplo). Ataques com aviso antes; fase 2 a partir de 50% da vida.
 */
export class Chefe {
  readonly malha = new THREE.Group();
  readonly corpo: RAPIER.RigidBody;
  readonly colisor: RAPIER.Collider;
  private controlador: RAPIER.KinematicCharacterController;
  private material: THREE.MeshStandardMaterial;
  private caixa: THREE.MeshStandardMaterial;
  private anel: THREE.Mesh;
  private linha: THREE.Mesh;
  private barril: Barril | null = null;
  private zonas: Zona[] = [];
  vida = cfg.vida;
  estado: Estado = 'parado';
  fase2 = false;
  private ataque: Ataque | null = null;
  private faseAtaque: 'aviso' | 'exec' = 'aviso';
  private tempo = 0;
  private pausa = 0;
  private sequencia = 0;
  private tiroTempo = 0;
  private acertou = false;
  private dirInvestida = new THREE.Vector3();
  private provocacao = cfg.provocacaoIntervalo;
  private provocacaoIndice = 0;
  private yaw = 0;
  private relogio = 0;
  private tempoMorte = 0;
  private morteAvisada = false;
  private pos = new THREE.Vector3();
  private modelo: Modelo | null = null;
  private andando = false;
  private posAnterior = new THREE.Vector3();

  constructor(
    private o: OpcoesChefe,
    pes: THREE.Vector3,
  ) {
    this.pos.copy(pes);
    this.corpo = o.fisica.mundo.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pes.x, pes.y + ALTURA_CENTRO, pes.z),
    );
    this.colisor = o.fisica.mundo.createCollider(RAPIER.ColliderDesc.capsule(0.45, 0.7), this.corpo);
    this.controlador = o.fisica.mundo.createCharacterController(0.02);
    this.controlador.enableSnapToGround(0.3);

    this.material = new THREE.MeshStandardMaterial({ color: 0xc23b3b, roughness: 0.6, emissive: 0xff2a2a, emissiveIntensity: 0 });
    this.caixa = new THREE.MeshStandardMaterial({ color: 0xffa040, emissive: 0xff7a1a, emissiveIntensity: 0.6 });
    const corpoMalha = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 0.9, 6, 14), this.material);
    corpoMalha.position.y = ALTURA_CENTRO;
    corpoMalha.castShadow = true;
    const caixa = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.4), this.caixa);
    caixa.position.set(0, 1.5, 0.75);
    this.malha.add(corpoMalha, caixa);

    // Aviso no chão: anel da marretada e linha da investida (escondidos até usar).
    this.anel = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.0, 48),
      new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.6, side: THREE.DoubleSide }),
    );
    this.anel.rotation.x = -Math.PI / 2;
    this.anel.visible = false;
    this.linha = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 12),
      new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
    );
    this.linha.rotation.x = -Math.PI / 2;
    this.linha.visible = false;
    o.cena.add(this.malha, this.anel, this.linha);

    // Modelo animado do Marretão: troca a cápsula quando carregar. A caixa laranja (ponto fraco) fica.
    novoModelo(MODELOS.marretao)
      .then((m) => {
        this.modelo = m;
        this.malha.add(m.raiz);
        corpoMalha.visible = false;
        m.tocar('parado');
      })
      .catch((erro) => console.warn('[chefe] Modelo indisponível, segue a cápsula.', erro));
  }

  /** Animação para o que o chefe está fazendo agora. */
  private animacao(): string {
    switch (this.estado) {
      case 'atordoado':
        return 'atordoado';
      case 'morrendo':
      case 'morto':
        return 'cair_de_joelhos';
      case 'luta':
        if (this.ataque && this.faseAtaque === 'exec') {
          return { moedor: 'moedor', marretada: 'marretada', investida: 'investida', barril: 'arremessar' }[this.ataque];
        }
        return this.andando ? 'andar' : 'parado';
      default:
        return 'parado';
    }
  }

  /** Pés do chefe no mundo. */
  get posicao(): THREE.Vector3 {
    return this.pos.clone();
  }

  /** Handle do colisor do chefe e do barril (para o tiro saber o que acertou). */
  get handleBarril(): number | null {
    return this.barril?.colisor.handle ?? null;
  }

  /** Começa a luta (depois da entrada). */
  iniciar(): void {
    this.estado = 'luta';
    this.pausa = 1.5;
    this.o.hud.mostrarChefe(true, 1);
    this.o.legenda.mostrar('Marretão', PROVOCACOES[0], 3);
  }

  /** Volta da virada: fase 2, mais rápido e com o barril. */
  retomarFase2(): void {
    this.fase2 = true;
    this.estado = 'luta';
    this.pausa = 1;
  }

  /** Dano vindo do tiro do Kaze (a Fase chama). Só dá dano enquanto a luta roda. */
  receberDano(dano: number): void {
    if (this.estado !== 'luta' && this.estado !== 'atordoado') return;
    const multiplicador = this.estado === 'atordoado' ? cfg.danoTriplo : 1;
    this.vida = Math.max(0, this.vida - dano * multiplicador);
    this.o.hud.mostrarChefe(true, this.vida / cfg.vida);
    if (this.vida <= 0) {
      this.morrer();
      return;
    }
    if (!this.fase2 && this.vida <= cfg.vida * cfg.limiarFase2) {
      this.estado = 'cena';
      this.zerarAtaque();
      this.o.aoVirar();
    }
  }

  /** O tiro acertou o barril no ar: ele explode ali. */
  explodirBarril(): void {
    if (this.barril) this.explodir();
  }

  /** Um passo de luta. A Fase chama com o tempo de jogo (já em câmera lenta, se for o caso). */
  passo(dt: number): void {
    this.relogio += dt;
    this.atualizarZonas(dt);
    if (this.estado === 'morrendo') {
      this.passoMorte(dt);
      return;
    }
    if (this.estado === 'atordoado') {
      this.tempo -= dt;
      this.material.emissiveIntensity = Math.max(0, Math.sin(this.relogio * 8)) * 0.6;
      if (this.tempo <= 0) {
        this.estado = 'luta';
        this.pausa = 0.5;
        this.material.emissiveIntensity = 0;
      }
      return;
    }
    if (this.estado !== 'luta') return;

    const k = this.o.kaze.posicao;
    this.olhar(k);
    this.provocacao -= dt;
    if (this.provocacao <= 0 && this.ataque === null) {
      this.o.legenda.mostrar('Marretão', PROVOCACOES[this.provocacaoIndice++ % PROVOCACOES.length], 2.5);
      this.provocacao = cfg.provocacaoIntervalo;
    }

    if (this.ataque === null) {
      this.andarAte(dt, k);
      this.pausa -= dt;
      if (this.pausa <= 0) this.iniciarAtaque(this.proximoAtaque());
      return;
    }
    this.executar(dt, k);
  }

  /** Visual: posição, giro e os avisos. Rode a cada quadro. */
  atualizarVisual(dt: number): void {
    this.andando = this.pos.distanceToSquared(this.posAnterior) > 1e-6;
    this.posAnterior.copy(this.pos);
    this.malha.position.copy(this.pos);
    this.malha.rotation.y = this.yaw;
    if (this.modelo) {
      this.modelo.tocar(this.animacao(), { uma: this.estado === 'morrendo' || this.estado === 'morto' });
      this.modelo.atualizar(dt);
    }
    if (this.estado === 'morrendo' || this.estado === 'morto') {
      this.malha.rotation.x = Math.min(0.5, this.malha.rotation.x + dt * 0.5);
    }
    if (this.estado === 'morrendo') {
      this.caixa.emissiveIntensity = 0.6 + Math.abs(Math.sin(this.relogio * 30)) * 3;
    }
    const aviso = this.faseAtaque === 'aviso' && this.ataque !== null;
    this.material.emissiveIntensity = aviso ? 0.8 + Math.sin(this.relogio * 20) * 0.6 : this.material.emissiveIntensity;
    if (!aviso && this.estado === 'luta') this.material.emissiveIntensity = 0;
  }

  /** Cancela o que estiver acontecendo (virada, morte). */
  private zerarAtaque(): void {
    this.ataque = null;
    this.anel.visible = false;
    this.linha.visible = false;
    if (this.barril) this.apagarBarril();
  }

  private proximoAtaque(): Ataque {
    if (!this.fase2) {
      const ciclo: Ataque[] = ['moedor', 'marretada', 'investida'];
      return ciclo[this.sequencia++ % ciclo.length];
    }
    // Fase 2: combinações. Investida já vai seguida de marretada.
    const ciclo: Ataque[] = ['investida', 'marretada', 'moedor', 'barril'];
    return ciclo[this.sequencia++ % ciclo.length];
  }

  private iniciarAtaque(tipo: Ataque): void {
    this.ataque = tipo;
    this.faseAtaque = 'aviso';
    this.acertou = false;
    const som = this.o.audio;
    if (som) {
      if (tipo === 'marretada') som.tocarEm(SONS.marretaBalanco, this.pos, 0.9);
      if (tipo === 'investida') som.tocarEm(SONS.investida, this.pos, 1);
      if (tipo === 'moedor') som.tocarEm(SONS.tiroRajada, this.pos, 1);
    }
    const p = this.pos;
    const k = this.o.kaze.posicao;
    if (tipo === 'moedor') {
      this.tempo = cfg.moedor.aviso;
    } else if (tipo === 'marretada') {
      this.tempo = cfg.marretada.aviso;
      this.anel.position.set(p.x, 0.05, p.z);
      this.anel.scale.setScalar(0.1);
      this.anel.visible = true;
    } else if (tipo === 'investida') {
      this.tempo = cfg.investida.aviso;
      this.dirInvestida.set(k.x - p.x, 0, k.z - p.z).normalize();
      this.linha.position.set(p.x, 0.05, p.z).addScaledVector(this.dirInvestida, 6);
      this.linha.rotation.set(-Math.PI / 2, 0, -Math.atan2(this.dirInvestida.z, this.dirInvestida.x) + Math.PI / 2);
      this.linha.visible = true;
    } else {
      this.tempo = cfg.barril.aviso;
      this.criarBarril();
    }
  }

  private executar(dt: number, k: THREE.Vector3): void {
    switch (this.ataque) {
      case 'moedor':
        this.executarMoedor(dt);
        break;
      case 'marretada':
        this.executarMarretada(dt, k);
        break;
      case 'investida':
        this.executarInvestida(dt, k);
        break;
      case 'barril':
        this.executarBarril(dt, k);
        break;
      default:
        break;
    }
  }

  private terminarAtaque(): void {
    this.ataque = null;
    this.anel.visible = false;
    this.linha.visible = false;
    this.pausa = this.fase2 ? cfg.pausaFase2 : cfg.pausaFase1;
    // Fase 2: depois da investida, a marretada vem logo em seguida (combo).
    if (this.fase2 && this.sequencia > 0 && this.sequencia % 4 === 1) this.pausa = 0.2;
  }

  private executarMoedor(dt: number): void {
    const m = cfg.moedor;
    this.tempo -= dt;
    if (this.faseAtaque === 'aviso') {
      if (this.tempo <= 0) {
        this.faseAtaque = 'exec';
        this.tempo = m.duracao;
        this.tiroTempo = 0;
      }
      return;
    }
    this.tiroTempo -= dt;
    if (this.tiroTempo <= 0) {
      this.tiroTempo = m.intervaloTiro;
      const origem = this.pos.clone().add(new THREE.Vector3(0.9, 1.5, 0));
      const alvo = this.o.kaze.posicao.clone().add(new THREE.Vector3(0, 1.0, 0));
      const dir = alvo.sub(origem).normalize();
      const k = Math.tan(m.precisao * GRAU);
      dir.add(new THREE.Vector3((Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k)).normalize();
      this.o.combate.projeteis.disparar(origem, dir, m.dano, this.colisor);
    }
    if (this.tempo <= 0) this.terminarAtaque();
  }

  private executarMarretada(dt: number, k: THREE.Vector3): void {
    const m = cfg.marretada;
    if (this.faseAtaque === 'aviso') {
      this.tempo -= dt;
      this.anel.scale.setScalar(0.1 + (1 - Math.max(0, this.tempo) / m.aviso) * 0.9);
      if (this.tempo <= 0) {
        this.faseAtaque = 'exec';
        this.tempo = m.duracao;
        this.anel.visible = false;
        this.anelOnda(0);
        this.o.audio?.tocarEm(SONS.marretada, this.pos, 1);
        this.o.tremor?.(config.feel.tremorChefe);
      }
      return;
    }
    this.tempo -= dt;
    const t = m.duracao - Math.max(0, this.tempo);
    const raio = Math.min(m.alcance, (t / m.duracao) * m.alcance);
    this.anelOnda(raio);
    const d = Math.hypot(k.x - this.pos.x, k.z - this.pos.z);
    if (!this.acertou && Math.abs(d - raio) < m.largura / 2 && k.y < m.alturaPulo) {
      this.acertou = true;
      this.o.combate.acertarKaze(m.dano, this.pos);
    }
    if (this.tempo <= 0) this.terminarAtaque();
  }

  /** Onda de choque: anel vermelho que cresce no chão (só visual; o dano é calculado à parte). */
  private anelOnda(raio: number): void {
    this.anel.visible = raio > 0.05;
    this.anel.position.set(this.pos.x, 0.05, this.pos.z);
    this.anel.scale.setScalar(Math.max(0.05, raio));
  }

  private executarInvestida(dt: number, k: THREE.Vector3): void {
    const inv = cfg.investida;
    if (this.faseAtaque === 'aviso') {
      this.tempo -= dt;
      if (this.tempo <= 0) {
        this.faseAtaque = 'exec';
        this.tempo = inv.duracao;
        this.linha.visible = false;
      }
      return;
    }
    this.tempo -= dt;
    const passo = inv.velocidade * dt;
    const bloqueado = this.mover(this.dirInvestida.x * passo, this.dirInvestida.z * passo, passo);
    if (bloqueado) {
      this.o.tremor?.(config.feel.tremorChefe);
      // Bateu na parede: atordoado, com a caixa exposta.
      this.estado = 'atordoado';
      this.tempo = inv.atordoado;
      this.zerarAtaque();
      return;
    }
    if (!this.acertou && Math.hypot(k.x - this.pos.x, k.z - this.pos.z) < inv.alcancePego) {
      this.acertou = true;
      this.o.combate.acertarKaze(inv.dano, this.pos);
    }
    if (this.tempo <= 0 || this.acertou) this.terminarAtaque();
  }

  private criarBarril(): void {
    const malha = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 0.9, 12),
      new THREE.MeshStandardMaterial({ color: 0x8a3b1e, emissive: 0xff5a10, emissiveIntensity: 2 }),
    );
    const pos = this.pos.clone().add(new THREE.Vector3(0.9, 1.8, 0.4));
    const corpo = this.o.fisica.mundo.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos.x, pos.y, pos.z));
    const colisor = this.o.fisica.mundo.createCollider(RAPIER.ColliderDesc.ball(0.5), corpo);
    malha.position.copy(pos);
    this.o.cena.add(malha);
    this.barril = { malha, corpo, colisor, pos, dir: new THREE.Vector3(), tempo: 0, lancado: false };
  }

  private executarBarril(dt: number, k: THREE.Vector3): void {
    const b = this.barril;
    if (!b) return;
    if (!b.lancado) {
      this.tempo -= dt;
      b.malha.scale.setScalar(1 + (1 - Math.max(0, this.tempo) / cfg.barril.aviso) * 0.3);
      b.pos.set(this.pos.x + 0.9, 1.8, this.pos.z + 0.4);
      if (this.tempo > 0) return;
      b.lancado = true;
      b.dir.set(k.x - b.pos.x, 0, k.z - b.pos.z).normalize();
      b.tempo = 0;
    }
    const v = cfg.barril.velocidade * dt;
    b.pos.addScaledVector(b.dir, v);
    b.tempo += dt;
    b.corpo.setNextKinematicTranslation({ x: b.pos.x, y: b.pos.y, z: b.pos.z });
    b.malha.position.copy(b.pos);
    b.malha.rotation.x += dt * 8;
    const perto = Math.hypot(k.x - b.pos.x, k.z - b.pos.z) < 1.2;
    if (perto || b.tempo > cfg.barril.tempoMax) {
      this.explodir();
    }
  }

  /** Explode o barril onde ele está: vira uma zona de fogo (dano ao Kaze enquanto ele estiver dentro). */
  private explodir(): void {
    const b = this.barril;
    if (!b) return;
    this.o.tremor?.(config.feel.tremorExplosao);
    const malha = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.barril.raioFogo, cfg.barril.raioFogo, 0.1, 24),
      new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.55 }),
    );
    malha.position.set(b.pos.x, 0.05, b.pos.z);
    this.o.cena.add(malha);
    this.zonas.push({ malha, pos: new THREE.Vector3(b.pos.x, 0, b.pos.z), tempo: cfg.barril.duracaoFogo });
    this.apagarBarril();
    // O impacto direto também machuca quem está perto.
    const d = Math.hypot(this.o.kaze.posicao.x - b.pos.x, this.o.kaze.posicao.z - b.pos.z);
    if (d < cfg.barril.raioFogo) this.o.kaze.receberDano(cfg.barril.dano, false);
  }

  private apagarBarril(): void {
    const b = this.barril;
    if (!b) return;
    this.o.cena.remove(b.malha);
    this.o.fisica.remover(b.colisor);
    this.barril = null;
    if (this.ataque === 'barril') this.terminarAtaque();
  }

  private atualizarZonas(dt: number): void {
    const k = this.o.kaze.posicao;
    this.zonas = this.zonas.filter((z) => {
      z.tempo -= dt;
      if (Math.hypot(k.x - z.pos.x, k.z - z.pos.z) < cfg.barril.raioFogo) {
        this.o.kaze.receberDano(cfg.barril.danoFogoPorSegundo * dt, false);
      }
      if (z.tempo <= 0) {
        this.o.cena.remove(z.malha);
        return false;
      }
      return true;
    });
  }

  private passoMorte(dt: number): void {
    this.tempoMorte -= dt;
    if (this.tempoMorte <= 0) {
      this.estado = 'morto';
      this.material.emissiveIntensity = 0;
      if (!this.morteAvisada) {
        this.morteAvisada = true;
        this.o.aoDerrotar();
      }
    }
  }

  private morrer(): void {
    this.zerarAtaque();
    this.estado = 'morrendo';
    this.tempoMorte = cfg.tempoMorte;
    this.o.fisica.remover(this.colisor);
    this.o.legenda.mostrar('Marretão', 'Isso... não acabou... a Brasa vai te achar...', 4);
    this.o.hud.mostrarChefe(true, 0);
  }

  /** Anda até ficar a `distanciaAlvo` do Kaze. */
  private andarAte(dt: number, k: THREE.Vector3): void {
    const d = Math.hypot(k.x - this.pos.x, k.z - this.pos.z);
    if (d <= cfg.distanciaAlvo) return;
    const passo = Math.min(d - cfg.distanciaAlvo, cfg.velocidadeAndar * dt);
    const dx = ((k.x - this.pos.x) / d) * passo;
    const dz = ((k.z - this.pos.z) / d) * passo;
    this.mover(dx, dz, passo);
  }

  /** Move com colisão. Devolve true se a parede travou o movimento (para a investida). */
  private mover(dx: number, dz: number, esperado: number): boolean {
    const t = this.corpo.translation();
    this.controlador.computeColliderMovement(this.colisor, { x: dx, y: -0.1, z: dz });
    const m = this.controlador.computedMovement();
    this.corpo.setNextKinematicTranslation({ x: t.x + m.x, y: t.y + m.y, z: t.z + m.z });
    this.pos.set(t.x + m.x, t.y + m.y - ALTURA_CENTRO, t.z + m.z);
    return esperado > 0 && Math.hypot(m.x, m.z) < esperado * 0.5;
  }

  private olhar(alvo: THREE.Vector3): void {
    this.yaw = Math.atan2(alvo.x - this.pos.x, alvo.z - this.pos.z);
  }
}
