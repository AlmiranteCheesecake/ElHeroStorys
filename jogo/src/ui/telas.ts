import { iniciarRapier } from '../core/fisica';
import type { Jogo } from '../core/jogo';
import { lerCheckpoint } from '../core/progresso';
import { config } from '../data/config';
import { Precarga } from '../core/precarga';
import { ASSETS_FASE1, ASSETS_TITULO, MUSICA_MENU } from '../data/assets';
import { CenaTitulo } from './cenaTitulo';
import { Configuracoes } from './configuracoes';
import { Creditos } from './creditos';
import { TelaQuadrinhos, type DadosQuadrinhos } from './quadrinhos';
import type { Camera3d } from '../data/quadrinhos';
import { botoes, el, Tela, TelaSimples } from './tela';

/**
 * Telas de menu, na ordem do fluxo da nota [[Wireframes - Capítulo 1]].
 * Fluxo: Carregando → Título → Seleção → Quadrinhos (abertura) → Fase1 →
 * Quadrinhos (final) → Créditos → Título. Pausa e Derrota abrem por cima da fase.
 */

export const AVISO_FAN_GAME =
  'Fan game sem fins lucrativos, feito por fã, sem vínculo oficial com o El Gato, a EL COMPANY ou a Moonite Games.';

export type { DadosQuadrinhos };

/** Dados que a Fase1 e a Derrota recebem. */
export interface DadosFase {
  /** De qual trecho começar (checkpoint). */
  trecho?: number;
  /** Onda do tiroteio em que o Kaze volta (a próxima que falta), para o respawn no checkpoint certo. */
  onda?: number;
  /** Vindo da abertura: a câmera começa neste enquadramento e desliza até o ombro. */
  intro?: Camera3d;
  /** Alvos do telhado já derrubados (volta sem refazer o tutorial). */
  tutorialFeito?: boolean;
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
  private iniciando = false;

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
        { texto: 'Jogar', acao: () => this.jogar() },
        { texto: 'Configurações', acao: () => m.empilhar('Configuracoes') },
        { texto: 'Créditos', acao: () => m.empilhar('Creditos') },
      ]),
    );
    raiz.append(bloco, el('p', 'aviso-fan-game', AVISO_FAN_GAME));
  }

  /**
   * Um capítulo só: com checkpoint salvo, o jogo volta de onde parou; sem ele, começa
   * pela abertura. Espera a pré-carga da fase terminar, se ainda não terminou.
   */
  private jogar(): void {
    if (this.iniciando) return;
    this.iniciando = true;
    const salvo = lerCheckpoint();
    const pronto = this.jogo.precargaFase?.pronto ?? Promise.resolve();
    pronto.finally(() => {
      if (this.jogo.maquina.atual !== this) return;
      if (salvo) {
        this.jogo.maquina.trocar('Fase1', { trecho: salvo.trecho, onda: salvo.onda, tutorialFeito: salvo.tutorialFeito } satisfies DadosFase);
      } else {
        this.jogo.maquina.trocar('Quadrinhos', { qual: 'abertura' } satisfies DadosQuadrinhos);
      }
    });
  }

  entrar(dados?: unknown): void {
    this.iniciando = false;
    this.fundo ??= new CenaTitulo();
    this.jogo.motor.trocarCena(this.fundo.cena);
    this.jogo.motor.camera.fov = config.camera.fov;
    this.jogo.motor.camera.updateProjectionMatrix();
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

export function criarTelas(jogo: Jogo) {
  return [
    new Carregando(jogo),
    new Titulo(jogo),
    new Configuracoes(jogo),
    new Creditos(jogo),

    // Reutilizável: abertura (antes da fase) e final (depois do chefe).
    new TelaQuadrinhos(jogo),

    new Pausa(jogo),
    new Derrota(jogo),
  ];
}

/**
 * 12. Pausa, empilhada por cima da Fase1 (que fica parada de verdade: física,
 * combate, tempo, animações e o áudio do jogo). Esc também continua.
 * Continuar pede o pointer lock de novo no próprio clique; se o navegador
 * recusar (ele exige um intervalo depois do Esc), a fase mostra "Clique para continuar".
 */
class Pausa extends TelaSimples {
  constructor(jogo: Jogo) {
    const m = jogo.maquina;
    const continuar = () => {
      m.desempilhar();
      jogo.entrada.travarMouse();
    };
    super(
      'Pausa',
      jogo,
      'Pausa',
      () => [
        { texto: 'Continuar', acao: continuar },
        { texto: 'Configurações', acao: () => m.empilhar('Configuracoes') },
        { texto: 'Sair para o título', acao: () => m.trocar('Titulo') },
      ],
      undefined,
      continuar,
    );
  }

  entrar(dados?: unknown): void {
    this.jogo.audio.pausarJogo();
    super.entrar(dados);
  }

  sair(): void {
    super.sair();
    this.jogo.audio.retomarJogo();
  }
}

/**
 * 13. Derrota, empilhada por cima da fase congelada e em cinza.
 * Voltar ao checkpoint remonta a fase no trecho (e na onda) certos, com os
 * inimigos reiniciados, sem quadrinhos nem a câmera de entrada.
 */
class Derrota extends Tela {
  private dados: DadosFase = {};

  constructor(jogo: Jogo) {
    super('Derrota', jogo);
  }

  protected montar(raiz: HTMLElement, dados?: unknown): void {
    this.dados = (dados as DadosFase | undefined) ?? {};
    const m = this.jogo.maquina;
    raiz.append(
      el('h1', 'titulo-derrota', 'Ainda não acabou.'),
      botoes(this.jogo, [
        { texto: 'Voltar ao checkpoint', acao: () => this.voltarAoCheckpoint() },
        { texto: 'Sair para o título', acao: () => m.trocar('Titulo') },
      ]),
    );
  }

  entrar(dados?: unknown): void {
    this.jogo.audio.pausarJogo();
    document.body.classList.add('em-derrota');
    super.entrar(dados);
  }

  sair(): void {
    document.body.classList.remove('em-derrota');
    this.jogo.audio.retomarJogo();
    super.sair();
  }

  private voltarAoCheckpoint(): void {
    const { trecho, onda, tutorialFeito } = this.dados;
    this.jogo.maquina.trocar('Fase1', { trecho, onda, tutorialFeito } satisfies DadosFase);
    this.jogo.entrada.travarMouse();
  }
}
