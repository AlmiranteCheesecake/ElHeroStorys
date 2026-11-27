import type { Estado, NomeEstado } from '../core/estados';
import type { Jogo } from '../core/jogo';

export interface Botao {
  texto: string;
  acao: () => void;
}

/** Cria um elemento HTML com classe e texto, atalho para montar telas. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  classe = '',
  texto = '',
): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto) e.textContent = texto;
  return e;
}

/** Monta uma lista de botões. O primeiro clique também destrava o áudio. */
export function botoes(jogo: Jogo, lista: Botao[]): HTMLElement {
  const caixa = el('div', 'botoes');
  for (const b of lista) {
    const botao = el('button', 'botao', b.texto);
    botao.addEventListener('click', () => {
      jogo.audio.destravar();
      b.acao();
    });
    caixa.append(botao);
  }
  return caixa;
}

/**
 * Tela de menu genérica: um painel HTML por cima do canvas.
 * Subclasses preenchem `montar()`; a raiz é criada em `entrar` e removida em `sair`.
 */
export abstract class Tela implements Estado {
  protected raiz: HTMLElement | null = null;

  constructor(
    readonly nome: NomeEstado,
    protected jogo: Jogo,
  ) {}

  protected abstract montar(raiz: HTMLElement, dados?: unknown): void;

  entrar(dados?: unknown): void {
    this.raiz = el('section', `tela tela-${this.nome.toLowerCase()}`);
    this.montar(this.raiz, dados);
    this.jogo.ui.append(this.raiz);
    this.raiz.querySelector('button')?.focus();
  }

  sair(): void {
    this.raiz?.remove();
    this.raiz = null;
  }

  pausar(): void {
    this.raiz?.classList.add('escondida');
  }

  retomar(): void {
    this.raiz?.classList.remove('escondida');
  }
}

/** Tela simples: título, texto opcional e botões. */
export class TelaSimples extends Tela {
  constructor(
    nome: NomeEstado,
    jogo: Jogo,
    private titulo: string,
    private botoesDe: (dados?: unknown) => Botao[],
    private texto?: string | ((dados?: unknown) => string),
  ) {
    super(nome, jogo);
  }

  protected montar(raiz: HTMLElement, dados?: unknown): void {
    raiz.append(el('h1', 'titulo-tela', this.titulo));
    const texto = typeof this.texto === 'function' ? this.texto(dados) : this.texto;
    if (texto) raiz.append(el('p', 'texto-tela', texto));
    raiz.append(botoes(this.jogo, this.botoesDe(dados)));
  }
}
