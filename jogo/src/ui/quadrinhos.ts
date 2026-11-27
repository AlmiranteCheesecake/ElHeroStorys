import type { Jogo } from '../core/jogo';
import { settings } from '../core/settings';
import { MUSICA_HISTORIA } from '../data/assets';
import { config } from '../data/config';
import { QUADRINHOS, type NomeQuadrinho, type Quadrinho, type Quadro } from '../data/quadrinhos';
import { botao, el, Tela } from './tela';

/** Dados que a tela de Quadrinhos recebe. */
export interface DadosQuadrinhos {
  qual: NomeQuadrinho;
}

/**
 * Etapas da tela:
 * - quadro: um quadro entrando, balão digitando, voz tocando.
 * - preDestaque: quadro de destaque aparece sem balão, por um instante.
 * - destaque: a página apaga e a fala aparece grande e sozinha (final).
 * - gancho: "CONTINUA NO CAPÍTULO 2".
 */
type Etapa = 'quadro' | 'preDestaque' | 'destaque' | 'gancho' | 'fim';

/** Tempo do quadro de destaque na tela antes de a página apagar (s). */
const PRE_DESTAQUE = 1.5;

/**
 * Tela de Quadrinhos reutilizável, guiada pelos JSON em src/data/quadrinhos.
 * Clique ou Espaço avança (se o texto ainda está digitando, completa primeiro).
 * "Pular" ou segurar Esc pula tudo. O avanço automático espera o texto, a voz
 * (se houver) e a duração mínima do quadro.
 */
export class TelaQuadrinhos extends Tela {
  private q: Quadrinho = QUADRINHOS.abertura;
  private qual: NomeQuadrinho = 'abertura';
  private indice = -1;
  private etapa: Etapa = 'quadro';
  private tempo = 0;

  private pagina: HTMLElement | null = null;
  private legenda: HTMLElement | null = null;
  private barraEsc: HTMLElement | null = null;
  private paginaAtual = -1;

  // Texto digitando
  private fala = '';
  private letras = 0;
  private textoCompleto = true;
  private visivel: HTMLElement | null = null;
  private oculto: HTMLElement | null = null;

  // Voz
  private voz: AudioBufferSourceNode | null = null;
  private vozTerminou = true;

  // Esc segurado
  private segurandoEsc = false;
  private tempoEsc = 0;
  private terminou = false;

  constructor(jogo: Jogo) {
    super('Quadrinhos', jogo);
  }

  protected montar(raiz: HTMLElement, dados?: unknown): void {
    this.qual = (dados as DadosQuadrinhos | undefined)?.qual ?? 'abertura';
    this.q = QUADRINHOS[this.qual];
    raiz.classList.add(`quadrinho-${this.qual}`);
    raiz.dataset.setas = 'nenhuma';
    raiz.tabIndex = -1;

    this.pagina = el('div', 'pagina-quadrinhos');
    this.legenda = el('p', 'legenda-quadrinhos escondida');
    const rodape = el('div', 'rodape-quadrinhos');
    const dica = el('span', 'dica-quadrinhos', 'Clique ou Espaço: avançar · segure Esc: pular');
    this.barraEsc = el('div', 'barra-esc');
    dica.append(this.barraEsc);
    rodape.append(dica, botao(this.jogo, { texto: 'Pular', acao: () => this.pular(), classe: 'botao-pular' }));
    raiz.append(this.pagina, this.legenda, rodape);

    raiz.addEventListener('click', (e) => {
      if (!(e.target as HTMLElement).closest('button')) this.avancar();
    });
  }

  entrar(dados?: unknown): void {
    this.indice = -1;
    this.paginaAtual = -1;
    this.etapa = 'quadro';
    this.terminou = false;
    this.segurandoEsc = false;
    this.tempoEsc = 0;
    super.entrar(dados);
    window.addEventListener('keydown', this.aoTeclar, true);
    window.addEventListener('keyup', this.aoSoltar, true);
    if (this.jogo.audio.tem(MUSICA_HISTORIA)) this.jogo.audio.tocarMusica(MUSICA_HISTORIA);
    this.proximoQuadro();
  }

  sair(): void {
    window.removeEventListener('keydown', this.aoTeclar, true);
    window.removeEventListener('keyup', this.aoSoltar, true);
    this.pararVoz();
    super.sair();
    this.pagina = this.legenda = this.barraEsc = null;
  }

  /** O foco fica na própria tela, para Espaço não acionar o botão Pular. */
  protected focarPrimeiro(): void {
    this.raiz?.focus({ preventScroll: true });
  }

  /** Esc curto não faz nada aqui: só segurar pula (tratado em aoTeclar). */
  voltar(): void {}

