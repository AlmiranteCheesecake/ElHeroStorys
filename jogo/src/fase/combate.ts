import { Audio } from '../core/audio';
import { SONS, umDe } from '../core/sons';
import * as THREE from 'three';
import type { Fisica } from '../core/fisica';
import { config } from '../data/config';
import type { Acerto } from '../armas/arma';
import { Atirador } from '../personagens/inimigos/atirador';
import { Taco } from '../personagens/inimigos/taco';
import { Grade, type Limites } from '../personagens/inimigos/navegacao';
import { Inimigo, type Contexto } from '../personagens/inimigos/inimigo';
import { Projeteis, type Bloqueio } from '../personagens/inimigos/projeteis';
import type { Kaze } from '../personagens/kaze';
import type { Hud } from './hud';
import type { Cobertura, Onda, Vec3 } from './layout';

export interface OpcoesCombate {
  cena: THREE.Scene;
  fisica: Fisica;
  kaze: Kaze;
  hud: Hud;
  /** Ondas do trecho, em ordem. */
  ondas: Onda[];
  coberturas: Cobertura[];
  /** Barris em chamas do trecho (posição no chão). */
  barris: Vec3[];
  /** Área da grade de navegação (m). */
  limites: Limites;
  /** Uma bala foi barrada pelo escudo (som e marca no Kaze). */
  aoBloquearTiro(): void;
  aoIniciarOnda(numero: number, total: number): void;
  aoConcluirOnda(proxima: number): void;
  /** Áudio do jogo, para os sons de tiro inimigo (3D), acerto e dano. */
  audio?: Audio;
}

/**
 * Combate da fase: ondas do tiroteio, inimigos, balas, barris e o dano no Kaze.
 * `proxima` é a onda que está acontecendo (ou a próxima a começar). Se o Kaze morrer,
 * a Fase volta para o checkpoint dessa onda com as anteriores já contadas como feitas.
 */
export class Combate {
  readonly grade: Grade;
  readonly projeteis: Projeteis;
  private inimigos: Inimigo[] = [];

  /** Malhas dos inimigos vivos (para o contorno opcional dos personagens). */
  get malhasVivas(): THREE.Object3D[] {
    return this.inimigos.filter((i) => !i.morto).map((i) => i.malha);
  }
  private porColisor = new Map<number, Inimigo>();
  private coberturas: THREE.Vector3[];
  private ocupadas: THREE.Vector3[] = [];
  private yaw = 0;
  /** Balas barradas pelo escudo desde o começo do combate (para a depuração e o teste). */
  balasBloqueadas = 0;
  /** Índice da onda que está acontecendo, ou da próxima a começar. */
  proxima: number;
  /** Uma onda está rolando agora. */
  ativa = false;

  constructor(
    private o: OpcoesCombate,
    inicio: number,
  ) {
    this.proxima = inicio;
    this.grade = new Grade(o.fisica, o.limites, o.kaze.colisor);
    this.projeteis = new Projeteis(o.cena, o.fisica, (h) => this.porColisor.has(h));
    if (o.audio) {
      const audio = o.audio;
      this.projeteis.aoDisparar = (origem) => audio.tocarEm(umDe(SONS.tiroPistola), origem, 0.7);
    }
    this.coberturas = o.coberturas.map((c) => new THREE.Vector3(c.posicao[0], c.posicao[1], c.posicao[2]));
  }

  get total(): number {
    return this.o.ondas.length;
  }

  /** Pode sair do trecho? Só depois de todas as ondas. */
  get podeAvancar(): boolean {
    return this.proxima >= this.total && !this.ativa;
  }

  /** Um passo de combate. Rode antes de `fisica.passo`. */
  passo(dt: number, yaw: number): void {
    this.yaw = yaw;
    const k = this.o.kaze;

    if (!this.ativa && this.proxima < this.total && this.passouLinha()) {
      this.iniciarOnda();
    }

    const ctx: Contexto = {
      kaze: k,
      fisica: this.o.fisica,
      grade: this.grade,
      projeteis: this.projeteis,
      coberturas: this.coberturas,
      ocupadas: this.ocupadas,
      acertarKaze: (dano, origem) => this.acertarKaze(dano, origem),
    };
    // Coberturas ocupadas: só de atiradores vivos, reconstruídas a cada passo (nada fica preso).
    this.ocupadas.length = 0;
    for (const i of this.inimigos) {
      if (i instanceof Atirador && !i.morto && i.coberturaAtual) this.ocupadas.push(i.coberturaAtual);
    }
    for (const i of this.inimigos) i.passo(dt, ctx);

    // Escudo ativo: as balas da frente batem na calota antes de chegar ao Kaze.
    let escudo: Bloqueio | null = null;
    if (k.escudoAtivo > 0) {
      const g = k.escudoGeometria();
      escudo = {
        centro: g.centro,
        frente: g.frente,
        raio: config.escudo.raio,
        cosAngulo: Math.cos(config.escudo.anguloGraus * Math.PI / 180),
        aoBloquear: (ponto) => {
          k.registrarImpactoEscudo(ponto);
          this.balasBloqueadas++;
          this.o.aoBloquearTiro();
        },
      };
    }
    this.projeteis.atualizar(dt, k.colisor.handle, (dano, origem) => this.acertarKaze(dano, origem), escudo);

    // Barris em chamas: o fogo ignora o escudo.
    const p = k.posicao;
    for (const b of this.o.barris) {
      if (Math.hypot(p.x - b[0], p.z - b[2]) < config.barril.raio) {
        k.receberDano(config.barril.danoPorSegundo * dt, false);
      }
    }

    if (this.ativa && this.inimigos.every((i) => i.morto)) {
      this.ativa = false;
      this.proxima++;
      this.o.aoConcluirOnda(this.proxima);
    }
  }

