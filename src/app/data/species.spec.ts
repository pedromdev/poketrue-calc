import { describe, expect, it } from "vitest";
import { buscarEspecies, especiePorNome, ESPECIES } from "./species";

describe("busca de espécies", () => {
  it("filtra por prefixo enquanto digita e coloca começa-com primeiro", () => {
    expect(buscarEspecies("Pik").map((e) => e.name)).toEqual(["Pikachu"]);
    const pi = buscarEspecies("Pi").map((e) => e.name);
    expect(pi.slice(0, 5)).toEqual(["Pidgey", "Pidgeotto", "Pidgeot", "Pikachu", "Pinsir"]);
    expect(pi).not.toContain("Bulbasaur");
  });

  it("busca por número da Pokédex antes dos demais", () => {
    const res = buscarEspecies("25").map((e) => e.name);
    expect(res[0]).toBe("Pikachu");
  });

  it("sem termo retorna a ordem da Pokédex (limitada)", () => {
    expect(buscarEspecies("", 3).map((e) => e.name)).toEqual([
      "Bulbasaur",
      "Ivysaur",
      "Venusaur",
    ]);
  });

  it("base embarcada tem as 491 espécies e lookup exato", () => {
    expect(ESPECIES).toHaveLength(491);
    expect(especiePorNome("Staryu")?.base).toEqual({
      hp: 30,
      atk: 45,
      def: 55,
      spa: 70,
      spd: 55,
      spe: 85,
    });
    expect(especiePorNome("NaoExiste")).toBeNull();
  });
});
