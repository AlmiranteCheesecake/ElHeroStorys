import * as THREE from 'three';
import { RAPIER, type Fisica } from '../../core/fisica';
import { config } from '../../data/config';
import { Inimigo, type Contexto, type Estado } from './inimigo';
import { MODELOS } from '../modelo';

const GRAU = Math.PI / 180;
const cfg = config.inimigos.atirador;

/**
 * Atirador: escolhe uma cobertura perto (um ponto que o Kaze não enxerga), fica
 * escondido e sai para rajadas curtas, com um brilho de aviso antes. De tempos em
 * tempos troca de cobertura.
 */
export class Atirador extends Inimigo {
  /** Cobertura escolhida agora (null se não tem). */
  get coberturaAtual(): THREE.Vector3 | null {
    return this.cobertura;
  }

  private fase: 'nenhuma' | 'aviso' | 'rajada' = 'nenhuma';
  private tiros = 0;
  private tempoTiro = 0;
  private cobertura: THREE.Vector3 | null = null;
  private tempoTroca = 0;

  constructor(fisica: Fisica, cena: THREE.Scene, pes: THREE.Vector3) {
    super(fisica, cena, pes, cfg.vida, cfg.tempoReacao);
    this.anexarModelo(MODELOS.capangaAtirador);
  }

  /** Indo para a cobertura, corre; na cobertura, agachado; atirando, em pé com o rifle. */
  protected animacao(): string {
    switch (this.estado) {
      case 'cobertura':
        return 'correr';
      case 'atacar':
        return 'atirar';
      case 'recuperar':
        return 'cobertura';
      case 'dano':
        return 'dano';
      case 'morrer':
        return 'morrer';
      default:
        return 'parado';
    }
  }

  protected estadoDepoisDoDano(): Estado {
    this.cobertura = null;
    return 'cobertura';
  }

  protected pensar(dt: number, ctx: Contexto): void {
    switch (this.estado) {
      case 'alerta':
        this.tempo -= dt;
        if (this.tempo <= 0) this.estado = 'cobertura';
        return;
      case 'cobertura':
        this.emCobertura(dt, ctx);
        return;
      case 'atacar':
        this.atacar(dt, ctx);
        return;
      default:
        return;
    }
  }

  private emCobertura(dt: number, ctx: Contexto): void {
    this.tempoTroca -= dt;
    if (!this.cobertura || this.tempoTroca <= 0) {
      this.cobertura = this.escolherCobertura(ctx);
      this.tempoTroca = cfg.tempoTrocaCobertura;
      this.tempo = cfg.tempoCobertura;
    }

    const p = this.pos;
    if (this.cobertura && this.distanciaXZ(p, this.cobertura) > 0.35) {
      this.andarPara(dt, this.cobertura, cfg.velocidade, ctx.grade);
      return;
    }

    // Já está na cobertura: espera e sai para atirar.
    this.brilhar(false);
    this.olhar(ctx.kaze.posicao);
    this.tempo -= dt;
    if (this.tempo <= 0 && this.distanciaXZ(p, ctx.kaze.posicao) <= cfg.alcanceVisao) {
      this.fase = 'aviso';
      this.tempo = cfg.avisoRajada;
      this.estado = 'atacar';
    }
  }

  /** Cobertura mais perto que o Kaze não enxerga, dentro da distância máxima e livre de outros. */
  private escolherCobertura(ctx: Contexto): THREE.Vector3 | null {
    const p = this.pos;
    const olhoKaze = ctx.kaze.posicao.clone().add(new THREE.Vector3(0, 1.5, 0));
    let melhor: THREE.Vector3 | null = null;
    let melhorDist = Infinity;
    for (const c of ctx.coberturas) {
      const d = this.distanciaXZ(p, c);
      if (d > cfg.distanciaCobertura || d >= melhorDist) continue;
      if (ctx.ocupadas.some((o) => this.distanciaXZ(o, c) < 1.0)) continue;
      if (this.visivelDe(ctx, olhoKaze, c)) continue;
      melhor = c;
      melhorDist = d;
    }
    return melhor ? melhor.clone() : null;
  }

  /** Se há algo entre `olho` e o ponto `c` (a cobertura está escondida). */
  private visivelDe(ctx: Contexto, olho: THREE.Vector3, c: THREE.Vector3): boolean {
    const alvo = new THREE.Vector3(c.x, 1.0, c.z);
    const d = alvo.clone().sub(olho);
    const len = d.length();
    d.divideScalar(len);
    const hit = ctx.fisica.mundo.castRay(new RAPIER.Ray(olho, d), len, true);
    return hit === null;
  }

  private atacar(dt: number, ctx: Contexto): void {
    this.olhar(ctx.kaze.posicao);
    if (this.fase === 'aviso') {
      this.brilhar(true);
      this.tempo -= dt;
      if (this.tempo <= 0) {
        this.fase = 'rajada';
        this.tiros = 0;
        this.tempoTiro = 0;
      }
      return;
    }
    this.brilhar(false);
    this.tempoTiro -= dt;
    if (this.tempoTiro > 0) return;
    this.disparar(ctx);
    this.tiros++;
    this.tempoTiro = cfg.intervaloTiro;
    if (this.tiros >= cfg.tirosPorRajada) {
      this.fase = 'nenhuma';
      this.estado = 'cobertura';
      this.tempo = cfg.tempoCobertura;
    }
  }

  private disparar(ctx: Contexto): void {
    const origem = this.pos.add(new THREE.Vector3(0, 1.4, 0));
    const alvo = ctx.kaze.posicao.clone().add(new THREE.Vector3(0, 1.0, 0));
    const dir = alvo.sub(origem).normalize();
    // Dispersão: um desvio aleatório pequeno em cada eixo, proporcional à precisão.
    const k = Math.tan(cfg.precisao * GRAU);
    dir.add(new THREE.Vector3((Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k, (Math.random() * 2 - 1) * k));
    dir.normalize();
    ctx.projeteis.disparar(origem, dir, cfg.dano, this.colisor);
  }
}
