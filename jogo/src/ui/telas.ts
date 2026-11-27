import { iniciarRapier } from '../core/fisica';
import type { Jogo } from '../core/jogo';
import { Precarga } from '../core/precarga';
import { ASSETS_FASE1, ASSETS_TITULO, MUSICA_MENU } from '../data/assets';
import { CenaTitulo } from './cenaTitulo';
import { Configuracoes } from './configuracoes';
import { Creditos } from './creditos';
import { botao, botaoVoltar, botoes, el, Tela, TelaSimples } from './tela';

/**
 * Telas de menu, na ordem do fluxo da nota [[Wireframes - Capítulo 1]].
 * Carregando, Título, Seleção de capítulo, Configurações e Créditos já têm
 * layout; Quadrinhos, Pausa e Derrota ainda mostram só o nome e os botões.
 */

export const AVISO_FAN_GAME =
  'Fan game sem fins lucrativos, feito por fã, sem vínculo oficial com o El Gato, a EL COMPANY ou a Moonite Games.';

/** Dados que a tela de Quadrinhos recebe. */
export interface DadosQuadrinhos {
  qual: 'abertura' | 'final';
}

/** Dados que a Fase1 e a Derrota recebem: de qual trecho começar. */
export interface DadosFase {
  trecho?: number;
}

const DICAS = [
  'Segure ESPAÇO no ar para usar o jetpack.',
  'Aperte Q para o escudo de balas: ele bloqueia tiros de frente.',
  'Botão direito mira e deixa o tiro mais preciso.',
  'Shift corre. Mirando, você anda mais devagar.',
];

/**
 * 0. Carregando: inicia o Rapier e baixa só o que o título usa, com progresso real.
 * Depois dispara a pré-carga da Fase 1 em segundo plano e vai para o título.
 */
class Carregando extends Tela {
  constructor(jogo: Jogo) {
    super('Carregando', jogo);
  }

  protected montar(raiz: HTMLElement): void {
    const barra = el('div', 'barra');
    const cheio = el('div', 'barra-cheio');
    barra.append(cheio);
    const pct = el('span', 'barra-pct', '0%');
    const linha = el('div', 'linha-barra');
    linha.append(barra, pct);
    raiz.append(
      el('div', 'logo-pequeno', 'EL HERO: STORYS'),
      linha,
      el('p', 'dica', `Dica: ${DICAS[Math.floor(Math.random() * DICAS.length)]}`),
    );

    // Rapier conta como um item, igual a cada arquivo.
    const n = ASSETS_TITULO.length + 1;
    let rapierPronto = 0;
    let fracaoArquivos = 0;
    const mostrar = () => {
      const f = (rapierPronto + fracaoArquivos * ASSETS_TITULO.length) / n;
      cheio.style.width = `${Math.round(f * 100)}%`;
      pct.textContent = `${Math.round(f * 100)}%`;
    };

    const rapier = iniciarRapier().then(() => {
      rapierPronto = 1;
      mostrar();
    });
    const titulo = new Precarga(this.jogo, ASSETS_TITULO, (f) => {
      fracaoArquivos = f;
      mostrar();
    });

    Promise.all([rapier, titulo.pronto])
      .then(() => {
        // A fase carrega enquanto o jogador está no menu.
        this.jogo.precargaFase = new Precarga(this.jogo, ASSETS_FASE1);
        this.jogo.precargaFase.pronto.catch((e) => console.error('[precarga] Falha na Fase 1:', e));
        setTimeout(() => this.jogo.maquina.trocar('Titulo'), 250);
      })
      .catch((erro) => {
        pct.textContent = 'Erro';
        raiz.append(el('p', 'texto-tela erro', `Não deu para carregar: ${String(erro)}`));
      });
  }
}

/** 1. Título: fundo 3D girando, título, botões e aviso de fan game fixo no rodapé. */
class Titulo extends Tela {
  private fundo: CenaTitulo | null = null;

  constructor(jogo: Jogo) {
    super('Titulo', jogo);
  }

  protected montar(raiz: HTMLElement): void {
    const m = this.jogo.maquina;
    const bloco = el('div', 'bloco-titulo');
    bloco.append(
      el('h1', 'titulo-jogo', 'EL HERO: STORYS'),
      el('p', 'subtitulo', 'Capítulo 1 · Um novo herói...'),
      botoes(this.jogo, [
        { texto: 'Jogar', acao: () => m.trocar('SelecaoCapitulo') },
        { texto: 'Configurações', acao: () => m.empilhar('Configuracoes') },
        { texto: 'Créditos', acao: () => m.empilhar('Creditos') },
      ]),
    );
    raiz.append(bloco, el('p', 'aviso-fan-game', AVISO_FAN_GAME));
  }

  entrar(dados?: unknown): void {
    this.fundo ??= new CenaTitulo();
    this.jogo.motor.trocarCena(this.fundo.cena);
    if (this.jogo.audio.tem(MUSICA_MENU)) this.jogo.audio.tocarMusica(MUSICA_MENU);
    super.entrar(dados);
  }

