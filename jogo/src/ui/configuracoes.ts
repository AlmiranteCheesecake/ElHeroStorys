import type { Jogo } from '../core/jogo';
import { LIMITES, settings, type Qualidade, type Settings } from '../core/settings';
import { botaoVoltar, el, Tela } from './tela';

type ChaveNumero = { [K in keyof Settings]: Settings[K] extends number ? K : never }[keyof Settings];
type ChaveOpcao = Exclude<keyof Settings, ChaveNumero>;

interface Opcao<T> {
  valor: T;
  texto: string;
}

const SIM_NAO: Opcao<boolean>[] = [
  { valor: false, texto: 'Não' },
  { valor: true, texto: 'Sim' },
];
const LIGADO: Opcao<boolean>[] = [
  { valor: false, texto: 'Desligado' },
  { valor: true, texto: 'Ligado' },
];
const LIGADAS: Opcao<boolean>[] = [
  { valor: false, texto: 'Desligadas' },
  { valor: true, texto: 'Ligadas' },
];
const TELA_CHEIA: Opcao<boolean>[] = [
  { valor: false, texto: 'Desligada' },
  { valor: true, texto: 'Ligada' },
];
const QUALIDADE: Opcao<Qualidade>[] = [
  { valor: 'baixa', texto: 'Baixa' },
  { valor: 'media', texto: 'Média' },
  { valor: 'alta', texto: 'Alta' },
];

/**
 * 3. Configurações. Cada controle grava em `settings` (localStorage) na hora;
 * o resto do jogo reage pelo `settings.aoMudar` (ligado no main.ts).
 * Pode abrir por cima do Título ou da Pausa; Voltar ou Esc desempilha.
 */
export class Configuracoes extends Tela {
  /** Atualizadores dos controles, para refletir mudanças vindas de fora (ex.: F11, Esc da tela cheia). */
  private sincronizar: Array<() => void> = [];
  private cancelar: (() => void) | null = null;

  constructor(jogo: Jogo) {
    super('Configuracoes', jogo);
  }

  protected montar(raiz: HTMLElement): void {
    this.sincronizar = [];
    const topo = el('div', 'topo-tela');
    topo.append(botaoVoltar(this.jogo, () => this.voltar()), el('h1', 'titulo-tela', 'Configurações'));

    const lista = el('div', 'lista-opcoes');
    lista.append(
      this.slider('Volume geral', 'volumeGeral'),
      this.slider('Música', 'volumeMusica'),
      this.slider('Efeitos', 'volumeEfeitos'),
      this.slider('Vozes', 'volumeVozes'),
      this.slider('Sensibilidade da mira', 'sensibilidade'),
      this.seletor('Inverter eixo Y', 'inverterY', SIM_NAO),
      this.slider('Campo de visão', 'fov', '°'),
      this.seletor('Qualidade gráfica', 'qualidade', QUALIDADE),
      this.seletor('Legendas', 'legendas', LIGADAS),
      this.seletor('Tela cheia', 'telaCheia', TELA_CHEIA, alternarTelaCheia),
      this.seletor('Tremor de tela', 'tremorDeTela', LIGADO),
    );

    const controles = el(
      'p',
      'controles',
      'Controles: WASD andar · Shift correr · mouse câmera · ESPAÇO pular (segurar no ar: jetpack) · clique atirar · botão direito mirar · R recarregar · Q escudo · Esc pausa',
    );
    raiz.append(topo, lista, controles);
  }

  entrar(dados?: unknown): void {
    super.entrar(dados);
    this.cancelar = settings.aoMudar(() => this.sincronizar.forEach((f) => f()), false);
  }

  sair(): void {
    this.cancelar?.();
    this.cancelar = null;
    super.sair();
  }

  protected focarPrimeiro(): void {
    this.raiz?.querySelector<HTMLElement>('input, .seletor')?.focus({ preventScroll: true });
  }

  voltar(): void {
    this.jogo.audio.bip('voltar');
    const m = this.jogo.maquina;
    if (m.profundidade > 1) m.desempilhar();
    else m.trocar('Titulo');
  }

  /** Linha "rótulo + controle". `focavel` é o elemento que recebe o id do <label>. */
  private linha(rotulo: string, controle: HTMLElement, focavel: HTMLElement, id: string): HTMLElement {
    const linha = el('div', 'opcao');
    const label = el('label', 'opcao-rotulo', rotulo);
    label.htmlFor = id;
    focavel.id = id;
    linha.append(label, controle);
    return linha;
  }

  /** Slider com o valor ao lado. ←/→ ajustam (nativo do input range). */
  private slider(rotulo: string, chave: ChaveNumero, sufixo = ''): HTMLElement {
    const lim = LIMITES[chave]!;
    const caixa = el('div', 'slider');
    const input = el('input');
    input.type = 'range';
    input.min = String(lim.min);
    input.max = String(lim.max);
    input.step = String(lim.passo);
    input.setAttribute('data-setas-laterais', '');
    const valor = el('span', 'slider-valor');
    caixa.append(input, valor);

    const mostrar = () => {
      const v = settings.obter(chave);
      input.value = String(v);
      valor.textContent = `${v}${sufixo}`;
      input.style.setProperty('--cheio', `${((v - lim.min) / (lim.max - lim.min)) * 100}%`);
    };
    input.addEventListener('input', () => settings.definir(chave, Number(input.value)));
    input.addEventListener('change', () => this.jogo.audio.bip('passar'));
    this.sincronizar.push(mostrar);
    mostrar();

    return this.linha(rotulo, caixa, input, `opcao-${chave}`);
  }

  /**
   * Seletor "◂ Valor ▸": clique ou Enter avança; ←/→ trocam.
   * `aplicar` substitui o padrão (gravar em settings), para a tela cheia.
   */
  private seletor<K extends ChaveOpcao>(
    rotulo: string,
    chave: K,
    opcoes: Opcao<Settings[K]>[],
    aplicar?: (valor: Settings[K]) => void,
  ): HTMLElement {
    const b = el('button', 'seletor');
    b.type = 'button';
    b.setAttribute('data-setas-laterais', '');
    const texto = el('span', 'seletor-texto');
    b.append(el('span', 'seletor-seta', '◂'), texto, el('span', 'seletor-seta', '▸'));

    const indice = () => Math.max(0, opcoes.findIndex((o) => o.valor === settings.obter(chave)));
    const mostrar = () => (texto.textContent = opcoes[indice()].texto);
    const ir = (passo: number) => {
      const novo = opcoes[(indice() + passo + opcoes.length) % opcoes.length].valor;
      this.jogo.audio.destravar();
      if (aplicar) aplicar(novo);
      else settings.definir(chave, novo);
      mostrar();
    };

    b.addEventListener('click', () => ir(1));
    b.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.jogo.audio.bip('clicar');
        ir(e.key === 'ArrowRight' ? 1 : -1);
      }
    });
    this.sincronizar.push(mostrar);
    mostrar();
    return this.linha(rotulo, b, b, `opcao-${chave}`);
  }
}

/**
 * Tela cheia precisa de um gesto do jogador (clique ou tecla), por isso é
 * pedida aqui. O valor em settings é atualizado pelo evento fullscreenchange (main.ts).
 */
function alternarTelaCheia(ligar: boolean): void {
  try {
    if (ligar && !document.fullscreenElement) void document.documentElement.requestFullscreen().catch(() => {});
    if (!ligar && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  } catch {
    // Navegador sem suporte: ignora.
  }
}
