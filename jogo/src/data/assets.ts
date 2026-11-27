import type { ItemPrecarga } from '../core/precarga';

/**
 * Arquivos pré-carregados, em duas levas (nota de wireframes, seção 0):
 * 1. TITULO: só o que a tela de título usa; a barra da tela Carregando mostra este progresso.
 * 2. FASE1: carrega em segundo plano enquanto o jogador está no menu.
 * Caminhos relativos a public/. `opcional: true` = se o arquivo ainda não existir,
 * o jogo segue sem ele (útil enquanto os assets estão sendo feitos).
 */

export const MUSICA_MENU = 'assets/audio/musica/menu.mp3';
export const MUSICA_HISTORIA = 'assets/audio/musica/historia.mp3';
export const MUSICA_LUTA = 'assets/audio/musica/luta.mp3';

export const ASSETS_TITULO: ItemPrecarga[] = [
  { url: MUSICA_MENU, tipo: 'audio', opcional: true },
  // { url: 'assets/modelos/kaze.glb', tipo: 'modelo' },
];

export const ASSETS_FASE1: ItemPrecarga[] = [
  { url: MUSICA_HISTORIA, tipo: 'audio', opcional: true },
  { url: MUSICA_LUTA, tipo: 'audio', opcional: true },
  // { url: 'assets/modelos/cenario/beco.glb', tipo: 'modelo' },
];
