import {
  STAT_KEYS,
  type ForcaModo,
  type Natureza,
  type Stats,
} from "./models";
import { notaIv } from "./calc";
import { ehNatureza } from "./naturezas";
import { especiePorNome } from "../data/species";
import type { Especie } from "./models";

const EV_MAX_STAT = 252;
const EV_MAX_TOTAL = 510;

export interface PokemonImportado {
  /** Chave única para listas (origem + índice). */
  key: string;
  origem: "equipe" | "pc";
  indice: number;
  especie: Especie;
  nivelOriginal: number;
  ivs: Stats;
  evs: Stats;
  natureza: Natureza;
  shiny: boolean;
  itemHpPct: number;
  vidaX: number;
  forcaModo: ForcaModo;
  forcaManual: number;
  ivPct: number;
}

export interface ResultadoImportacaoSave {
  ok: boolean;
  mons: PokemonImportado[];
  ignorados: number;
  erro?: string;
}

const ehRegistro = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const numero = (v: unknown, padrao = 0): number => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : padrao;
};

const limitar = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
const duasCasas = (n: number): number => Math.round(n * 100) / 100;

function lerIvs(bruto: unknown): Stats {
  const obj = ehRegistro(bruto) ? bruto : {};
  const saida = {} as Stats;
  for (const stat of STAT_KEYS) {
    saida[stat] = limitar(Math.floor(numero(obj[stat], 0)), 0, 31);
  }
  return saida;
}

function lerEvs(bruto: unknown): Stats {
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

/**
 * Lê o JSON do save do jogo (objeto com `equipe`/`pc`, como em
 * localStorage["pokeidle.<id>"], ou o texto JSON) e devolve os pokémons
 * normalizados para adicionar ao Versus.
 */
export function parseGameSave(entrada: unknown): ResultadoImportacaoSave {
  let bruto: unknown = entrada;
  if (typeof bruto === "string") {
    const texto = bruto.trim();
    if (!texto) {
      return { ok: false, mons: [], ignorados: 0, erro: "Cole o JSON do save do jogo ou abra o arquivo." };
    }
    try {
      bruto = JSON.parse(texto);
    } catch {
      return { ok: false, mons: [], ignorados: 0, erro: "O texto não é um JSON válido." };
    }
  }
  if (!ehRegistro(bruto)) {
    return { ok: false, mons: [], ignorados: 0, erro: "O conteúdo não parece um save do PokeTrue." };
  }
  const temEquipe = Array.isArray(bruto["equipe"]);
  const temPc = Array.isArray(bruto["pc"]);
  if (!temEquipe && !temPc) {
    return {
      ok: false,
      mons: [],
      ignorados: 0,
      erro: 'Save sem as listas "equipe" e "pc". Use o JSON de localStorage["pokeidle.<id>"].',
    };
  }

  const mons: PokemonImportado[] = [];
  let ignorados = 0;

  const listas: Array<["equipe" | "pc", unknown]> = [
    ["equipe", bruto["equipe"]],
    ["pc", bruto["pc"]],
  ];

  for (const [origem, lista] of listas) {
    if (!Array.isArray(lista)) continue;
    lista.forEach((item, indice) => {
      if (!ehRegistro(item)) {
        ignorados++;
        return;
      }
      const nome = typeof item["nome"] === "string" ? item["nome"] : "";
      const especie = especiePorNome(nome);
      if (!especie) {
        ignorados++;
        return;
      }

      const ivs = lerIvs(item["ivs"]);
      const evs = lerEvs(item["evs"]);
      const naturezaBruta = item["natureza"];
      const natureza: Natureza = ehNatureza(naturezaBruta) ? naturezaBruta : "Hardy";
      const shiny = item["shiny"] === true;
      const held = ehRegistro(item["held"]) ? item["held"] : null;
      const itemHpPct =
        held && held["tipo"] === "x_vitality"
          ? duasCasas(limitar(numero(held["pct"], 0) * 100, 0, 100))
          : 0;
      const vidaX = duasCasas(Math.max(1, numero(item["vidaX"], 1)));

      // Caso raro: boss não-shiny marcado como "semRaridade" no save não recebe o +40%.
      let forcaModo: ForcaModo = "auto";
      let forcaManual = 1;
      if (!shiny && especie.boss && item["semRaridade"] === true) {
        forcaModo = "manual";
        forcaManual = 1;
      }

      mons.push({
        key: `${origem}-${indice}-${especie.name}`,
        origem,
        indice,
        especie,
        nivelOriginal: Math.max(1, Math.floor(numero(item["nivel"], 1))),
        ivs,
        evs,
        natureza,
        shiny,
        itemHpPct,
        vidaX,
        forcaModo,
        forcaManual,
        ivPct: notaIv(ivs),
      });
    });
  }

  return { ok: true, mons, ignorados };
}

/** Ordena por origem (time primeiro) e depois pelo nome exibido. */
export function ordenarImportados(mons: PokemonImportado[]): PokemonImportado[] {
  const peso = (o: PokemonImportado["origem"]) => (o === "equipe" ? 0 : 1);
  return [...mons].sort((a, b) => {
    if (peso(a.origem) !== peso(b.origem)) return peso(a.origem) - peso(b.origem);
    return a.indice - b.indice;
  });
}
