import type { ItemPrecarga } from './precarga';

/**
 * Efeitos e ambientes do jogo, caminhos relativos a public/assets/audio/.
 * Todos entram na pré-carga da fase; se algum faltar, o jogo segue em silêncio nele.
 */
const SFX = (nome: string) => `assets/audio/sfx/${nome}.ogg`;
const AMB = (nome: string) => `assets/audio/ambiente/${nome}.ogg`;

export const SONS = {
  tiroFuzil: [SFX('sfx_tiro_fuzil'), SFX('sfx_tiro_fuzil_2')],
  tiroPistola: [SFX('sfx_tiro_pistola'), SFX('sfx_tiro_pistola_2')],
  tiroRajada: SFX('sfx_tiro_rajada'),
  recargaFuzil: SFX('sfx_recarga_fuzil'),
  recargaPistola: SFX('sfx_recarga_pistola'),
  armaVazia: SFX('sfx_arma_vazia'),
  capsula: [SFX('sfx_capsula_1'), SFX('sfx_capsula_2'), SFX('sfx_capsula_3')],
  pulo: SFX('sfx_pulo'),
  aterrissagem: SFX('sfx_aterrissagem'),
  passoConcreto: [1, 2, 3, 4, 5].map((n) => SFX(`sfx_passo_concreto_${n}`)),
  passoMetal: [1, 2, 3, 4, 5].map((n) => SFX(`sfx_passo_metal_${n}`)),
  jetpackLigar: SFX('sfx_jetpack_ligar'),
  jetpackLoop: SFX('sfx_jetpack_loop'),
  jetpackDesligar: SFX('sfx_jetpack_desligar'),
  escudoAtivar: SFX('sfx_escudo_ativar'),
  escudoBloquear: SFX('sfx_escudo_bloquear'),
  escudoAcabar: SFX('sfx_escudo_acabar'),
  dano: SFX('sfx_dano'),
  acerto: SFX('sfx_acerto'),
  explosao: [SFX('sfx_explosao'), SFX('sfx_explosao_2')],
  marretada: SFX('sfx_marretada'),
  marretaBalanco: SFX('sfx_marreta_balanco'),
  investida: SFX('sfx_investida'),
  ambVento: AMB('amb_vento_loop'),
  ambCidade: AMB('amb_cidade_noite_loop'),
  ambFogo: AMB('amb_fogo_loop'),
  ambSirene: AMB('amb_sirene_distante_loop'),
} as const;

/** Escolhe um som da lista ao acaso (passos, tiros e explosões têm variações). */
export function umDe(lista: readonly string[]): string {
  return lista[Math.floor(Math.random() * lista.length)];
}

/** Itens de pré-carga de todos os sons acima. */
export function itensDeSom(): ItemPrecarga[] {
  return Object.values(SONS)
    .flat()
    .map((url): ItemPrecarga => ({ url, tipo: 'audio', opcional: true }));
}
