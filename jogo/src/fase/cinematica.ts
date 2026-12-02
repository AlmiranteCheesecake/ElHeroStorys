import * as THREE from 'three';
import { el } from '../ui/tela';
import type { Vec3 } from './layout';

/**
 * Cenas de câmera: trilhos de câmera (posição e alvo), trilho do Kaze (posição e giro),
 * falas com legenda e faixas pretas (letterbox). Usadas pela escolha no beco e pela
 * entrada e a virada do chefe. Uma cena pode ficar "segurada" no fim, até alguém
 * chamar `concluir()` (a escolha do beco).
 */

export interface QuadroCamera {
  t: number;
  pos: Vec3;
  alvo: Vec3;
  fov?: number;
}

export interface QuadroKaze {
  t: number;
  pos: Vec3;
  yaw: number;
}

export interface Fala {
  /** Segundo da cena em que a fala aparece. */
  t: number;
  quem: string;
  texto: string;
  /** Quanto tempo a legenda fica (s). */
  duracao?: number;
}

export interface Roteiro {
  /** Duração da cena (s). */
  duracao: number;
  camera: QuadroCamera[];
  kaze?: QuadroKaze[];
  falas?: Fala[];
  letterbox?: boolean;
  /** Tempo da cena andando mais devagar (fração, 0 a 1). */
  escala?: number;
  /** No fim, a cena fica parada até `concluir()` em vez de terminar sozinha. */
  segurar?: boolean;
}

/** Legenda de fala: caixa na parte de baixo da tela, com tempo de vida. */
export class Legenda {
  private caixa = el('div', 'legenda escondida');
  private tempo = 0;

  constructor(pai: HTMLElement) {
    pai.append(this.caixa);
  }

  mostrar(quem: string, texto: string, duracao = 3): void {
    this.caixa.innerHTML = '';
    this.caixa.append(el('b', 'legenda-quem', quem), el('span', 'legenda-texto', texto));
    this.caixa.classList.remove('escondida');
    this.tempo = duracao;
  }

  esconder(): void {
    this.caixa.classList.add('escondida');
    this.tempo = 0;
  }

  atualizar(dt: number): void {
    if (this.tempo <= 0) return;
    this.tempo -= dt;
    if (this.tempo <= 0) this.esconder();
  }
}

export interface OpcoesCinematica {
  aoKaze?: (pos: THREE.Vector3, yaw: number) => void;
  aoFim?: () => void;
}

/** Toca uma cena por vez. A Fase chama `atualizar` a cada quadro e `aplicar` na câmera. */
export class Cinematica {
  /** Uma cena está rodando (controle do jogador pausado). */
  ativo = false;
  /** Última posição e alvo da câmera (para a cena seguinte começar de onde esta parou). */
  readonly posCamera = new THREE.Vector3();
  readonly alvoCamera = new THREE.Vector3();
  private fovAtual = 70;
  private roteiro: Roteiro | null = null;
  private tempo = 0;
  private faladas = new Set<number>();
  private opcoes: OpcoesCinematica = {};
  private letras: HTMLElement[] = [];
  /** A cena chegou ao fim e está segurada, esperando `concluir()`. */
  segurada = false;

  constructor(
    private legenda: Legenda,
    private pai: HTMLElement,
    fovPadrao: number,
  ) {
    this.fovAtual = fovPadrao;
  }

  tocar(roteiro: Roteiro, opcoes: OpcoesCinematica = {}): void {
    this.roteiro = roteiro;
    this.opcoes = opcoes;
    this.tempo = 0;
    this.faladas.clear();
    this.segurada = false;
    this.ativo = true;
    if (roteiro.letterbox) {
      for (const lugar of ['topo', 'base']) {
        const faixa = el('div', `letterbox letterbox-${lugar}`);
        this.pai.append(faixa);
        this.letras.push(faixa);
      }
    }
    this.amostrar(0);
  }

  /** Pula a cena inteira: vai direto ao fim. */
  pular(): void {
    if (!this.ativo || !this.roteiro || this.segurada) return;
    this.tempo = this.roteiro.duracao;
    for (const f of this.roteiro.falas ?? []) this.faladas.add(f.t);
    this.legenda.esconder();
    this.amostrar(this.tempo);
    this.fim();
  }

  /** Termina uma cena que ficou segurada (ex.: depois da escolha). */
  concluir(): void {
    if (this.ativo && this.segurada) this.fim();
  }

