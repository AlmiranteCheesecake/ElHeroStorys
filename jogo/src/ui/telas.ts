import { iniciarRapier } from '../core/fisica';
import type { Jogo } from '../core/jogo';
import { botoes, el, Tela, TelaSimples } from './tela';

/**
 * Telas de menu, na ordem do fluxo da nota [[Wireframes - Capítulo 1]].
 * Por enquanto cada uma mostra só o nome e o botão para a próxima.
 */

const AVISO_FAN_GAME =
  'Fan game feito por fãs, apenas para diversão. Sem fins lucrativos e sem vínculo oficial com o El Hero, a Moonite Games ou a EL COMPANY.';

/** Dados que a tela de Quadrinhos recebe. */
export interface DadosQuadrinhos {
  qual: 'abertura' | 'final';
}

/** Dados que a Fase1 e a Derrota recebem: de qual trecho começar. */
export interface DadosFase {
  trecho?: number;
}

/** 0. Carregando: inicia o Rapier e mostra o progresso real. */
class Carregando extends Tela {
  constructor(jogo: Jogo) {
    super('Carregando', jogo);
  }

  protected montar(raiz: HTMLElement): void {
    raiz.append(el('h1', 'titulo-tela', 'Carregando'));
    const barra = el('div', 'barra');
    const cheio = el('div', 'barra-cheio');
    barra.append(cheio);
    const pct = el('p', 'texto-tela', '0%');
    raiz.append(barra, pct, el('p', 'dica', 'Dica: segure ESPAÇO no ar para usar o jetpack.'));

    const progresso = (f: number) => {
      cheio.style.width = `${Math.round(f * 100)}%`;
      pct.textContent = `${Math.round(f * 100)}%`;
    };
    this.jogo.carregador.aoProgredir = progresso;

    // Por enquanto só o Rapier. Os GLB da tela de título entram aqui depois.
    iniciarRapier()
      .then(() => {
        progresso(1);
        // O clique em "Começar" também libera o áudio do navegador.
        raiz.append(botoes(this.jogo, [{ texto: 'Começar', acao: () => this.jogo.maquina.trocar('Titulo') }]));
        raiz.querySelector('button')?.focus();
      })
      .catch((erro) => {
        pct.textContent = `Erro ao iniciar a física: ${String(erro)}`;
      });
  }
}

export function criarTelas(jogo: Jogo) {
  const m = jogo.maquina;

  /** Volta de uma tela que pode ter sido empilhada (Configurações, Créditos). */
  const voltar = () => (m.caminho.includes('>') ? m.desempilhar() : m.trocar('Titulo'));

  return [
    new Carregando(jogo),

    new TelaSimples('Titulo', jogo, 'El Hero: Storys', () => [
      { texto: 'Jogar', acao: () => m.trocar('SelecaoCapitulo') },
      { texto: 'Configurações', acao: () => m.empilhar('Configuracoes') },
      { texto: 'Créditos', acao: () => m.empilhar('Creditos') },
    ], AVISO_FAN_GAME),

    new TelaSimples('SelecaoCapitulo', jogo, 'Seleção de capítulo', () => [
      { texto: 'Capítulo 1: Um novo herói...', acao: () => m.trocar('Quadrinhos', { qual: 'abertura' } satisfies DadosQuadrinhos) },
      { texto: 'Voltar', acao: () => m.trocar('Titulo') },
    ]),

    new TelaSimples('Configuracoes', jogo, 'Configurações', () => [{ texto: 'Voltar', acao: voltar }]),

    new TelaSimples('Creditos', jogo, 'Créditos', () => [{ texto: 'Voltar ao título', acao: voltar }], AVISO_FAN_GAME),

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

    // Empilhada por cima da Fase1.
    new TelaSimples('Pausa', jogo, 'Pausa', () => [
      { texto: 'Continuar', acao: () => m.desempilhar() },
      { texto: 'Configurações', acao: () => m.empilhar('Configuracoes') },
      { texto: 'Sair para o título', acao: () => m.trocar('Titulo') },
    ]),

    new TelaSimples('Derrota', jogo, 'Derrota', (dados) => [
      { texto: 'Voltar ao checkpoint', acao: () => m.trocar('Fase1', dados) },
      { texto: 'Sair para o título', acao: () => m.trocar('Titulo') },
    ]),
  ];
}
