import { describe, expect, it } from "vitest";
import { parseGameSave } from "./game-save";

const staryuSalvo = {
  nome: "Staryu",
  nivel: 82,
  ivs: { hp: 17, atk: 25, def: 30, spa: 17, spd: 17, spe: 31 },
  evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  natureza: "Modest",
  shiny: true,
  held: null,
  vidaX: 1,
};

describe("parseGameSave", () => {
  it("lê equipe e pc, ignorando espécies desconhecidas", () => {
    const save = {
      equipe: [staryuSalvo],
      pc: [
        { nome: "Typhlosion", nivel: 345, ivs: { hp: 31, atk: 31, def: 26, spa: 31, spd: 21, spe: 29 }, natureza: "Adamant", shiny: false },
        { nome: "PokemonInexistente", nivel: 5 },
      ],
    };
    const r = parseGameSave(save);
    expect(r.ok).toBe(true);
    expect(r.ignorados).toBe(1);
    expect(r.mons).toHaveLength(2);
    const staryu = r.mons[0];
    expect(staryu.especie.name).toBe("Staryu");
    expect(staryu.origem).toBe("equipe");
    expect(staryu.nivelOriginal).toBe(82);
    expect(staryu.shiny).toBe(true);
    expect(staryu.natureza).toBe("Modest");
    expect(staryu.ivs).toEqual({ hp: 17, atk: 25, def: 30, spa: 17, spd: 17, spe: 31 });
    expect(staryu.evs).toEqual({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
    expect(staryu.ivPct).toBe(74);
    expect(staryu.forcaModo).toBe("auto");
    expect(r.mons[1].origem).toBe("pc");
    expect(r.mons[1].natureza).toBe("Adamant");
  });

  it("aceita string JSON (conteúdo do localStorage)", () => {
    const r = parseGameSave(JSON.stringify({ equipe: [staryuSalvo] }));
    expect(r.ok).toBe(true);
    expect(r.mons).toHaveLength(1);
  });

  it("converte held x_vitality em % de HP e ignora outros helds", () => {
    const r = parseGameSave({
      equipe: [
        { ...staryuSalvo, held: { tipo: "x_vitality", tier: 2, pct: 0.15 } },
        { ...staryuSalvo, nome: "Gengar", held: { tipo: "x_lucky", tier: 2, pct: 0.1 } },
      ],
    });
    expect(r.ok).toBe(true);
    expect(r.mons[0].itemHpPct).toBe(15);
    expect(r.mons[1].itemHpPct).toBe(0);
  });

  it("limita EVs (0–252 por stat, 510 no total), IVs (0–31) e valida natureza", () => {
    const r = parseGameSave({
      equipe: [
        {
          ...staryuSalvo,
          ivs: { hp: 99, atk: -5, def: 12.7, spa: "abc", spd: null, spe: 31 },
          evs: { hp: 300, atk: 300, def: 300, spa: 10, spd: 0, spe: 0 },
          natureza: "NaoExiste",
        },
      ],
    });
    expect(r.ok).toBe(true);
    const m = r.mons[0];
    expect(m.ivs).toEqual({ hp: 31, atk: 0, def: 12, spa: 0, spd: 0, spe: 31 });
    expect(m.evs).toEqual({ hp: 252, atk: 252, def: 6, spa: 0, spd: 0, spe: 0 });
    expect(m.natureza).toBe("Hardy");
  });

  it("boss não-shiny com semRaridade=true vira força manual 1", () => {
    const r = parseGameSave({
      equipe: [
        { nome: "Salamence", nivel: 100, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, natureza: "Hardy", shiny: false, semRaridade: true },
      ],
    });
    expect(r.ok).toBe(true);
    expect(r.mons[0].especie.boss).toBe(true);
    expect(r.mons[0].forcaModo).toBe("manual");
    expect(r.mons[0].forcaManual).toBe(1);
  });

  it("retorna erros amigáveis para entradas inválidas", () => {
    expect(parseGameSave("").ok).toBe(false);
    expect(parseGameSave("{oops").erro).toMatch(/JSON válido/);
    expect(parseGameSave({ foo: 1 }).erro).toMatch(/equipe/);
    expect(parseGameSave("[1,2,3]").ok).toBe(false);
  });
});
