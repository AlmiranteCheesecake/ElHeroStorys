import type { Estado, NomeEstado } from '../core/estados';
import type { Jogo } from '../core/jogo';

export interface Botao {
  texto: string;
  acao: () => void;
  classe?: string;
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

/** Um botão. O clique também destrava o áudio (o navegador exige um gesto). */
export function botao(jogo: Jogo, b: Botao): HTMLButtonElement {
  const elemento = el('button', `botao ${b.classe ?? ''}`.trim(), b.texto);
  elemento.type = 'button';
  elemento.addEventListener('click', () => {
    jogo.audio.destravar();
    b.acao();
  });
  return elemento;
}

/** Lista vertical de botões. */
export function botoes(jogo: Jogo, lista: Botao[]): HTMLElement {
  const caixa = el('div', 'botoes');
  for (const b of lista) caixa.append(botao(jogo, b));
  return caixa;
}

/** Botão "← Voltar" do canto superior esquerdo. */
export function botaoVoltar(jogo: Jogo, acao: () => void): HTMLButtonElement {
  return botao(jogo, { texto: '← Voltar', acao, classe: 'botao-voltar' });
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
    this.raiz.dataset.estado = this.nome;
    this.montar(this.raiz, dados);
    this.jogo.ui.append(this.raiz);
    this.focarPrimeiro();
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
    this.focarPrimeiro();
  }

  /** Foca o controle principal (marcado com data-principal) ou o primeiro botão. */
  protected focarPrimeiro(): void {
    const alvo =
      this.raiz?.querySelector<HTMLElement>('[data-principal]') ??
      this.raiz?.querySelector<HTMLElement>('button:not(:disabled):not(.botao-voltar)') ??
      this.raiz?.querySelector<HTMLElement>('button');
    alvo?.focus({ preventScroll: true });
  }
}

/** Tela simples: título, texto opcional e botões. `voltar` responde ao Esc. */
export class TelaSimples extends Tela {
  constructor(
    nome: NomeEstado,
    jogo: Jogo,
    private titulo: string,
    private botoesDe: (dados?: unknown) => Botao[],
    private texto?: string | ((dados?: unknown) => string),
    private aoVoltar?: () => void,
  ) {
    super(nome, jogo);
  }

  protected montar(raiz: HTMLElement, dados?: unknown): void {
    raiz.append(el('h1', 'titulo-tela', this.titulo));
    const texto = typeof this.texto === 'function' ? this.texto(dados) : this.texto;
    if (texto) raiz.append(el('p', 'texto-tela', texto));
    raiz.append(botoes(this.jogo, this.botoesDe(dados)));
  }

  voltar(): void {
    if (!this.aoVoltar) return;
    this.jogo.audio.bip('voltar');
    this.aoVoltar();
  }
}