  private aoTeclar = (e: KeyboardEvent): void => {
    if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) this.avancar();
    } else if (e.code === 'Escape' && !e.repeat) {
      this.segurandoEsc = true;
      this.tempoEsc = 0;
    }
  };

  private aoSoltar = (e: KeyboardEvent): void => {
    if (e.code === 'Space') e.preventDefault();
    if (e.code === 'Escape') {
      this.segurandoEsc = false;
      this.tempoEsc = 0;
      this.barraEsc?.style.setProperty('--progresso', '0');
    }
  };

  /** Clique ou Espaço. */
  private avancar(): void {
    this.jogo.audio.destravar();
    if (this.terminou) return;
    if (!this.textoCompleto) {
      this.completarTexto();
      return;
    }
    switch (this.etapa) {
      case 'quadro':
        this.proximoQuadro();
        break;
      case 'preDestaque':
        this.iniciarDestaque();
        break;
      case 'destaque':
        this.iniciarGancho();
        break;
      case 'gancho':
        this.concluir();
        break;
    }
  }

  private get quadro(): Quadro {
    return this.q.quadros[this.indice];
  }

  private proximoQuadro(): void {
    this.pararVoz();
    this.indice++;
    if (this.indice >= this.q.quadros.length) {
      this.concluir();
      return;
    }
    const f = this.quadro;
    this.tempo = 0;
    if (f.pagina !== this.paginaAtual) this.limparPagina();
    this.paginaAtual = f.pagina;

    const caixa = this.criarQuadro(f);
    this.pagina!.append(caixa);

    if (f.estilo === 'destaque') {
      this.etapa = 'preDestaque';
      this.textoCompleto = true;
      this.mostrarLegenda(null);
      return;
    }
    this.etapa = 'quadro';
    const balao = this.criarBalao(f);
    caixa.append(balao);
    this.comecarTexto(f.fala, balao.querySelector('.balao-texto')!);
    this.mostrarLegenda(f);
    this.tocarVoz(f);
  }

  /** Quadros da página anterior saem com fade. */
  private limparPagina(): void {
    if (!this.pagina) return;
    for (const antigo of [...this.pagina.children] as HTMLElement[]) {
      antigo.classList.add('quadro-saindo');
      setTimeout(() => antigo.remove(), 400);
    }
  }

  private criarQuadro(f: Quadro): HTMLElement {
    const caixa = el('div', `quadro entrada-${f.entrada}`);
    caixa.dataset.quadro = f.id;
    if (f.direcao) caixa.dataset.direcao = f.direcao;
    Object.assign(caixa.style, {
      left: `${f.pos.x}%`,
      top: `${f.pos.y}%`,
      width: `${f.pos.w}%`,
      height: `${f.pos.h}%`,
    });
    const arte = el('div', 'quadro-arte');
    if (f.imagem) {
      const img = el('img');
      img.src = import.meta.env.BASE_URL + f.imagem;
      img.alt = f.nome;
      arte.append(img);
    } else {
      // Provisório: retângulo colorido com o nome do quadro.
      arte.classList.add('quadro-provisorio');
      arte.style.setProperty('--cor', f.corProvisoria);
      arte.append(el('span', 'quadro-nome', f.nome));
    }
    caixa.append(arte);
    return caixa;
  }

  private criarBalao(f: Quadro): HTMLElement {
    const balao = el('div', `balao balao-${f.tipo}`);
    const b = f.balao ?? { x: 6, y: 6, w: 60 };
    Object.assign(balao.style, { left: `${b.x}%`, top: `${b.y}%`, width: `${b.w}%` });
    if (f.tipo === 'fala') balao.append(el('span', 'balao-quem', f.quem));
    balao.append(el('p', 'balao-texto'));
    return balao;
  }

  /** Texto letra por letra. A parte que falta fica invisível, para o balão não mudar de tamanho. */
  private comecarTexto(fala: string, alvo: HTMLElement): void {
    this.fala = fala;
    this.letras = 0;
    this.textoCompleto = fala.length === 0;
    this.visivel = el('span', 'texto-visivel');
    this.oculto = el('span', 'texto-oculto', fala);
    alvo.replaceChildren(this.visivel, this.oculto);
  }

  private completarTexto(): void {
    this.letras = this.fala.length;
    this.desenharTexto();
  }

  private desenharTexto(): void {
    const n = Math.min(this.fala.length, Math.floor(this.letras));
    if (this.visivel) this.visivel.textContent = this.fala.slice(0, n);
    if (this.oculto) this.oculto.textContent = this.fala.slice(n);
    this.textoCompleto = n >= this.fala.length;
  }

  private mostrarLegenda(f: Quadro | null): void {
    if (!this.legenda) return;
    const ligar = !!f && settings.obter('legendas');
    this.legenda.classList.toggle('escondida', !ligar);
    if (f) this.legenda.textContent = `${f.quem}: ${f.fala}`;
  }

  private tocarVoz(f: Quadro): void {
    this.vozTerminou = true;
    if (!f.voz || !this.jogo.audio.tem(f.voz)) return;
    const fonte = this.jogo.audio.tocar(f.voz, 'voz');
    if (!fonte) return;
    this.voz = fonte;
    this.vozTerminou = false;
    fonte.onended = () => {
      if (this.voz === fonte) this.vozTerminou = true;
    };
  }

  private pararVoz(): void {
    if (this.voz) {
      this.voz.onended = null;
      try {
        this.voz.stop();
      } catch {
        // Já tinha parado.
      }
    }
    this.voz = null;
    this.vozTerminou = true;
  }

  /** Final: a página apaga e a fala aparece grande e sozinha. */
  private iniciarDestaque(): void {
    const f = this.quadro;
    this.etapa = 'destaque';
    this.tempo = 0;
    this.pagina?.classList.add('pagina-apagada');
    const destaque = el('p', 'fala-destaque');
    this.raiz?.append(destaque);
    this.comecarTexto(f.fala, destaque);
    this.mostrarLegenda(null);
    this.tocarVoz(f);
  }

  private iniciarGancho(): void {
    this.pararVoz();
    this.etapa = 'gancho';
    this.tempo = 0;
    if (this.q.gancho) {
      this.raiz?.append(el('p', 'gancho', this.q.gancho.texto));
    } else {
      this.concluir();
    }
  }

  /** Fim normal. Abertura: dissolve o último quadro sobre o 3D. Final: créditos. */
  private concluir(): void {
    if (this.terminou) return;
    this.terminou = true;
    this.etapa = 'fim';
    this.pararVoz();
    const m = this.jogo.maquina;

    if (this.qual !== 'abertura') {
      m.trocar('Creditos', { aoFim: 'Titulo' });
      return;
    }

    // A camada da página sai da tela antes do `sair()` e se dissolve por cima da fase.
    const ultimo = this.q.quadros[this.q.quadros.length - 1];
    const camada = this.raiz;
    if (camada) {
      this.raiz = null;
      camada.querySelector('.rodape-quadrinhos')?.remove();
      camada.querySelector('.legenda-quadrinhos')?.remove();
      camada.className = 'camada-dissolver';
      camada.style.animationDuration = `${config.quadrinhos.dissolver}s`;
      // Só o fim da animação da própria camada (as dos quadros e balões também borbulham até aqui).
      const aoTerminar = (e: AnimationEvent) => {
        if (e.target !== camada) return;
        camada.removeEventListener('animationend', aoTerminar);
        camada.remove();
      };
      camada.addEventListener('animationend', aoTerminar);
      setTimeout(() => camada.remove(), (config.quadrinhos.dissolver + 1) * 1000);
    }
    m.trocar('Fase1', { trecho: 0, intro: ultimo.camera3d });
  }

  /** Botão Pular ou Esc segurado: pula tudo, sem transições. */
  private pular(): void {
    if (this.terminou) return;
    this.terminou = true;
    this.pararVoz();
    if (this.qual === 'abertura') this.jogo.maquina.trocar('Fase1', { trecho: 0 });
    else this.jogo.maquina.trocar('Creditos', { aoFim: 'Titulo' });
  }

  atualizar(dt: number): void {
    if (this.terminou) return;
    const c = config.quadrinhos;

    if (this.segurandoEsc) {
      this.tempoEsc += dt;
      this.barraEsc?.style.setProperty('--progresso', String(Math.min(1, this.tempoEsc / c.segurarEscParaPular)));
      if (this.tempoEsc >= c.segurarEscParaPular) {
        this.pular();
        return;
      }
    }

    this.tempo += dt;
    if (!this.textoCompleto) {
      this.letras += dt * c.letrasPorSegundo;
      this.desenharTexto();
    }

    const pronto = this.textoCompleto && this.vozTerminou;
    switch (this.etapa) {
      case 'quadro':
        if (pronto && this.tempo >= this.quadro.duracaoMinima) this.proximoQuadro();
        break;
      case 'preDestaque':
        if (this.tempo >= PRE_DESTAQUE) this.iniciarDestaque();
        break;
      case 'destaque':
        if (pronto && this.tempo >= this.quadro.duracaoMinima + c.pausaDestaque) this.iniciarGancho();
        break;
      case 'gancho':
        if (this.tempo >= c.tempoGancho) this.concluir();
        break;
    }
  }
}
