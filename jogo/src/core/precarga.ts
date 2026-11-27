import type { Jogo } from './jogo';

export interface ItemPrecarga {
  /** Caminho relativo a public/ (ex.: 'assets/modelos/kaze.glb'). */
  url: string;
  /** modelo = GLB pelo Carregador; audio = decodificado no Audio; arquivo = só baixa (cache do navegador). */
  tipo: 'modelo' | 'audio' | 'arquivo';
  /** Se faltar, avisa no console e segue. */
  opcional?: boolean;
}

/** Progresso de uma leva de pré-carga, para mostrar em barra. */
export class Precarga {
  /** De 0 a 1. */
  progresso = 0;
  concluida = false;
  readonly pronto: Promise<void>;

  constructor(jogo: Jogo, itens: ItemPrecarga[], aoProgredir: (f: number) => void = () => {}) {
    const fracoes = itens.map(() => 0);
    const atualizar = () => {
      this.progresso = itens.length ? fracoes.reduce((a, b) => a + b, 0) / itens.length : 1;
      aoProgredir(this.progresso);
    };
    atualizar();

    this.pronto = Promise.all(
      itens.map(async (item, i) => {
        const progredir = (f: number) => {
          fracoes[i] = Math.min(1, f);
          atualizar();
        };
        try {
          await carregarItem(jogo, item, progredir);
        } catch (erro) {
          if (!item.opcional) throw erro;
          console.warn(`[precarga] Opcional ausente: ${item.url}`);
        } finally {
          progredir(1);
        }
      }),
    ).then(() => {
      this.concluida = true;
    });
  }
}

async function carregarItem(jogo: Jogo, item: ItemPrecarga, progredir: (f: number) => void): Promise<void> {
  if (item.tipo === 'modelo') {
    await jogo.carregador.modelo(item.url, progredir);
    return;
  }
  const dados = await baixar(item.url, progredir);
  if (item.tipo === 'audio') await jogo.audio.decodificar(item.url, dados);
}

/** Baixa um arquivo com progresso real em bytes (quando o servidor informa o tamanho). */
export async function baixar(url: string, progredir: (f: number) => void): Promise<ArrayBuffer> {
  const resposta = await fetch(import.meta.env.BASE_URL + url.replace(/^\//, ''));
  // O servidor do Vite devolve o index.html para caminhos que não existem.
  const tipo = resposta.headers.get('content-type') ?? '';
  if (!resposta.ok || tipo.includes('text/html')) throw new Error(`Arquivo não encontrado: ${url}`);

  const total = Number(resposta.headers.get('content-length')) || 0;
  if (!resposta.body || !total) return resposta.arrayBuffer();

  const leitor = resposta.body.getReader();
  const pedacos: Uint8Array[] = [];
  let recebido = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    pedacos.push(value);
    recebido += value.byteLength;
    progredir(recebido / total);
  }
  const tudo = new Uint8Array(recebido);
  let pos = 0;
  for (const p of pedacos) {
    tudo.set(p, pos);
    pos += p.byteLength;
  }
  return tudo.buffer;
}
