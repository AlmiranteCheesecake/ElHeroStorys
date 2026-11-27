/**
 * Entrada de teclado e mouse.
 * - `segurando(codigo)`: tecla ou botão pressionado agora.
 * - `apertou(codigo)`: pressionado desde o último `limparQuadro()` (um passo de física).
 * Códigos de tecla seguem KeyboardEvent.code (ex.: 'KeyW', 'Space').
 * Botões do mouse: 'Mouse0' (esquerdo), 'Mouse2' (direito).
 */
export class Entrada {
  private segurados = new Set<string>();
  private apertados = new Set<string>();
  /** Movimento do mouse acumulado desde a última leitura (pixels). */
  private dx = 0;
  private dy = 0;
  /** Callbacks de teclas globais (F1, Esc), chamados na hora. */
  private ouvintes = new Map<string, Array<() => void>>();

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      // F1 abre a ajuda do navegador; o jogo usa para a depuração.
      if (e.code === 'F1' || e.code === 'Tab') e.preventDefault();
      if (e.code === 'Space' && e.target === document.body) e.preventDefault();
      if (!e.repeat) {
        this.segurados.add(e.code);
        this.apertados.add(e.code);
        this.ouvintes.get(e.code)?.forEach((f) => f());
      }
    });
    window.addEventListener('keyup', (e) => this.segurados.delete(e.code));
    window.addEventListener('blur', () => this.segurados.clear());

    canvas.addEventListener('mousedown', (e) => {
      const codigo = `Mouse${e.button}`;
      this.segurados.add(codigo);
      this.apertados.add(codigo);
    });
    window.addEventListener('mouseup', (e) => this.segurados.delete(`Mouse${e.button}`));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    window.addEventListener('mousemove', (e) => {
      if (!this.travado) return;
      this.dx += e.movementX;
      this.dy += e.movementY;
    });
  }

  segurando(codigo: string): boolean {
    return this.segurados.has(codigo);
  }

  apertou(codigo: string): boolean {
    return this.apertados.has(codigo);
  }

  /** Chame no fim de cada passo de física. */
  limparQuadro(): void {
    this.apertados.clear();
  }

  /** Lê e zera o movimento do mouse. */
  lerMouse(): { dx: number; dy: number } {
    const r = { dx: this.dx, dy: this.dy };
    this.dx = 0;
    this.dy = 0;
    return r;
  }

  aoApertar(codigo: string, f: () => void): void {
    const lista = this.ouvintes.get(codigo) ?? [];
    lista.push(f);
    this.ouvintes.set(codigo, lista);
  }

  get travado(): boolean {
    return document.pointerLockElement === this.canvas;
  }

  travarMouse(): void {
    if (this.travado) return;
    // Em alguns navegadores requestPointerLock retorna Promise; em outros, nada.
    const r = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
    r?.catch?.(() => {});
  }

  soltarMouse(): void {
    if (this.travado) document.exitPointerLock();
  }
}
