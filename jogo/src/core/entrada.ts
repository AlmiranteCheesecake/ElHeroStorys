/**
 * Entrada de teclado e mouse.
 * - `segurando(codigo)`: tecla ou botão pressionado agora.
 * - `apertou(codigo)`: pressionado desde o último `limparQuadro()` (um passo de física).
 * Códigos de tecla seguem KeyboardEvent.code (ex.: 'KeyW', 'Space').
 * Botões do mouse: 'Mouse0' (esquerdo), 'Mouse2' (direito).
 *
 * Trava do mouse (pointer lock): `aoMudarTrava` avisa quando trava ou solta,
 * inclusive quando o navegador solta sozinho (Esc, trocar de aba).
 *
 * Modo automação: só quando o navegador é controlado por um teste
 * (`navigator.webdriver`). Navegadores headless não têm pointer lock, então a
 * trava é simulada: o clique "trava", o Esc "solta", e o movimento do mouse
 * vale como se estivesse travado. Jogadores nunca entram neste modo.
 */
export class Entrada {
  readonly automacao = navigator.webdriver === true;
  private segurados = new Set<string>();
  private apertados = new Set<string>();
  /** Movimento do mouse acumulado desde a última leitura (pixels). */
  private dx = 0;
  private dy = 0;
  /** Callbacks de teclas globais (F1, Esc), chamados na hora. */
  private ouvintes = new Map<string, Array<() => void>>();
  private ouvintesTrava: Array<(travado: boolean) => void> = [];
  private travadoSimulado = false;

  constructor(private canvas: HTMLCanvasElement) {
    window.addEventListener('keydown', (e) => {
      // F1 abre a ajuda do navegador; o jogo usa para a depuração.
      if (e.code === 'F1' || e.code === 'Tab') e.preventDefault();
      if (e.code === 'Space' && e.target === document.body) e.preventDefault();
      // Como o navegador faz com o pointer lock de verdade: Esc solta o mouse.
      if (e.code === 'Escape' && this.travadoSimulado) {
        this.travadoSimulado = false;
        this.avisarTrava();
        return;
      }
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

    document.addEventListener('pointerlockchange', () => this.avisarTrava());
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

  /** Solta tudo o que estava segurado (ao pausar, para nada ficar "preso" na volta). */
  limparTudo(): void {
    this.segurados.clear();
    this.apertados.clear();
    this.lerMouse();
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

  /** Avisa quando o mouse trava (true) ou solta (false). */
  aoMudarTrava(f: (travado: boolean) => void): void {
    this.ouvintesTrava.push(f);
  }

  /** Assíncrono, como o pointerlockchange do navegador (quem soltou termina o que fazia antes do aviso). */
  private avisarTrava(): void {
    setTimeout(() => {
      const t = this.travado;
      this.ouvintesTrava.forEach((f) => f(t));
    }, 0);
  }

  get travado(): boolean {
    return this.automacao ? this.travadoSimulado : document.pointerLockElement === this.canvas;
  }

  /** Pede a trava. Precisa vir de um clique ou tecla; o navegador pode recusar (ex.: logo depois de soltar com Esc). */
  travarMouse(): void {
    if (this.travado) return;
    if (this.automacao) {
      this.travadoSimulado = true;
      this.avisarTrava();
      return;
    }
    // Em alguns navegadores requestPointerLock retorna Promise; em outros, nada.
    try {
      const r = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
      r?.catch?.(() => {});
    } catch {
      // Recusado: a fase mostra "Clique para continuar".
    }
  }

  soltarMouse(): void {
    if (!this.travado) return;
    if (this.automacao) {
      this.travadoSimulado = false;
      this.avisarTrava();
      return;
    }
    document.exitPointerLock();
  }
}