  sair(): void {
    super.sair();
    this.jogo.motor.trocarCena(null);
  }

  atualizar(dt: number): void {
    this.fundo?.atualizar(dt, this.jogo.motor.camera);
  }

  atualizarFundo(dt: number): void {
    this.atualizar(dt);
  }
}

const CADEADO = `<svg viewBox="0 0 24 24" width="48" height="48" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 1 1 6 0v3H9Zm3 4a2 2 0 0 1 1 3.7V19h-2v-1.3A2 2 0 0 1 12 14Z"/></svg>`;

/** 2. Seleção de capítulo: Capítulo 1 liberado e dois "Em breve" com cadeado. */
class SelecaoCapitulo extends Tela {
  private status: HTMLElement | null = null;
  private comecar: HTMLButtonElement | null = null;
  private iniciando = false;

  constructor(jogo: Jogo) {
    super('SelecaoCapitulo', jogo);
  }

  protected montar(raiz: HTMLElement): void {
    this.iniciando = false;
    const cards = el('div', 'cards');

    const card1 = botao(this.jogo, { texto: '', acao: () => this.iniciar(), classe: 'card card-liberado' });
    card1.dataset.principal = '';
    card1.append(el('div', 'card-arte', 'KAZE'), el('strong', 'card-titulo', 'Capítulo 1'), el('span', 'card-sub', 'Um novo herói...'));
    this.status = el('span', 'card-status');
    card1.append(this.status);
    cards.append(card1);

    for (const n of [2, 3]) {
      const bloqueado = el('button', 'card card-bloqueado');
      bloqueado.type = 'button';
      bloqueado.disabled = true;
      bloqueado.setAttribute('aria-label', `Capítulo ${n}, em breve`);
      const arte = el('div', 'card-arte card-cadeado');
      arte.innerHTML = CADEADO;
      bloqueado.append(arte, el('strong', 'card-titulo', `Capítulo ${n}`), el('span', 'card-sub', 'Em breve'));
      cards.append(bloqueado);
    }

    this.comecar = botao(this.jogo, { texto: 'Começar', acao: () => this.iniciar(), classe: 'botao-comecar' });
    raiz.append(botaoVoltar(this.jogo, () => this.voltar()), el('h1', 'titulo-tela', 'Escolha o capítulo'), cards, this.comecar);
  }

  /** Espera a pré-carga da fase terminar, se ainda não terminou. */
  private iniciar(): void {
    if (this.iniciando) return;
    this.iniciando = true;
    const pronto = this.jogo.precargaFase?.pronto ?? Promise.resolve();
    if (this.comecar) this.comecar.disabled = true;
    pronto.finally(() => {
      if (this.jogo.maquina.atual === this) this.jogo.maquina.trocar('Quadrinhos', { qual: 'abertura' } satisfies DadosQuadrinhos);
    });
  }

  atualizar(): void {
    const p = this.jogo.precargaFase;
    if (!this.status) return;
    this.status.textContent = !p || p.concluida ? 'Pronto para jogar' : `Carregando fase... ${Math.round(p.progresso * 100)}%`;
  }

  voltar(): void {
    this.jogo.audio.bip('voltar');
    this.jogo.maquina.trocar('Titulo');
  }
}

export function criarTelas(jogo: Jogo) {
  const m = jogo.maquina;

  return [
    new Carregando(jogo),
    new Titulo(jogo),
    new SelecaoCapitulo(jogo),
    new Configuracoes(jogo),
    new Creditos(jogo),

    // Reutilizável: abertura (antes da fase) e final (depois do chefe).
    new TelaSimples(
      'Quadrinhos',
      jogo,
      'Quadrinhos',
      (dados) =>
        (dados as DadosQuadrinhos | undefined)?.qual === 'final'
          ? [{ texto: 'Créditos', acao: () => m.trocar('Creditos') }]
          : [{ texto: 'Começar a fase', acao: () => m.trocar('Fase1', { trecho: 0 } satisfies DadosFase) }],
      (dados) =>
        (dados as DadosQuadrinhos | undefined)?.qual === 'final'
          ? 'Quadrinhos finais. Continua no Capítulo 2...'
          : 'Quadrinhos de abertura.',
    ),

    // Empilhada por cima da Fase1. Esc também continua.
    new TelaSimples(
      'Pausa',
      jogo,
      'Pausa',
      () => [
        { texto: 'Continuar', acao: () => m.desempilhar() },
        { texto: 'Configurações', acao: () => m.empilhar('Configuracoes') },
        { texto: 'Sair para o título', acao: () => m.trocar('Titulo') },
      ],
      undefined,
      () => m.desempilhar(),
    ),

    new TelaSimples('Derrota', jogo, 'Derrota', (dados) => [
      { texto: 'Voltar ao checkpoint', acao: () => m.trocar('Fase1', dados) },
      { texto: 'Sair para o título', acao: () => m.trocar('Titulo') },
    ]),
  ];
}
