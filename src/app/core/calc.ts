import {
  STAT_KEYS,
  type EntradaCalculo,
  type Especie,
  type QualityBand,
  type ResultadoCalculo,
  type StatKey,
  type Stats,
  type TierKey,
} from "./models";
import { fatorNatureza } from "./naturezas";

/** Constantes copiadas de batalha.js (PokeTrue). */
export const IV_MAX = 31;
export const PESO_IV = 3;
export const DIVISOR_EV = 3;
export const ESCALA_HP = 6;
export const EV_MAX_STAT = 252;
export const EV_MAX_TOTAL = 510;
export const IV_PISO_SHINY = 12;
export const SHINY_ROLAGENS = 3;
export const BOSS_RARIDADE = 0.4;

export const BONUS_TIER_SHINY: Record<TierKey, number> = {
  "4": 0.1,
  "3": 0.15,
  "2": 0.25,
  "1C": 0.4,
  "1H": 0.45,
  "1B": 0.55,
  "1A": 0.7,
};

/** Mesmas faixas de BANDAS_QUALIDADE em batalha.js. */
export const BANDAS_QUALIDADE: readonly QualityBand[] = [
  { nome: "Fraco", cor: "#8b93a7", ivAte: 40 },
  { nome: "Comum", cor: "#c8cede", ivAte: 53 },
  { nome: "Incomum", cor: "#7fd694", ivAte: 61 },
  { nome: "Raro", cor: "#63b6ef", ivAte: 69 },
  { nome: "Épico", cor: "#b79cf0", ivAte: 80 },
  { nome: "Lendário", cor: "#ffd75e", ivAte: 90 },
  { nome: "Divino", cor: "#ff7a59", ivAte: 101, aura: true },
];

const inteiro = (n: number) => Math.floor(n);

export function statsComValor(valor: number): Stats {
  return { hp: valor, atk: valor, def: valor, spa: valor, spd: valor, spe: valor };
}

export function clonarStats(stats: Stats): Stats {
  return { hp: stats.hp, atk: stats.atk, def: stats.def, spa: stats.spa, spd: stats.spd, spe: stats.spe };
}

export function somaStats(stats: Stats): number {
  return STAT_KEYS.reduce((soma, k) => soma + (+stats[k] || 0), 0);
}

/** Nota de IV exibida no jogo: média dos 6 IVs em porcentagem (0–100). */
export function notaIv(ivs: Stats): number {
  return Math.round((100 * somaStats(ivs)) / (6 * IV_MAX));
}

export function qualidade(pct: number): QualityBand {
  return BANDAS_QUALIDADE.find((b) => pct < b.ivAte) ?? BANDAS_QUALIDADE[BANDAS_QUALIDADE.length - 1];
}

/**
 * Força automática (bonusDeTier em batalha.js):
 * - shiny: 1 + BONUS_TIER_SHINY[tier.s] (tier do shiny vem de assets/tiers.json)
 * - não-shiny de espécie boss: 1 + 0.40
 * - resto: 1
 */
export function forcaAutomatica(especie: Especie, shiny: boolean): number {
  if (shiny) {
    const tier = especie.tier?.s;
    return 1 + (tier ? (BONUS_TIER_SHINY[tier] ?? 0) : 0);
  }
  return especie.boss ? 1 + BOSS_RARIDADE : 1;
}

/** HP máximo antes de itens/vidaX: escala de HP do jogo é 6. */
export function calcularHp(base: number, iv: number, ev: number, nivel: number): number {
  const bruto = inteiro((2 * base + PESO_IV * iv + inteiro(ev / DIVISOR_EV)) * nivel / 100) + nivel + 10;
  return Math.round(bruto * ESCALA_HP);
}

/** Atributo (atk/def/spa/spd/spe) antes de força/arredondamento final. */
export function calcularStat(
  base: number,
  iv: number,
  ev: number,
  nivel: number,
  natureza: EntradaCalculo["natureza"],
  stat: StatKey,
): number {
  const bruto = inteiro((2 * base + PESO_IV * iv + inteiro(ev / DIVISOR_EV)) * nivel / 100) + 5;
  return inteiro(bruto * fatorNatureza(natureza, stat));
}

/** Réplica de aplicarStats() + calcularHp/calcularStat de batalha.js. */
export function calcularAtributos(entrada: EntradaCalculo): ResultadoCalculo {
  const { especie, nivel, ivs, evs, natureza, shiny, vidaX } = entrada;
  const forca = entrada.forcaModo === "manual" ? Math.max(0, entrada.forcaManual) : forcaAutomatica(especie, shiny);
  const fatorHpItem = 1 + Math.max(0, entrada.itemHpPct) / 100;
  const vida = forca * fatorHpItem;

  let hpMax = Math.round(calcularHp(especie.base.hp, ivs.hp, evs.hp, nivel) * vida);
  if (vidaX > 1) hpMax = Math.round(hpMax * vidaX);

  const atk = Math.round(calcularStat(especie.base.atk, ivs.atk, evs.atk, nivel, natureza, "atk") * forca);
  const def = Math.round(calcularStat(especie.base.def, ivs.def, evs.def, nivel, natureza, "def") * forca);
  const spa = Math.round(calcularStat(especie.base.spa, ivs.spa, evs.spa, nivel, natureza, "spa") * forca);
  const spd = Math.round(calcularStat(especie.base.spd, ivs.spd, evs.spd, nivel, natureza, "spd") * forca);
  // Speed NÃO recebe o multiplicador de força (batalha.js, aplicarStats).
  const spe = calcularStat(especie.base.spe, ivs.spe, evs.spe, nivel, natureza, "spe");

  const ivPct = notaIv(ivs);
  return {
    hpMax,
    atk,
    def,
    spa,
    spd,
    spe,
    total: hpMax + atk + def + spa + spd + spe,
    ivPct,
    qualidade: qualidade(ivPct),
    forca,
    fatorHpItem,
  };
}
