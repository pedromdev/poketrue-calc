import { STAT_LABELS, type Natureza, type StatKey } from "./models";

/**
 * Tabela de naturezas do jogo (batalha.js, NATUREZAS).
 * Cada entrada é [atributo que sobe (×1.1), atributo que desce (×0.9)].
 * Lista vazia = natureza neutra.
 */
export const NATUREZAS = {
  Hardy: [],
  Lonely: ["atk", "def"],
  Brave: ["atk", "spe"],
  Adamant: ["atk", "spa"],
  Naughty: ["atk", "spd"],
  Bold: ["def", "atk"],
  Docile: [],
  Relaxed: ["def", "spe"],
  Impish: ["def", "spa"],
  Lax: ["def", "spd"],
  Timid: ["spe", "atk"],
  Hasty: ["spe", "def"],
  Serious: [],
  Jolly: ["spe", "spa"],
  Naive: ["spe", "spd"],
  Modest: ["spa", "atk"],
  Mild: ["spa", "def"],
  Quiet: ["spa", "spe"],
  Bashful: [],
  Rash: ["spa", "spd"],
  Calm: ["spd", "atk"],
  Gentle: ["spd", "def"],
  Sassy: ["spd", "spe"],
  Careful: ["spd", "spa"],
  Quirky: [],
} as const satisfies Record<Natureza, readonly [] | readonly [StatKey, StatKey]>;

export const LISTA_NATUREZAS: readonly Natureza[] = Object.keys(NATUREZAS) as Natureza[];

/** Mesma regra de batalha.js: 1.1 para o atributo que sobe, 0.9 para o que desce, 1 nos demais. */
export function fatorNatureza(natureza: Natureza, stat: StatKey): number {
  const par = NATUREZAS[natureza];
  if (par.length === 0) return 1;
  if (par[0] === stat) return 1.1;
  if (par[1] === stat) return 0.9;
  return 1;
}

/** Texto curto para a UI, ex.: "Adamant (+Atk / −SpA)" ou "Hardy (neutra)". */
export function descreverNatureza(natureza: Natureza): string {
  const par = NATUREZAS[natureza];
  if (par.length === 0) return `${natureza} (neutra)`;
  return `${natureza} (+${STAT_LABELS[par[0]]} / −${STAT_LABELS[par[1]]})`;
}

export function efeitoNatureza(natureza: Natureza): string {
  const par = NATUREZAS[natureza];
  if (par.length === 0) return "Neutra";
  return `+${STAT_LABELS[par[0]]} · −${STAT_LABELS[par[1]]}`;
}

export function ehNatureza(valor: unknown): valor is Natureza {
  return typeof valor === "string" && (LISTA_NATUREZAS as readonly string[]).includes(valor);
}

const normalizar = (texto: string): string =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * Busca de natureza para o combobox: aceita nome parcial ("ada"), efeito
 * ("atk", "spa", "+spe") ou "neutra". Sem termo devolve as 25 naturezas.
 */
export function buscarNaturezas(termo: string): Natureza[] {
  const q = normalizar(termo);
  if (!q) return [...LISTA_NATUREZAS];
  return LISTA_NATUREZAS.filter(
    (n) =>
      normalizar(n).includes(q) ||
      normalizar(descreverNatureza(n)).includes(q) ||
      normalizar(efeitoNatureza(n)).includes(q),
  );
}
