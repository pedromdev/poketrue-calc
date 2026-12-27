// Gera a base embarcada de espécies a partir dos assets públicos do PokeTrue.
// Fontes: https://poketrue.net/assets/pokedex.json e https://poketrue.net/assets/tiers.json
// Uso: node scripts/build-species.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pokedex = JSON.parse(readFileSync(join(root, "data-src/pokedex.json"), "utf8"));
const tiers = JSON.parse(readFileSync(join(root, "data-src/tiers.json"), "utf8"));

// Espécies que recebem +40% de força quando não-shiny (ESPECIES_BOSS em batalha.js)
const BOSSES = new Set([
  "Salamence", "Metagross", "Milotic", "Slaking",
  "Electivire", "Magmortar", "Tangrowth", "Mamoswine",
]);

const STATS = ["hp", "atk", "def", "spa", "spd", "spe"];
const pickStats = (obj) => Object.fromEntries(STATS.map((s) => [s, Number(obj?.[s]) || 0]));

const especies = Object.entries(pokedex.pokemon).map(([name, d]) => {
  const tier = tiers[name] || null;
  const base = pickStats(d.base);
  return {
    name,
    num: d.num,
    types: d.tipos || [],
    base,
    baseTotal: STATS.reduce((s, k) => s + base[k], 0),
    evYield: d.ev_yield && Object.keys(d.ev_yield).length ? d.ev_yield : null,
    legendary: !!d.lendario,
    boss: BOSSES.has(name),
    tier: tier ? { s: tier.s ?? null, n: tier.n ?? null } : null,
  };
});

const out = {
  source: "poketrue.net/assets/pokedex.json + tiers.json",
  generatedAt: new Date().toISOString().slice(0, 10),
  count: especies.length,
  species: especies,
};

mkdirSync(join(root, "src/assets/data"), { recursive: true });
mkdirSync(join(root, "src/app/data"), { recursive: true });
writeFileSync(join(root, "src/assets/data/species.json"), JSON.stringify(out));
writeFileSync(
  join(root, "src/app/data/species.data.ts"),
  `// Arquivo gerado por scripts/build-species.mjs — não edite manualmente.\n` +
    `import type { SpeciesData } from "../core/models";\n\n` +
    `export const SPECIES_DATA: SpeciesData = ${JSON.stringify(out)};\n`,
);
console.log(`species.json: ${especies.length} espécies, ${(JSON.stringify(out).length / 1024).toFixed(0)} KB`);