  /** Avança a cena. `dt` é o tempo real do quadro. */
  atualizar(dt: number): void {
    if (!this.ativo || !this.roteiro) return;
    if (this.segurada) return;
    this.tempo += dt * (this.roteiro.escala ?? 1);
    this.amostrar(this.tempo);
    for (const f of this.roteiro.falas ?? []) {
      if (!this.faladas.has(f.t) && this.tempo >= f.t) {
        this.faladas.add(f.t);
        this.legenda.mostrar(f.quem, f.texto, f.duracao ?? 3);
      }
    }
    if (this.tempo >= this.roteiro.duracao) {
      if (this.roteiro.segurar) {
        this.segurada = true;
      } else {
        this.fim();
      }
    }
  }

  /** Põe a câmera na pose da cena. Rode depois do controle normal da câmera. */
  aplicar(camera: THREE.PerspectiveCamera): void {
    if (!this.ativo) return;
    camera.position.copy(this.posCamera);
    camera.lookAt(this.alvoCamera);
    if (Math.abs(camera.fov - this.fovAtual) > 0.01) {
      camera.fov = this.fovAtual;
      camera.updateProjectionMatrix();
    }
  }

  private fim(): void {
    this.ativo = false;
    this.segurada = false;
    this.roteiro = null;
    for (const faixa of this.letras) faixa.remove();
    this.letras = [];
    this.opcoes.aoFim?.();
  }

  /** Pose da câmera e do Kaze no instante `t` da cena. */
  private amostrar(t: number): void {
    const r = this.roteiro;
    if (!r) return;
    const cam = interpolarCamera(r.camera, t);
    this.posCamera.set(cam.pos[0], cam.pos[1], cam.pos[2]);
    this.alvoCamera.set(cam.alvo[0], cam.alvo[1], cam.alvo[2]);
    this.fovAtual = cam.fov;
    if (r.kaze && this.opcoes.aoKaze) {
      const k = interpolarKaze(r.kaze, t);
      this.opcoes.aoKaze(new THREE.Vector3(k.pos[0], k.pos[1], k.pos[2]), k.yaw);
    }
  }
}

/** Suavização entre quadros: começo e fim lentos. */
function suave(s: number): number {
  const x = Math.min(1, Math.max(0, s));
  return x * x * (3 - 2 * x);
}

function interpolarCamera(quadros: QuadroCamera[], t: number): { pos: Vec3; alvo: Vec3; fov: number } {
  const primeiro = quadros[0];
  const ultimo = quadros[quadros.length - 1];
  if (t <= primeiro.t) return { pos: primeiro.pos, alvo: primeiro.alvo, fov: primeiro.fov ?? 70 };
  if (t >= ultimo.t) return { pos: ultimo.pos, alvo: ultimo.alvo, fov: ultimo.fov ?? 70 };
  for (let i = 0; i < quadros.length - 1; i++) {
    const a = quadros[i];
    const b = quadros[i + 1];
    if (t >= a.t && t <= b.t) {
      const s = suave((t - a.t) / (b.t - a.t));
      return {
        pos: mistura(a.pos, b.pos, s),
        alvo: mistura(a.alvo, b.alvo, s),
        fov: (a.fov ?? 70) + ((b.fov ?? 70) - (a.fov ?? 70)) * s,
      };
    }
  }
  return { pos: ultimo.pos, alvo: ultimo.alvo, fov: ultimo.fov ?? 70 };
}

function interpolarKaze(quadros: QuadroKaze[], t: number): { pos: Vec3; yaw: number } {
  const primeiro = quadros[0];
  const ultimo = quadros[quadros.length - 1];
  if (t <= primeiro.t) return { pos: primeiro.pos, yaw: primeiro.yaw };
  if (t >= ultimo.t) return { pos: ultimo.pos, yaw: ultimo.yaw };
  for (let i = 0; i < quadros.length - 1; i++) {
    const a = quadros[i];
    const b = quadros[i + 1];
    if (t >= a.t && t <= b.t) {
      const s = (t - a.t) / (b.t - a.t);
      return { pos: mistura(a.pos, b.pos, s), yaw: a.yaw + (b.yaw - a.yaw) * s };
    }
  }
  return { pos: ultimo.pos, yaw: ultimo.yaw };
}

function mistura(a: Vec3, b: Vec3, s: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s];
}
