import * as THREE from 'three';
import { type Fisica } from '../../core/fisica';
import { config } from '../../data/config';
import { Inimigo, type Contexto, type Estado } from './inimigo';
import { MODELOS } from '../modelo';

const cfg = config.inimigos.taco;

/**
 * Corpo a corpo com taco: corre até o Kaze pela grade (contorna caixas e carros),
 * levanta o taco com um aviso e bate de perto. Depois de cada golpe, uma pausa curta.
 */
export class Taco extends Inimigo {
  private fase: 'nenhuma' | 'aviso' = 'nenhuma';
  private bastao: THREE.Mesh;

  constructor(fisica: Fisica, cena: THREE.Scene, pes: THREE.Vector3) {
    super(fisica, cena, pes, cfg.vida, cfg.tempoReacao);
    this.bastao = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.85, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.8 }),
    );
    this.bastao.position.set(0.42, 1.0, 0.1);
    this.malha.add(this.bastao);
    this.anexarModelo(MODELOS.capangaTaco);
  }

  protected aoTrocarParaModelo(): void {
    // O modelo já tem o taco na mão: some o bastão provisório.
    this.bastao.visible = false;
  }

  /** Corre até o Kaze; com o taco levantado (aviso), faz o golpe. */
  protected animacao(): string {
    switch (this.estado) {
      case 'atacar':
        return this.fase === 'aviso' ? 'golpe' : 'correr';
      case 'dano':
        return 'dano';
      case 'morrer':
        return 'morrer';
      default:
        return 'parado';
    }
  }

  protected estadoDepoisDoDano(): Estado {
    return 'atacar';
  }

  protected pensar(dt: number, ctx: Contexto): void {
    switch (this.estado) {
      case 'alerta':
      case 'recuperar':
        this.tempo -= dt;
        if (this.tempo <= 0) {
          this.estado = 'atacar';
          this.fase = 'nenhuma';
          this.bastao.rotation.x = 0;
        }
        return;
      case 'atacar':
        this.atacar(dt, ctx);
        return;
      default:
        return;
    }
  }

  private atacar(dt: number, ctx: Contexto): void {
    const k = ctx.kaze.posicao;
    const dist = this.distanciaXZ(this.pos, k);
    if (this.fase === 'aviso') {
      // Taco erguido: brilha e recua o braço; quando o aviso acaba, o golpe cai.
      this.olhar(k);
      this.brilhar(true);
      this.bastao.rotation.x = -1.2;
      this.tempo -= dt;
      if (this.tempo > 0) return;
      this.brilhar(false);
      this.bastao.rotation.x = 0.9;
      if (dist <= cfg.alcanceAtaque + 0.3) ctx.acertarKaze(cfg.dano, this.pos);
      this.fase = 'nenhuma';
      this.estado = 'recuperar';
      this.tempo = cfg.recuperacao;
      return;
    }
    if (dist > cfg.alcanceAtaque * 0.9) {
      this.andarPara(dt, k, cfg.velocidade, ctx.grade);
    } else {
      this.olhar(k);
      this.fase = 'aviso';
      this.tempo = cfg.avisoAtaque;
    }
  }
}