  /** Visual dos inimigos (tombar, sumir). Rode a cada quadro. */
  atualizarVisual(dt: number): void {
    for (const i of this.inimigos) i.atualizarVisual(dt);
    this.inimigos = this.inimigos.filter((i) => {
      if (i.removido) {
        this.porColisor.delete(i.colisor.handle);
        return false;
      }
      return true;
    });
  }

  /** Inimigos ainda vivos. */
  get vivos(): number {
    return this.inimigos.filter((i) => !i.morto).length;
  }

  /** Peito do inimigo vivo mais perto de `p` (para a depuração), ou null. */
  maisProximo(p: THREE.Vector3): THREE.Vector3 | null {
    let melhor: THREE.Vector3 | null = null;
    let melhorDist = Infinity;
    for (const i of this.inimigos) {
      if (i.morto) continue;
      const f = i.pos;
      const d = Math.hypot(f.x - p.x, f.z - p.z);
      if (d < melhorDist) {
        melhorDist = d;
        melhor = new THREE.Vector3(f.x, f.y + 1.0, f.z);
      }
    }
    return melhor;
  }

  /** Um tiro do Kaze acertou algo. Devolve se foi inimigo e se foi na cabeça. */
  aoAcertar(acerto: Acerto): { inimigo: boolean; cabeca: boolean; abateu: boolean } {
    const i = this.porColisor.get(acerto.colisor.handle);
    if (!i || i.morto) return { inimigo: false, cabeca: false, abateu: false };
    const cabeca = acerto.ponto.y - i.pos.y >= config.inimigos.cabeca.altura;
    i.receberDano(acerto.dano * (cabeca ? config.inimigos.cabeca.multiplicador : 1));
    const abateu = i.morto;
    // Tiro na cabeça: som mais agudo, para ler o acerto de ouvido.
    this.o.audio?.tocar(SONS.acerto, 'efeitos', 0.6, cabeca ? config.feel.tomCabeca : 1);
    return { inimigo: true, cabeca, abateu };
  }

  /**
   * Dano no Kaze vindo de `origem`. Tiro de frente é barrado pelo escudo; o indicador
   * na borda da tela mostra de onde veio.
   */
  acertarKaze(dano: number, origem: THREE.Vector3): void {
    const k = this.o.kaze;
    const p = k.posicao;
    const dx = origem.x - p.x;
    const dz = origem.z - p.z;
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw);
    const rz = -Math.sin(this.yaw);
    const frente = dx * fx + dz * fz;
    const lado = dx * rx + dz * rz;
    k.receberDano(dano, frente >= 0);
    this.o.audio?.tocar(SONS.dano, 'efeitos', 0.8);
    this.o.hud.indicarDano(Math.atan2(lado, frente));
  }

  private passouLinha(): boolean {
    const g = this.o.ondas[this.proxima].gatilho;
    return this.o.kaze.posicao.z < g.centro[2] + g.tamanho[2] / 2;
  }

  private iniciarOnda(): void {
    const onda = this.o.ondas[this.proxima];
    const cfgOnda = config.ondas[Math.min(this.proxima, config.ondas.length - 1)];
    const pontos = onda.spawns;
    let n = 0;
    const criar = (fabrica: (pos: THREE.Vector3) => Inimigo) => {
      const p = pontos[n++];
      if (!p) return;
      const inimigo = fabrica(new THREE.Vector3(p[0], p[1], p[2]));
      this.inimigos.push(inimigo);
      this.porColisor.set(inimigo.colisor.handle, inimigo);
    };
    for (let a = 0; a < cfgOnda.atiradores; a++) {
      criar((pos) => new Atirador(this.o.fisica, this.o.cena, pos));
    }
    for (let t = 0; t < cfgOnda.tacos; t++) {
      criar((pos) => new Taco(this.o.fisica, this.o.cena, pos));
    }
    this.ativa = true;
    this.o.aoIniciarOnda(this.proxima + 1, this.total);
  }
}
