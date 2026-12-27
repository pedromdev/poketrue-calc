import { describe, expect, it } from "vitest";
import {
  BONUS_TIER_SHINY,
  calcularAtributos,
  calcularHp,
  calcularStat,
  forcaAutomatica,
  notaIv,
  qualidade,
  statsComValor,
} from "./calc";
import { fatorNatureza } from "./naturezas";
import { especiePorNome } from "../data/species";
import type { EntradaCalculo, Especie, Stats } from "./models";

function especie(nome: string): Especie {
  const e = especiePorNome(nome);
  if (!e) throw new Error(`Espécie ausente na base: ${nome}`);
  return e;
}

function evsZerados(): Stats {
  return { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
}

function calcular(
  nome: string,
  nivel: number,
  ivs: Stats,
  natureza: EntradaCalculo["natureza"],
  extras: Partial<EntradaCalculo> = {},
) {
  return calcularAtributos({
    especie: especie(nome),
    nivel,
    ivs,
    evs: evsZerados(),
    natureza,
    shiny: false,
    itemHpPct: 0,
    vidaX: 1,
    forcaModo: "auto",
    forcaManual: 1,
    ...extras,
  });
}

describe("fórmulas de atributos (batalha.js)", () => {
  it("reproduz exatamente os stats salvos do Typhlosion (Nv 345, Adamant)", () => {
    const ivs: Stats = { hp: 31, atk: 31, def: 26, spa: 31, spd: 21, spe: 29 };
    const r = calcular("Typhlosion", 345, ivs, "Adamant");
    expect(r.hpMax).toBe(7284);
    expect(r.atk).toBe(995);
    expect(r.def).toBe(812);
    expect(r.spa).toBe(969);
    expect(r.spd).toBe(808);
    expect(r.spe).toBe(995);
    expect(r.ivPct).toBe(91);
    expect(r.forca).toBe(1);
  });

  it("reproduz exatamente os stats salvos do Gengar (Nv 392, Naughty, não-shiny)", () => {
    const ivs: Stats = { hp: 23, atk: 31, def: 31, spa: 24, spd: 24, spe: 23 };
    const r = calcular("Gengar", 392, ivs, "Naughty");
    expect(r.hpMax).toBe(6852);
    expect(r.atk).toBe(966);
    expect(r.def).toBe(839);
    expect(r.spa).toBe(1306);
    expect(r.spd).toBe(787);
    expect(r.spe).toBe(1137);
    expect(r.ivPct).toBe(84);
    // Gengar tem tier.n "2" em tiers.json, mas o bônus de tier só vale para shiny.
    expect(r.forca).toBe(1);
  });

  it("reproduz exatamente os stats salvos do Slugma (Nv 82, Modest)", () => {
    const ivs: Stats = { hp: 29, atk: 29, def: 28, spa: 21, spd: 28, spe: 23 };
    const r = calcular("Slugma", 82, ivs, "Modest");
    expect(r.hpMax).toBe(1368);
    expect(r.atk).toBe(126);
    expect(r.def).toBe(139);
    expect(r.spa).toBe(188);
    expect(r.spd).toBe(139);
    expect(r.spe).toBe(94);
  });

  it("aplica o bônus shiny do tier (Staryu shiny tier 4 = +10%) sem afetar Speed", () => {
    const ivs: Stats = { hp: 17, atk: 25, def: 30, spa: 17, spd: 17, spe: 31 };
    const r = calcular("Staryu", 82, ivs, "Modest", { shiny: true });
    expect(r.forca).toBeCloseTo(1.1, 10);
    expect(r.hpMax).toBe(1208);
    expect(r.atk).toBe(139);
    expect(r.def).toBe(186);
    expect(r.spa).toBe(195);
    expect(r.spd).toBe(151);
    expect(r.spe).toBe(220);
    expect(r.ivPct).toBe(74);
  });

  it("bate o caso sintético Pikachu Nv 50, IVs 31, natureza neutra", () => {
    const r = calcular("Pikachu", 50, statsComValor(31), "Hardy");
    expect(r.hpMax).toBe(846);
    expect(r.atk).toBe(106);
    expect(r.def).toBe(91);
    expect(r.spa).toBe(101);
    expect(r.spd).toBe(101);
    expect(r.spe).toBe(141);
  });

  it("usa as constantes do jogo (IV peso 3, EV/3, HP x6)", () => {
    // base 100, iv 31, ev 0, nível 100 → floor((200+93)*1)+100+10 = 403 → *6 = 2418
    expect(calcularHp(100, 31, 0, 100)).toBe(2418);
    // mesma base com ev 84 (floor 84/3 = 28): floor((200+93+28)) + 110 = 431 → *6 = 2586
    expect(calcularHp(100, 31, 84, 100)).toBe(2586);
    // stat: floor(293)+5 = 298 neutro; Adamant em atk: floor(298*1.1)=327
    expect(calcularStat(100, 31, 0, 100, "Hardy", "atk")).toBe(298);
    expect(calcularStat(100, 31, 0, 100, "Adamant", "atk")).toBe(327);
    expect(calcularStat(100, 31, 0, 100, "Adamant", "spa")).toBe(268); // floor(298*0.9)
  });

  it("aplica item x_vitality, vidaX e força manual como em aplicarStats", () => {
    const base = calcular("Pikachu", 50, statsComValor(31), "Hardy");
    expect(base.hpMax).toBe(846);

    const comItem = calcular("Pikachu", 50, statsComValor(31), "Hardy", { itemHpPct: 10 });
    expect(comItem.hpMax).toBe(931); // round(846 * 1.1)

    const comVidaX = calcular("Pikachu", 50, statsComValor(31), "Hardy", { vidaX: 1.5 });
    expect(comVidaX.hpMax).toBe(1269); // round(846 * 1.5)

    const ambos = calcular("Pikachu", 50, statsComValor(31), "Hardy", { itemHpPct: 10, vidaX: 1.5 });
    expect(ambos.hpMax).toBe(1397); // round(round(846 * 1.1) * 1.5)

    const manual = calcular("Typhlosion", 345, { hp: 31, atk: 31, def: 26, spa: 31, spd: 21, spe: 29 }, "Adamant", {
      forcaModo: "manual",
      forcaManual: 2,
    });
    expect(manual.hpMax).toBe(14568);
    expect(manual.atk).toBe(1990);
    expect(manual.spe).toBe(995); // Speed não recebe força
  });

  it("força automática: shiny pelo tier, boss +40% quando não-shiny", () => {
    expect(forcaAutomatica(especie("Staryu"), true)).toBeCloseTo(1.1, 10);
    expect(forcaAutomatica(especie("Gengar"), true)).toBeCloseTo(1 + BONUS_TIER_SHINY["1B"], 10);
    expect(forcaAutomatica(especie("Gengar"), false)).toBe(1);
    expect(forcaAutomatica(especie("Salamence"), false)).toBeCloseTo(1.4, 10);
    expect(forcaAutomatica(especie("Pikachu"), false)).toBe(1);
  });
});

describe("nota de IV, qualidade e naturezas", () => {
  it("notaIv é a média dos 6 IVs arredondada", () => {
    expect(notaIv(statsComValor(31))).toBe(100);
    expect(notaIv(statsComValor(0))).toBe(0);
    expect(notaIv({ hp: 17, atk: 25, def: 30, spa: 17, spd: 17, spe: 31 })).toBe(74);
  });

  it("faixas de qualidade seguem BANDAS_QUALIDADE (pct < ivAte)", () => {
    expect(qualidade(0).nome).toBe("Fraco");
    expect(qualidade(39).nome).toBe("Fraco");
    expect(qualidade(40).nome).toBe("Comum");
    expect(qualidade(53).nome).toBe("Incomum");
    expect(qualidade(61).nome).toBe("Raro");
    expect(qualidade(69).nome).toBe("Épico");
    expect(qualidade(80).nome).toBe("Lendário");
    expect(qualidade(90).nome).toBe("Divino");
    expect(qualidade(100).nome).toBe("Divino");
  });

  it("fatorNatureza: 1.1 sobe, 0.9 desce, 1 nos demais e neutras", () => {
    expect(fatorNatureza("Adamant", "atk")).toBe(1.1);
    expect(fatorNatureza("Adamant", "spa")).toBe(0.9);
    expect(fatorNatureza("Adamant", "spe")).toBe(1);
    expect(fatorNatureza("Hardy", "atk")).toBe(1);
    expect(fatorNatureza("Modest", "spa")).toBe(1.1);
    expect(fatorNatureza("Modest", "atk")).toBe(0.9);
  });
});
