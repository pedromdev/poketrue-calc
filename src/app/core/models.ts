/** Chaves dos seis atributos, na ordem usada pelo jogo. */
export const STAT_KEYS = ["hp", "atk", "def", "spa", "spd", "spe"] as const;

export type StatKey = (typeof STAT_KEYS)[number];

export type Stats = Record<StatKey, number>;

export const STAT_LABELS: Record<StatKey, string> = {
  hp: "HP",
  atk: "Atk",
  def: "Def",
  spa: "SpA",
  spd: "SpD",
  spe: "Spe",
};

export const STAT_NOMES: Record<StatKey, string> = {
  hp: "HP",
  atk: "Ataque",
  def: "Defesa",
  spa: "Ataque Especial",
  spd: "Defesa Especial",
  spe: "Velocidade",
};

export type Natureza =
  | "Hardy"
  | "Lonely"
  | "Brave"
  | "Adamant"
  | "Naughty"
  | "Bold"
  | "Docile"
  | "Relaxed"
  | "Impish"
  | "Lax"
  | "Timid"
  | "Hasty"
  | "Serious"
  | "Jolly"
  | "Naive"
  | "Modest"
  | "Mild"
  | "Quiet"
  | "Bashful"
  | "Rash"
  | "Calm"
  | "Gentle"
  | "Sassy"
  | "Careful"
  | "Quirky";

export type TierKey = "4" | "3" | "2" | "1C" | "1H" | "1B" | "1A";

export interface Especie {
  name: string;
  num: number;
  types: string[];
  base: Stats;
  baseTotal: number;
  evYield: Partial<Stats> | null;
  legendary: boolean;
  boss: boolean;
  tier: { s: TierKey | null; n: TierKey | null } | null;
}

export interface SpeciesData {
  source: string;
  generatedAt: string;
  count: number;
  species: Especie[];
}

export interface QualityBand {
  nome: string;
  cor: string;
  ivAte: number;
  aura?: boolean;
}

export type ForcaModo = "auto" | "manual";

export interface VersusCard {
  id: string;
  /** Nome da espécie (chave em species.data) ou null enquanto não escolhida. */
  species: string | null;
  ivs: Stats;
  natureza: Natureza;
  shiny: boolean;
  evs: Stats;
  /** Bônus de HP do item x_vitality, em porcentagem (0–100). */
  itemHpPct: number;
  /** Multiplicador de HP (vidaX), >= 1. */
  vidaX: number;
  forcaModo: ForcaModo;
  forcaManual: number;
}

export interface EntradaCalculo {
  especie: Especie;
  nivel: number;
  ivs: Stats;
  evs: Stats;
  natureza: Natureza;
  shiny: boolean;
  itemHpPct: number;
  vidaX: number;
  forcaModo: ForcaModo;
  forcaManual: number;
}

export interface ResultadoCalculo {
  hpMax: number;
  atk: number;
  def: number;
  spa: number;
  spd: number;
  spe: number;
  total: number;
  ivPct: number;
  qualidade: QualityBand;
  forca: number;
  fatorHpItem: number;
}

export interface CardCalculado {
  card: VersusCard;
  especie: Especie;
  resultado: ResultadoCalculo;
}
