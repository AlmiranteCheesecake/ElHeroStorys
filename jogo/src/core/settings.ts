/**
 * Configurações do jogador (tela Configurações), salvas no localStorage.
 * O resto do jogo lê daqui e se inscreve com `aoMudar` para reagir a mudanças.
 * Se o navegador bloquear o localStorage (aba anônima, site sem permissão),
 * tudo continua funcionando, só não fica salvo.
 */

export type Qualidade = 'baixa' | 'media' | 'alta';

export interface Settings {
  /** Volumes de 0 a 100. */
  volumeGeral: number;
  volumeMusica: number;
  volumeEfeitos: number;
  volumeVozes: number;
  /** Sensibilidade da mira, de 1 a 100 (50 = padrão do config.ts). */
  sensibilidade: number;
  inverterY: boolean;
  /** Campo de visão em graus. */
  fov: number;
  qualidade: Qualidade;
  legendas: boolean;
  telaCheia: boolean;
  tremorDeTela: boolean;
}

/** Padrões da nota de wireframes (seção 3). */
export const PADRAO: Readonly<Settings> = {
  volumeGeral: 80,
  volumeMusica: 60,
  volumeEfeitos: 80,
  volumeVozes: 100,
  sensibilidade: 50,
  inverterY: false,
  fov: 75,
  qualidade: 'alta',
  legendas: true,
  telaCheia: false,
  tremorDeTela: true,
};

/** Limites dos campos numéricos (a tela usa os mesmos). */
export const LIMITES: Partial<Record<keyof Settings, { min: number; max: number; passo: number }>> = {
  volumeGeral: { min: 0, max: 100, passo: 5 },
  volumeMusica: { min: 0, max: 100, passo: 5 },
  volumeEfeitos: { min: 0, max: 100, passo: 5 },
  volumeVozes: { min: 0, max: 100, passo: 5 },
  sensibilidade: { min: 1, max: 100, passo: 1 },
  fov: { min: 60, max: 100, passo: 1 },
};

const QUALIDADES: Qualidade[] = ['baixa', 'media', 'alta'];
const CHAVE = 'elHeroStorys.settings.v1';

export type OuvinteSettings = (valores: Readonly<Settings>, mudou: keyof Settings | null) => void;

class GerenteSettings {
  private atuais: Settings = { ...PADRAO };
  private ouvintes = new Set<OuvinteSettings>();

  constructor() {
    this.carregar();
  }

  get valores(): Readonly<Settings> {
    return this.atuais;
  }

  obter<K extends keyof Settings>(chave: K): Settings[K] {
    return this.atuais[chave];
  }

  definir<K extends keyof Settings>(chave: K, valor: Settings[K]): void {
    const limpo = this.validar(chave, valor);
    if (limpo === undefined || this.atuais[chave] === limpo) return;
    this.atuais[chave] = limpo;
    this.salvar();
    this.emitir(chave);
  }

  restaurarPadrao(): void {
    this.atuais = { ...PADRAO };
    this.salvar();
    this.emitir(null);
  }

  /**
   * Avisa a cada mudança (`mudou` = chave alterada, ou null se mudou tudo).
   * Por padrão já chama uma vez com os valores atuais. Retorna a função para cancelar.
   */
  aoMudar(ouvinte: OuvinteSettings, chamarAgora = true): () => void {
    this.ouvintes.add(ouvinte);
    if (chamarAgora) ouvinte(this.atuais, null);
    return () => this.ouvintes.delete(ouvinte);
  }

  private emitir(chave: keyof Settings | null): void {
    for (const o of this.ouvintes) o(this.atuais, chave);
  }

  /** Devolve o valor corrigido, ou undefined se o tipo estiver errado. */
  private validar<K extends keyof Settings>(chave: K, valor: unknown): Settings[K] | undefined {
    const padrao = PADRAO[chave];
    if (typeof valor !== typeof padrao) return undefined;
    if (typeof valor === 'number') {
      if (!Number.isFinite(valor)) return undefined;
      const lim = LIMITES[chave];
      return (lim ? Math.min(lim.max, Math.max(lim.min, valor)) : valor) as Settings[K];
    }
    if (chave === 'qualidade' && !QUALIDADES.includes(valor as Qualidade)) return undefined;
    return valor as Settings[K];
  }

  private carregar(): void {
    try {
      const texto = localStorage.getItem(CHAVE);
      if (!texto) return;
      const salvo = JSON.parse(texto) as Record<string, unknown>;
      for (const chave of Object.keys(PADRAO) as (keyof Settings)[]) {
        const v = this.validar(chave, salvo[chave]);
        if (v !== undefined) (this.atuais as unknown as Record<string, unknown>)[chave] = v;
      }
    } catch (erro) {
      console.warn('[settings] Não deu para ler as configurações salvas.', erro);
    }
  }

  private salvar(): void {
    try {
      localStorage.setItem(CHAVE, JSON.stringify(this.atuais));
    } catch (erro) {
      console.warn('[settings] Não deu para salvar as configurações.', erro);
    }
  }
}

export const settings = new GerenteSettings();
