import { config } from '../data/config';

/**
 * Transição entre telas em estilo HQ: um painel de meios-tons (pontos) entra varrendo a tela
 * na diagonal, a tela troca no meio, e o painel sai na mesma diagonal.
 * A duração vem de config.feel.transicaoHQ (0 = corte seco). Se já houver uma transição,
 * a troca acontece direto, para nenhuma navegação ser perdida.
 */
let ocupada = false;

export function transicaoHQ(trocar: () => void): void {
  const total = config.feel.transicaoHQ;
  if (total <= 0 || ocupada || typeof document === 'undefined' || !document.body || !document.body.animate) {
    trocar();
    return;
  }
  ocupada = true;
  const painel = document.createElement('div');
  painel.className = 'transicao-hq';
  painel.setAttribute('aria-hidden', 'true');
  document.body.append(painel);

  // Corte inclinado (diagonal, como um quadro de HQ): entra pela esquerda e sai pela direita.
  const entra = [
    { clipPath: 'polygon(0 0, 0 0, -15% 100%, -15% 100%)' },
    { clipPath: 'polygon(0 0, 115% 0, 115% 100%, -15% 100%)' },
  ];
  const sai = [
    { clipPath: 'polygon(0 0, 115% 0, 115% 100%, -15% 100%)' },
    { clipPath: 'polygon(115% 0, 115% 0, 115% 100%, 115% 100%)' },
  ];

  const fim = () => {
    painel.remove();
    ocupada = false;
  };
  painel
    .animate(entra, { duration: total * 500, easing: 'cubic-bezier(0.7, 0, 0.8, 0.2)', fill: 'forwards' })
    .finished.then(() => {
      trocar();
      return painel.animate(sai, { duration: total * 500, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)', fill: 'forwards' }).finished;
    })
    .then(fim, fim);
}
