import {
  STAT_KEYS,
  type ForcaModo,
  type Natureza,
  type Stats,
  type VersusCard,
} from "../../../core/models";
import {
  clonarStats,
  EV_MAX_STAT,
  EV_MAX_TOTAL,
  IV_MAX,
  statsComValor,
} from "../../../core/calc";
import { ehNatureza } from "../../../core/naturezas";
import { especiePorNome } from "../../../data/species";

export const STORAGE_KEY = "poketrue-calc.state.v1";
export const EXPORT_TIPO = "poketrue-calc-versus";
export const EXPORT_VERSION = 1;
export const NIVEL_MIN = 1;
export const NIVEL_MAX = 9999;
export const MAX_CARDS = 50;

export interface VersusState {
  level: number;
  ivLock: boolean;
  globalIvs: Stats;
  cards: VersusCard[];
  nextId: number;
}

export interface VersusExport {
  tipo: typeof EXPORT_TIPO;
  version: number;
  level: number;
  ivLock: boolean;
  globalIvs: Stats;
  cards: Array<Omit<VersusCard, "id">>;
}

export interface ResultadoSanitizacao {
  ok: boolean;
  state?: VersusState;
  erro?: string;
  avisos: string[];
}

const ehRegistro = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const numero = (v: unknown, padrao = 0): number => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : padrao;
};

export const limitar = (n: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, n));

export const duasCasas = (n: number): number => Math.round(n * 100) / 100;

export function sanitizarIvs(bruto: unknown, padrao = 31): Stats {
  const obj = ehRegistro(bruto) ? bruto : {};
  const saida = {} as Stats;
  for (const stat of STAT_KEYS) {
    const valor = obj[stat] === undefined ? padrao : numero(obj[stat], padrao);
    saida[stat] = limitar(Math.round(valor), 0, IV_MAX);
  }
  return saida;
}

export function sanitizarEvs(bruto: unknown): Stats {
  const obj = ehRegistro(bruto) ? bruto : {};
  const saida = {} as Stats;
  let total = 0;
  for (const stat of STAT_KEYS) {
    const pedido = duasCasas(limitar(numero(obj[stat], 0), 0, EV_MAX_STAT));
    const cabe = Math.max(0, Math.min(pedido, EV_MAX_TOTAL - total));
    saida[stat] = cabe;
    total += cabe;
  }
  return saida;
}

export function cardVazio(id: string, ivs: Stats = statsComValor(31)): VersusCard {
  return {
    id,
    species: null,
    ivs: clonarStats(ivs),
    natureza: "Hardy",
    shiny: false,
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    itemHpPct: 0,
    vidaX: 1,
    forcaModo: "auto",
    forcaManual: 1,
  };
}

export function estadoPadrao(): VersusState {
  return {
    level: 100,
    ivLock: false,
    globalIvs: statsComValor(31),
    cards: [cardVazio("p1"), cardVazio("p2")],
    nextId: 3,
  };
}

function sanitizarCard(
  raw: Record<string, unknown>,
  id: string,
  desconhecidas: Set<string>,
): VersusCard {
  const nomeBruto = typeof raw["species"] === "string" ? raw["species"] : null;
  let species: string | null = null;
  if (nomeBruto) {
    if (especiePorNome(nomeBruto)) species = nomeBruto;
    else desconhecidas.add(nomeBruto);
  }
  const naturezaBruta = raw["natureza"];
  const natureza: Natureza = ehNatureza(naturezaBruta) ? naturezaBruta : "Hardy";
  const forcaModo: ForcaModo = raw["forcaModo"] === "manual" ? "manual" : "auto";

  return {
    id,
    species,
    ivs: sanitizarIvs(raw["ivs"], 31),
    natureza,
    shiny: raw["shiny"] === true,
    evs: sanitizarEvs(raw["evs"]),
    itemHpPct: duasCasas(limitar(numero(raw["itemHpPct"], 0), 0, 100)),
    vidaX: duasCasas(Math.max(1, numero(raw["vidaX"], 1))),
    forcaModo,
    forcaManual: duasCasas(limitar(numero(raw["forcaManual"], 1), 0, 10)),
  };
}

/**
 * Valida uma exportação do Versus (ou o estado salvo no localStorage) e
 * devolve um estado seguro para o store. Nunca lança.
 */
export function sanitizarEstado(bruto: unknown): ResultadoSanitizacao {
  let obj: unknown = bruto;
  if (typeof obj === "string") {
    const texto = obj.trim();
    if (!texto) return { ok: false, erro: "Conteúdo vazio.", avisos: [] };
    try {
      obj = JSON.parse(texto);
    } catch {
      return { ok: false, erro: "O texto não é um JSON válido.", avisos: [] };
    }
  }
  if (!ehRegistro(obj)) {
    return { ok: false, erro: "Formato inválido: esperado um objeto JSON.", avisos: [] };
  }
  const tipo = obj["tipo"];
  if (tipo !== undefined && tipo !== EXPORT_TIPO) {
    return {
      ok: false,
      erro: "Este arquivo não é um Versus exportado pelo PokeTrue Calc.",
      avisos: [],
    };
  }
  const cardsRaw = obj["cards"];
  if (!Array.isArray(cardsRaw)) {
    return {
      ok: false,
      erro: 'Formato inválido: a lista "cards" não foi encontrada.',
      avisos: [],
    };
  }

  const avisos: string[] = [];
  const level = limitar(Math.round(numero(obj["level"], 100)), NIVEL_MIN, NIVEL_MAX);
  const ivLock = obj["ivLock"] === true;
  const globalIvs = sanitizarIvs(obj["globalIvs"], 31);

  const desconhecidas = new Set<string>();
  const cards: VersusCard[] = [];
  let nextId = 1;
  for (const raw of cardsRaw.slice(0, MAX_CARDS)) {
    if (!ehRegistro(raw)) continue;
    cards.push(sanitizarCard(raw, `p${nextId++}`, desconhecidas));
  }
  if (cardsRaw.length > MAX_CARDS) {
    avisos.push(`Limite de ${MAX_CARDS} cartões: os excedentes foram ignorados.`);
  }
  if (desconhecidas.size > 0) {
    avisos.push(`Espécies fora da base foram ignoradas: ${[...desconhecidas].join(", ")}.`);
  }
  if (ivLock) {
    for (const card of cards) card.ivs = clonarStats(globalIvs);
  }

  return { ok: true, state: { level, ivLock, globalIvs, cards, nextId }, avisos };
}

/** Estado inicial: lê o localStorage (se existir e for válido) ou usa o padrão. */
export function carregarEstadoInicial(): VersusState {
  if (typeof localStorage === "undefined") return estadoPadrao();
  try {
    const texto = localStorage.getItem(STORAGE_KEY);
    if (!texto) return estadoPadrao();
    const resultado = sanitizarEstado(JSON.parse(texto));
    if (resultado.ok && resultado.state) return resultado.state;
  } catch {
    // estado corrompido: ignora e começa do padrão
  }
  return estadoPadrao();
}
