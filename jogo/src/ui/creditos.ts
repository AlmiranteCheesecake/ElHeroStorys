import type { Jogo } from '../core/jogo';
import creditos from '../data/creditos.json';
import { botaoVoltar, el, Tela } from './tela';

interface ItemCredito {
  nome: string;
  detalhe?: string;
}

/** Velocidade da rolagem automática (pixels por segundo). */
const VELOCIDADE = 28;
/** Depois de rolar na mão (roda ou setas), espera isso antes de voltar a rolar sozinho. */
const PAUSA_MANUAL = 3;
/** Depois do fim da rolagem, espera isso antes de ir para o título (só vindo do final). */
const ESPERA_NO_FIM = 3;

/**
 * 4. Créditos, lidos de src/data/creditos.json, com rolagem automática lenta.
 * Roda do mouse e ↑/↓ rolam na mão; Esc ou Voltar saem.
 */
export class Creditos extends Tela {
  private rolagem: HTMLElement | null = null;
  private posicao = 0;
  private esperaManual = 0;
  /** Vindo do final do capítulo: ao terminar a rolagem, vai sozinho para esta tela. */
  private aoFim: 'Titulo' | null = null;
  private tempoNoFim = 0;
  private aoTeclar = (e: KeyboardEvent) => {
    if (!this.rolagem || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    this.rolarNaMao(e.key === 'ArrowDown' ? 60 : -60);
  };

  constructor(jogo: Jogo) {
    super('Creditos', jogo);
  }

  protected montar(raiz: HTMLElement): void {
    raiz.dataset.setas = 'rolagem';
    const topo = el('div', 'topo-tela');
    topo.append(botaoVoltar(this.jogo, () => this.voltar()), el('h1', 'titulo-tela', 'Créditos'));

    this.rolagem = el('div', 'rolagem-creditos');
    const conteudo = el('div', 'conteudo-creditos');
    // Espaço em cima para os créditos "subirem" desde o pé da tela.
    conteudo.append(el('div', 'espaco-creditos'));
    for (const secao of creditos.secoes) {
      const bloco = el('section', 'secao-creditos');
      bloco.append(el('h2', '', secao.titulo));
      for (const item of secao.itens as ItemCredito[]) {
        const linha = el('p', 'item-credito');
        linha.append(el('strong', '', item.nome));
        if (item.detalhe) linha.append(el('span', '', item.detalhe));
        bloco.append(linha);
      }
      conteudo.append(bloco);
    }
    conteudo.append(el('p', 'aviso-creditos', creditos.aviso), el('div', 'espaco-creditos'));
    this.rolagem.append(conteudo);
    this.rolagem.addEventListener('wheel', () => (this.esperaManual = PAUSA_MANUAL), { passive: true });

    raiz.append(topo, this.rolagem);
  }

  entrar(dados?: unknown): void {
    this.posicao = 0;
    this.esperaManual = 0;
    this.tempoNoFim = 0;
    this.aoFim = (dados as { aoFim?: 'Titulo' } | undefined)?.aoFim ?? null;
    super.entrar(dados);
    window.addEventListener('keydown', this.aoTeclar);
  }

  sair(): void {
    window.removeEventListener('keydown', this.aoTeclar);
    this.rolagem = null;
    super.sair();
  }

  private rolarNaMao(dy: number): void {
    if (!this.rolagem) return;
    this.rolagem.scrollTop += dy;
    this.esperaManual = PAUSA_MANUAL;
  }

  atualizar(dt: number): void {
    const r = this.rolagem;
    if (!r) return;
    if (this.esperaManual > 0) {
      this.esperaManual -= dt;
      this.posicao = r.scrollTop;
      return;
    }
    const fim = r.scrollHeight - r.clientHeight;
    if (this.posicao >= fim - 1) {
      this.tempoNoFim += dt;
      if (this.aoFim && this.tempoNoFim >= ESPERA_NO_FIM) this.jogo.maquina.trocar(this.aoFim);
      return;
    }
    this.posicao = Math.min(fim, this.posicao + VELOCIDADE * dt);
    r.scrollTop = this.posicao;
  }

  voltar(): void {
    this.jogo.audio.bip('voltar');
    const m = this.jogo.maquina;
    if (m.profundidade > 1) m.desempilhar();
    else m.trocar('Titulo');
  }
}
