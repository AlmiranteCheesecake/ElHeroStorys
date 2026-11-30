import { config } from '../data/config';

/**
 * Loop com passo de física fixo e renderização separada.
 * - `passoFixo(dt)` roda a 60 Hz (config.fisica.frequencia), quantas vezes for preciso.
 * - `quadro(dt, alfa)` roda uma vez por quadro do navegador; `alfa` (0 a 1) diz
 *   quanto já andamos rumo ao próximo passo, para interpolar posições.
 */
export class Loop {
  private acumulado = 0;
  private ultimo = 0;
  private rodando = false;
  private idQuadro = 0;

  constructor(
    private passoFixo: (dt: number) => void,
    private quadro: (dt: number, alfa: number) => void,
  ) {}

  iniciar(): void {
    if (this.rodando) return;
    this.rodando = true;
    this.ultimo = performance.now();
    this.idQuadro = requestAnimationFrame(this.tique);
  }

  parar(): void {
    this.rodando = false;
    cancelAnimationFrame(this.idQuadro);
  }

  private tique = (agora: number): void => {
    if (!this.rodando) return;
    const passo = 1 / config.fisica.frequencia;
    // Limita o tempo do quadro (aba em segundo plano, travadas).
    const dt = Math.min((agora - this.ultimo) / 1000, passo * config.fisica.maxPassosPorQuadro);
    this.ultimo = agora;

    // O próximo quadro é agendado antes: um erro numa tela não pode parar o jogo inteiro.
    this.idQuadro = requestAnimationFrame(this.tique);
    try {
      this.acumulado += dt;
      while (this.acumulado >= passo) {
        this.passoFixo(passo);
        this.acumulado -= passo;
      }
      this.quadro(dt, this.acumulado / passo);
    } catch (erro) {
      this.acumulado = 0;
      console.error('[loop] Erro num quadro; o jogo segue.', erro);
    }
  };
}
