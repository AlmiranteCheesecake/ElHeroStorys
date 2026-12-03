import { config } from '../data/config';
import { el } from '../ui/tela';

/** O que o HUD mostra a cada passo de quadro. */
export interface DadosHud {
  /** 0 a 1. */
  vida: number;
  /** 0 a 1 do combustível do jetpack. */
  jetpack: number;
  /** Texto do escudo: "pronto", "ativo 2.1s" ou "6.0s" (recarga). */
  escudo: string;
  /** Barra do escudo: esvazia enquanto ativo, enche durante a recarga. 0 a 1. */
  escudoFracao: number;
  pente: number;
  reserva: number;
  recarregando: boolean;
  /** Dispersão atual da arma, em graus. */
  dispersao: number;
  mirando: boolean;
}

/**
 * HUD em HTML por cima do canvas (wireframe, "Layout do HUD"):
 * objetivo no canto superior esquerdo, dica do tutorial no alto do centro,
 * vida no canto inferior esquerdo, arma e munição no inferior direito (com as
 * habilidades acima) e a mira no centro. Só o texto e as barras mudam por quadro.
 */
export class Hud {
  private raiz = el('div', 'hud');
  private objetivo = el('span', 'hud-objetivo-texto');
  private dica = el('div', 'hud-dica');
  private vidaFill = el('i');
  private vidaNum = el('span', 'hud-vida-num');
  private jetpackFill = el('i');
  private habJetpack = el('div', 'hab');
  private chefeBox = el('div', 'chefe-box');
  private chefeFill = el('i');
  private escudo = el('span', 'hud-hab-texto');
  private escudoFill = el('i');
  private municao = el('span', 'hud-municao');
  private mira = el('div', 'mira');
  private acerto = el('div', 'acerto');
  /** Borda vermelha que mostra de onde veio o tiro. */
  private danoEl = el('div', 'dano-direcao');
  private tempoDano = 0;
  private tempoAcerto = 0;
  private ultimoGap = -1;

  constructor(pai: HTMLElement) {
    const objetivo = el('div', 'hud-objetivo');
    objetivo.append(el('span', 'rotulo', 'Objetivo'), this.objetivo);

    const vida = el('div', 'hud-vida');
    const barraVida = el('span', 'barra-hud');
    barraVida.append(this.vidaFill);
    vida.append(el('span', 'rotulo', 'Vida'), barraVida, this.vidaNum);

    const habilidades = el('div', 'hud-habilidades');
    const barraJet = el('span', 'barra-hud fina');
    barraJet.append(this.jetpackFill);
    const jetpack = this.habJetpack;
    jetpack.append(el('span', 'rotulo', 'Jetpack'), barraJet);
    jetpack.hidden = true; // aparece a partir do trecho do muro
    const escudo = el('div', 'hab');
    const barraEscudo = el('span', 'barra-hud fina');
    barraEscudo.append(this.escudoFill);
    escudo.append(el('span', 'rotulo', 'Escudo (Q)'), barraEscudo, this.escudo);
    habilidades.append(jetpack, escudo);

    const arma = el('div', 'hud-arma');
    arma.append(habilidades, el('span', 'rotulo', 'Fuzil'), this.municao);

    this.mira.append(
      el('i', 'tick cima'),
      el('i', 'tick baixo'),
      el('i', 'tick esq'),
      el('i', 'tick dir'),
      el('i', 'ponto'),
    );
    this.acerto.append(el('i', 'x-a'), el('i', 'x-b'));

    this.chefeBox.hidden = true;
    const barraChefe = el('span', 'barra-chefe');
    barraChefe.append(this.chefeFill);
    this.chefeBox.append(el('span', 'chefe-nome', 'MARRETÃO · O DONO DO BECO'), barraChefe);
    this.raiz.append(this.danoEl, objetivo, this.dica, vida, arma, this.mira, this.acerto, this.chefeBox);
    pai.append(this.raiz);
  }

  /** Painel do chefe no topo: nome e barra de vida grande. `fracao` de 0 a 1. */
  mostrarChefe(visivel: boolean, fracao: number): void {
    this.chefeBox.hidden = !visivel;
    this.chefeFill.style.width = `${Math.round(Math.max(0, fracao) * 100)}%`;
  }

  /** O ícone do jetpack só aparece quando o jetpack é liberado (trecho do muro). */
  mostrarJetpack(visivel: boolean): void {
    this.habJetpack.hidden = !visivel;
  }

  mostrarObjetivo(texto: string): void {
    this.objetivo.textContent = texto;
  }

  /** Mostra uma dica (ou esconde com `null`). Só uma por vez: quem chama decide a ordem. */
  mostrarDica(texto: string | null): void {
    if (texto === null) {
      this.dica.classList.remove('visivel');
      return;
    }
    this.dica.textContent = texto;
    this.dica.classList.add('visivel');
  }

  /** Marcador "x" no centro quando um tiro pega. */
  marcarAcerto(cabeca = false): void {
    this.tempoAcerto = config.mira.tempoMarcadorAcerto;
    this.acerto.classList.toggle('cabeca', cabeca);
  }

  /** Tiro recebido: a borda do lado de onde veio acende (0 = frente, +π/2 = direita). */
  indicarDano(angulo: number): void {
    this.danoEl.style.setProperty('--ang', `${angulo}rad`);
    this.tempoDano = 0.8;
  }

  atualizar(dt: number, d: DadosHud): void {
    this.vidaFill.style.width = `${Math.round(d.vida * 100)}%`;
    this.vidaNum.textContent = String(Math.ceil(d.vida * config.kaze.vidaMaxima));
    this.jetpackFill.style.width = `${Math.round(d.jetpack * 100)}%`;
    // Combustível acabando: a barra pisca (o som de aviso fica em sonsFase).
    this.habJetpack.classList.toggle('aviso', d.jetpack > 0 && d.jetpack < config.feel.avisoCombustivel);
    this.escudo.textContent = d.escudo;
    this.escudoFill.style.width = `${Math.round(d.escudoFracao * 100)}%`;
    this.municao.textContent = d.recarregando ? 'recarregando...' : `${d.pente} / ${d.reserva}`;

    // A mira abre com a dispersão e fecha mirando.
    const base = d.mirando ? config.mira.distanciaMirando : config.mira.distanciaParada;
    const gap = Math.round(base + d.dispersao * config.mira.pixelsPorGrau);
    if (gap !== this.ultimoGap) {
      this.mira.style.setProperty('--gap', `${gap}px`);
      this.ultimoGap = gap;
    }

    this.tempoDano = Math.max(0, this.tempoDano - dt);
    this.danoEl.style.opacity = String(this.tempoDano / 0.8);
    this.tempoAcerto = Math.max(0, this.tempoAcerto - dt);
    this.acerto.classList.toggle('visivel', this.tempoAcerto > 0);
  }

  destruir(): void {
    this.raiz.remove();
  }
}
