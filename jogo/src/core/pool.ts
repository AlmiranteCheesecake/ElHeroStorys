/**
 * Pool de objetos: cria tudo de uma vez e reaproveita. Balas e efeitos usam isso,
 * para não criar e descartar objetos a cada tiro.
 * `pegar()` devolve undefined quando acabou (o chamador simplesmente não faz nada).
 */
export class Pool<T> {
  private livres: T[] = [];
  private ativos = new Set<T>();

  constructor(criar: () => T, quantidade: number) {
    for (let i = 0; i < quantidade; i++) this.livres.push(criar());
  }

  pegar(): T | undefined {
    const o = this.livres.pop();
    if (o !== undefined) this.ativos.add(o);
    return o;
  }

  devolver(o: T): void {
    if (this.ativos.delete(o)) this.livres.push(o);
  }

  /** Cópia da lista de ativos (segura para devolver durante o laço). */
  lista(): T[] {
    return Array.from(this.ativos);
  }
}
