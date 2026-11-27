import type { Jogo } from '../core/jogo';

/**
 * Navegação dos menus por mouse e teclado.
 * - Setas movem o foco entre os controles da tela ativa (ordem do HTML).
 * - Enter ativa o botão em foco (comportamento nativo do <button>).
 * - Esc chama `voltar()` da tela ativa (ligado no main.ts).
 * - Passar o mouse foca o controle, então mouse e teclado mostram o mesmo destaque.
 * - Som de passar ao ganhar foco e de clicar ao ativar.
 * Controles com setas próprias (slider, seletor) marcam `data-setas-laterais`
 * e ficam com ←/→ para si. Telas com `data-setas="rolagem"` usam ↑/↓ para rolar.
 */

export const FOCAVEIS = 'button:not(:disabled), input:not(:disabled), [data-focavel]';

/** A tela de menu visível mais acima (ignora a camada da fase). */
export function telaAtiva(ui: HTMLElement): HTMLElement | null {
  const telas = ui.querySelectorAll<HTMLElement>('section.tela:not(.escondida):not(.tela-fase)');
  return telas.length ? telas[telas.length - 1] : null;
}

export function ligarNavegacao(jogo: Jogo): void {
  const ui = jogo.ui;

  ui.addEventListener('focusin', (e) => {
    if ((e.target as HTMLElement).matches?.(FOCAVEIS)) jogo.audio.bip('passar');
  });

  ui.addEventListener('pointerover', (e) => {
    const alvo = (e.target as HTMLElement).closest?.<HTMLElement>(FOCAVEIS);
    if (alvo && document.activeElement !== alvo) alvo.focus({ preventScroll: true });
  });

  ui.addEventListener('click', (e) => {
    const botao = (e.target as HTMLElement).closest?.('button:not(:disabled)');
    if (botao) jogo.audio.bip(botao.classList.contains('botao-voltar') ? 'voltar' : 'clicar');
  });

  window.addEventListener('keydown', (e) => {
    const tela = telaAtiva(ui);
    if (!tela) return;
    const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown';
    const lateral = e.key === 'ArrowLeft' || e.key === 'ArrowRight';
    if (!vertical && !lateral) return;

    const ativo = document.activeElement as HTMLElement | null;
    const dentro = ativo && tela.contains(ativo) ? ativo : null;
    if (lateral && dentro?.hasAttribute('data-setas-laterais')) return;
    if (vertical && tela.dataset.setas === 'rolagem') return;
    if (tela.dataset.setas === 'nenhuma') return;

    const lista = [...tela.querySelectorAll<HTMLElement>(FOCAVEIS)].filter((el) => el.offsetParent !== null);
    if (!lista.length) return;
    e.preventDefault();

    const frente = e.key === 'ArrowDown' || e.key === 'ArrowRight';
    const i = dentro ? lista.indexOf(dentro) : -1;
    const proximo = i < 0 ? 0 : (i + (frente ? 1 : -1) + lista.length) % lista.length;
    lista[proximo].focus();
  });
}
