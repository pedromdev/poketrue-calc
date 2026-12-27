import { describe, expect, it } from "vitest";
import {
  cardVazio,
  estadoPadrao,
  sanitizarEstado,
  sanitizarEvs,
  sanitizarIvs,
} from "./versus-state";

describe("sanitização de estado do Versus", () => {
  it("estado padrão tem nível 100, dois cards vazios e IVs 31", () => {
    const e = estadoPadrao();
    expect(e.level).toBe(100);
    expect(e.cards).toHaveLength(2);
    expect(e.cards[0].ivs).toEqual({ hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 });
    expect(e.cards[0].natureza).toBe("Hardy");
    expect(e.cards[0].evs).toEqual({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
  });

  it("sanitiza IVs (0–31) e EVs (0–252 por stat, 510 total)", () => {
    expect(sanitizarIvs({ hp: 99, atk: -3, def: "x", spa: 12.6 })).toEqual({
      hp: 31,
      atk: 0,
      def: 31,
      spa: 13,
      spd: 31,
      spe: 31,
    });
    expect(sanitizarEvs({ hp: 400, atk: 300, def: 300, spa: 9.876, spd: 0, spe: 0 })).toEqual({
      hp: 252,
      atk: 252,
      def: 6,
      spa: 0,
      spd: 0,
      spe: 0,
    });
  });

  it("importa um export válido, regenera ids e aplica a trava global de IVs", () => {
    const exportado = {
      tipo: "poketrue-calc-versus",
      version: 1,
      level: 50,
      ivLock: true,
      globalIvs: { hp: 10, atk: 20, def: 30, spa: 31, spd: 31, spe: 31 },
      cards: [
        { species: "Staryu", natureza: "Modest", shiny: true, ivs: { hp: 1, atk: 1, def: 1, spa: 1, spd: 1, spe: 1 }, evs: {}, itemHpPct: 10, vidaX: 1, forcaModo: "auto", forcaManual: 1 },
        { species: "Typhlosion", natureza: "Adamant" },
      ],
    };
    const r = sanitizarEstado(exportado);
    expect(r.ok).toBe(true);
    const state = r.state!;
    expect(state.level).toBe(50);
    expect(state.ivLock).toBe(true);
    expect(state.cards).toHaveLength(2);
    expect(state.cards[0].id).toBe("p1");
    expect(state.cards[1].id).toBe("p2");
    // Com trava ligada, todos usam os IVs globais.
    expect(state.cards[0].ivs).toEqual(exportado.globalIvs);
    expect(state.cards[1].ivs).toEqual(exportado.globalIvs);
    expect(state.cards[0].itemHpPct).toBe(10);
    // Campos ausentes caem nos padrões.
    expect(state.cards[1].shiny).toBe(false);
    expect(state.cards[1].evs).toEqual({ hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
    expect(state.nextId).toBe(3);
  });

  it("ignora espécies desconhecidas e avisa", () => {
    const r = sanitizarEstado({
      cards: [{ species: "Pikachu" }, { species: "NaoExiste" }],
    });
    expect(r.ok).toBe(true);
    expect(r.state!.cards).toHaveLength(2);
    expect(r.state!.cards[0].species).toBe("Pikachu");
    expect(r.state!.cards[1].species).toBeNull();
    expect(r.avisos.join(" ")).toMatch(/NaoExiste/);
  });

  it("rejeita formatos inválidos com mensagem amigável", () => {
    expect(sanitizarEstado("{quebrado").ok).toBe(false);
    expect(sanitizarEstado({}).erro).toMatch(/cards/);
    expect(sanitizarEstado({ tipo: "outra-coisa", cards: [] }).erro).toMatch(/não é um Versus/);
    expect(sanitizarEstado("   ").ok).toBe(false);
  });

  it("cardVazio usa os IVs informados e natureza neutra", () => {
    const c = cardVazio("x1", { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 });
    expect(c.species).toBeNull();
    expect(c.natureza).toBe("Hardy");
    expect(c.ivs.hp).toBe(0);
    expect(c.forcaModo).toBe("auto");
  });
});
