import type { Especie } from "../core/models";
import { SPECIES_DATA } from "./species.data";

export const ESPECIES: readonly Especie[] = SPECIES_DATA.species;

const POR_NOME = new Map<string, Especie>(ESPECIES.map((e) => [e.name, e]));

export function especiePorNome(nome: string | null | undefined): Especie | null {
  if (!nome) return null;
  return POR_NOME.get(nome) ?? null;
}

export function especiePorNumero(num: number): Especie | null {
  return ESPECIES.find((e) => e.num === num) ?? null;
}

const normalizar = (texto: string): string =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/**
 * Busca por nome (parcial, sem acento) ou número da Pokédex.
 * Sem termo: ordem de Pokédex. Com termo: começa-com primeiro, depois quem contém.
 */
export function buscarEspecies(termo: string, limite = 80): Especie[] {
  const q = normalizar(termo);
  if (!q) {
    return [...ESPECIES].sort((a, b) => a.num - b.num).slice(0, limite);
  }
  const porNumero = /^\d+$/.test(q) ? Number(q) : null;
  const encontrados = ESPECIES.filter((e) => {
    if (porNumero !== null && (e.num === porNumero || String(e.num).startsWith(q))) return true;
    return normalizar(e.name).includes(q);
  });
  encontrados.sort((a, b) => {
    const an = normalizar(a.name);
    const bn = normalizar(b.name);
    const ap = an.startsWith(q) ? 0 : 1;
    const bp = bn.startsWith(q) ? 0 : 1;
    if (ap !== bp) return ap - bp;
    if (porNumero !== null && a.num === porNumero) return -1;
    if (porNumero !== null && b.num === porNumero) return 1;
    return a.num - b.num;
  });
  return encontrados.slice(0, limite);
}

export const TIPO_PT: Record<string, string> = {
  normal: "Normal",
  fighting: "Lutador",
  flying: "Voador",
  poison: "Veneno",
  ground: "Terra",
  rock: "Pedra",
  bug: "Inseto",
  ghost: "Fantasma",
  steel: "Aço",
  fire: "Fogo",
  water: "Água",
  grass: "Planta",
  electric: "Elétrico",
  psychic: "Psíquico",
  ice: "Gelo",
  dragon: "Dragão",
  dark: "Sombrio",
  fairy: "Fada",
};

export const COR_TIPO: Record<string, string> = {
  normal: "#9fa39b",
  fighting: "#c0563b",
  flying: "#86a8e7",
  poison: "#a45cb5",
  ground: "#cfa55a",
  rock: "#b5a36a",
  bug: "#93aa3a",
  ghost: "#6f5a9c",
  steel: "#7e96a3",
  fire: "#ef7a3b",
  water: "#4f8fe0",
  grass: "#5fb35a",
  electric: "#e5c23a",
  psychic: "#e1618d",
  ice: "#70cfd8",
  dragon: "#6e57d8",
  dark: "#5f5468",
  fairy: "#e08fc0",
};

export function rotuloTipo(tipo: string): string {
  return TIPO_PT[tipo] ?? tipo;
}

export function corTipo(tipo: string): string {
  return COR_TIPO[tipo] ?? "#8b93a7";
}
