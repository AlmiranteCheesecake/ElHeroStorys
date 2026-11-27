import abertura from './abertura.json';
import final from './final.json';

/** Formato dos arquivos de quadrinhos (abertura.json, final.json). */

/** Como o quadro entra na página. */
export type Entrada = 'deslizar' | 'zoom' | 'aparecer';

export interface Quadro {
  id: string;
  /** Descrição do quadro (aparece no retângulo provisório). */
  nome: string;
  /** Quadros com o mesmo número dividem a página; mudar de número limpa a página. */
  pagina: number;
  /** Caminho em public/ (ex.: 'assets/quadrinhos/abertura-1.webp'); null = provisório. */
  imagem: string | null;
  corProvisoria: string;
  /** Posição e tamanho na página, em % da página 16:9. */
  pos: { x: number; y: number; w: number; h: number };
  entrada: Entrada;
  /** Para 'deslizar': de onde vem. */
  direcao?: 'esquerda' | 'direita' | 'cima' | 'baixo';
  /** narracao = caixa retangular (recordatório); fala = balão com rabicho. */
  tipo: 'narracao' | 'fala';
  /** destaque = sem balão: a fala aparece grande e sozinha na tela. */
  estilo?: 'destaque';
  quem: string;
  fala: string;
  /** Posição do balão dentro do quadro, em %. */
  balao?: { x: number; y: number; w: number };
  /** Áudio da voz (opcional). Se o arquivo existir, o avanço automático espera ele acabar. */
  voz?: string | null;
  /** Segundos mínimos antes do avanço automático. */
  duracaoMinima: number;
  /** Enquadramento 3D equivalente ao quadro (transição para o jogo). */
  camera3d?: Camera3d;
}

export interface Camera3d {
  /** Relativos aos pés do Kaze no checkpoint. */
  posicao: [number, number, number];
  alvo: [number, number, number];
  fov: number;
}

export interface Quadrinho {
  id: string;
  titulo: string;
  quadros: Quadro[];
  gancho?: { texto: string };
}

export const QUADRINHOS = {
  abertura: abertura as unknown as Quadrinho,
  final: final as unknown as Quadrinho,
};

export type NomeQuadrinho = keyof typeof QUADRINHOS;

/** Vozes e imagens de um quadrinho, para a pré-carga. */
export function arquivosDe(q: Quadrinho): { voz: string[]; imagem: string[] } {
  return {
    voz: q.quadros.flatMap((f) => (f.voz ? [f.voz] : [])),
    imagem: q.quadros.flatMap((f) => (f.imagem ? [f.imagem] : [])),
  };
}
