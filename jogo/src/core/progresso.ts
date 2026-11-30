/**
 * Último checkpoint do Capítulo 1, salvo no localStorage para continuar
 * depois de fechar a aba. Se o navegador bloquear o localStorage, o jogo
 * funciona igual, só não lembra o checkpoint.
 */

export interface Checkpoint {
  capitulo: 1;
  /** Índice do trecho em fase1.json. */
  trecho: number;
  /** Onda do tiroteio que falta (as anteriores já foram vencidas). */
  onda?: number;
  /** Alvos do telhado já derrubados: volta com a saída aberta, sem refazer o tutorial. */
  tutorialFeito?: boolean;
  /** Quando foi salvo (ms desde 1970), para mostrar ou descartar no futuro. */
  salvoEm: number;
}

const CHAVE = 'elHeroStorys.checkpoint.v1';

export function lerCheckpoint(): Checkpoint | null {
  try {
    const texto = localStorage.getItem(CHAVE);
    if (!texto) return null;
    const c = JSON.parse(texto) as Partial<Checkpoint>;
    if (c.capitulo !== 1 || typeof c.trecho !== 'number' || !Number.isInteger(c.trecho) || c.trecho < 0) return null;
    return {
      capitulo: 1,
      trecho: c.trecho,
      onda: typeof c.onda === 'number' && c.onda >= 0 ? c.onda : undefined,
      tutorialFeito: c.tutorialFeito === true,
      salvoEm: typeof c.salvoEm === 'number' ? c.salvoEm : 0,
    };
  } catch (erro) {
    console.warn('[progresso] Não deu para ler o checkpoint salvo.', erro);
    return null;
  }
}

export function salvarCheckpoint(c: Omit<Checkpoint, 'capitulo' | 'salvoEm'>): void {
  try {
    const dados: Checkpoint = { capitulo: 1, ...c, salvoEm: Date.now() };
    localStorage.setItem(CHAVE, JSON.stringify(dados));
  } catch (erro) {
    console.warn('[progresso] Não deu para salvar o checkpoint.', erro);
  }
}

/** Apaga o checkpoint (capítulo terminado ou "Começar do início"). */
export function apagarCheckpoint(): void {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    // Sem localStorage: nada a apagar.
  }
}
