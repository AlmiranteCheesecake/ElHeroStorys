/**
 * Máquina de estados de telas, com pilha.
 * - `trocar(nome)`: sai de todas as telas da pilha e entra na nova.
 * - `empilhar(nome)`: abre uma tela por cima (ex.: Pausa sobre a Fase1), sem sair da de baixo.
 * - `desempilhar()`: fecha a de cima e volta para a de baixo.
 * Só a tela do topo recebe `passoFixo` e `atualizar`.
 */

export type NomeEstado =
  | 'Carregando'
  | 'Titulo'
  | 'SelecaoCapitulo'
  | 'Configuracoes'
  | 'Creditos'
  | 'Quadrinhos'
  | 'Fase1'
  | 'Pausa'
  | 'Derrota';

export interface Estado {
  readonly nome: NomeEstado;
  /** `dados` é opcional: ex.: qual quadrinho abrir, de onde a tela foi aberta. */
  entrar(dados?: unknown): void;
  sair(): void;
  /** Coberta por uma tela empilhada. */
  pausar?(): void;
  /** Volta ao topo depois que a tela empilhada fechou. */
  retomar?(): void;
  /** Esc ou botão Voltar. */
  voltar?(): void;
  passoFixo?(dt: number): void;
  atualizar?(dt: number, alfa: number): void;
  /** Roda a cada quadro enquanto está coberta por outra tela (ex.: fundo 3D do título). */
  atualizarFundo?(dt: number): void;
}

export class MaquinaEstados {
  private estados = new Map<NomeEstado, Estado>();
  private pilha: Estado[] = [];
  aoMudar: (nome: NomeEstado) => void = () => {};

  registrar(...estados: Estado[]): void {
    for (const e of estados) this.estados.set(e.nome, e);
  }

  get atual(): Estado | undefined {
    return this.pilha[this.pilha.length - 1];
  }

  /** Nomes da pilha, de baixo para cima (para a depuração). */
  get caminho(): string {
    return this.pilha.map((e) => e.nome).join(' > ');
  }

  /** Quantas telas estão empilhadas (1 = só a atual). */
  get profundidade(): number {
    return this.pilha.length;
  }

  tem(nome: NomeEstado): boolean {
    return this.pilha.some((e) => e.nome === nome);
  }

  trocar(nome: NomeEstado, dados?: unknown): void {
    while (this.pilha.length) this.pilha.pop()!.sair();
    this.entrar(nome, dados);
  }

  empilhar(nome: NomeEstado, dados?: unknown): void {
    this.atual?.pausar?.();
    this.entrar(nome, dados);
  }

  desempilhar(): void {
    if (this.pilha.length <= 1) return;
    this.pilha.pop()!.sair();
    this.atual?.retomar?.();
    this.aoMudar(this.atual!.nome);
  }

  passoFixo(dt: number): void {
    this.atual?.passoFixo?.(dt);
  }

  atualizar(dt: number, alfa: number): void {
    for (let i = 0; i < this.pilha.length - 1; i++) this.pilha[i].atualizarFundo?.(dt);
    this.atual?.atualizar?.(dt, alfa);
  }

  private entrar(nome: NomeEstado, dados?: unknown): void {
    const estado = this.estados.get(nome);
    if (!estado) throw new Error(`Estado não registrado: ${nome}`);
    this.pilha.push(estado);
    estado.entrar(dados);
    this.aoMudar(nome);
  }
}
