import { describe, expect, it } from "vitest";
import { LISTA_NATUREZAS, buscarNaturezas } from "./naturezas";

describe("busca de naturezas", () => {
  it("sem termo devolve as 25 naturezas", () => {
    expect(LISTA_NATUREZAS).toHaveLength(25);
    expect(buscarNaturezas("")).toHaveLength(25);
    expect(buscarNaturezas("   ")).toHaveLength(25);
  });

  it("filtra por nome parcial, sem diferenciar maiúsculas", () => {
    expect(buscarNaturezas("ada")).toEqual(["Adamant"]);
    expect(buscarNaturezas("MODEST")).toEqual(["Modest"]);
    expect(buscarNaturezas("jo")).toEqual(["Jolly"]);
  });

  it("filtra por efeito (atributo que sobe ou desce)", () => {
    const comAtk = buscarNaturezas("atk");
    expect(comAtk).toContain("Adamant"); // +Atk
    expect(comAtk).toContain("Lonely"); // +Atk
    expect(comAtk).toContain("Modest"); // −Atk
    expect(comAtk).not.toContain("Hardy");

    const comSpe = buscarNaturezas("spe");
    expect(comSpe).toContain("Timid");
    expect(comSpe).toContain("Jolly");
    expect(comSpe).not.toContain("Modest");
  });

  it("filtra naturezas neutras", () => {
    expect(buscarNaturezas("neutra").sort()).toEqual([
      "Bashful",
      "Docile",
      "Hardy",
      "Quirky",
      "Serious",
    ]);
  });
});
