import { computed } from "@angular/core";
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from "@ngrx/signals";
import {
  STAT_KEYS,
  type CardCalculado,
  type ForcaModo,
  type Natureza,
  type StatKey,
  type Stats,
  type VersusCard,
} from "../../../core/models";
import {
  calcularAtributos,
  clonarStats,
  EV_MAX_STAT,
  EV_MAX_TOTAL,
  IV_MAX,
  statsComValor,
} from "../../../core/calc";
import type { PokemonImportado } from "../../../core/game-save";
import { especiePorNome } from "../../../data/species";
import {
  carregarEstadoInicial,
  cardVazio,
  duasCasas,
  estadoPadrao,
  limitar,
  MAX_CARDS,
  NIVEL_MAX,
  NIVEL_MIN,
  sanitizarEstado,
  type VersusExport,
  type VersusState,
} from "./versus-state";

export const VersusStore = signalStore(
  { providedIn: "root" },
  withState<VersusState>(carregarEstadoInicial()),
  withComputed(({ level, ivLock, globalIvs, cards, nextId }) => ({
    cardsCalculados: computed<CardCalculado[]>(() => {
      const nivel = level();
      const saida: CardCalculado[] = [];
      for (const card of cards()) {
        const especie = especiePorNome(card.species);
        if (!especie) continue;
        const resultado = calcularAtributos({
          especie,
          nivel,
          ivs: card.ivs,
          evs: card.evs,
          natureza: card.natureza,
          shiny: card.shiny,
          itemHpPct: card.itemHpPct,
          vidaX: card.vidaX,
          forcaModo: card.forcaModo,
          forcaManual: card.forcaManual,
        });
        saida.push({ card, especie, resultado });
      }
      return saida;
    }),
    estadoExportavel: computed<VersusExport>(() => ({
      tipo: "poketrue-calc-versus" as const,
      version: 1,
      level: level(),
      ivLock: ivLock(),
      globalIvs: clonarStats(globalIvs()),
      cards: cards().map(({ id: _id, ...resto }) => ({
        ...resto,
        ivs: clonarStats(resto.ivs),
        evs: { ...resto.evs },
      })),
    })),
    estadoParaSalvar: computed<VersusState>(() => ({
      level: level(),
      ivLock: ivLock(),
      globalIvs: clonarStats(globalIvs()),
      cards: cards().map((c) => ({
        ...c,
        ivs: clonarStats(c.ivs),
        evs: { ...c.evs },
      })),
      nextId: nextId(),
    })),
  })),
  withMethods((store) => {
    const alterarCard = (id: string, fn: (card: VersusCard) => VersusCard): void => {
      patchState(store, {
        cards: store.cards().map((c) => (c.id === id ? fn(c) : c)),
      });
    };

    const proximoId = (): string => {
      const n = store.nextId();
      patchState(store, { nextId: n + 1 });
      return `p${n}`;
    };

    return {
      setLevel(valor: number): void {
        const n = Math.round(Number(valor));
        if (!Number.isFinite(n)) return;
        patchState(store, { level: limitar(n, NIVEL_MIN, NIVEL_MAX) });
      },

      addCard(species: string | null = null, patch: Partial<Omit<VersusCard, "id">> = {}): string | null {
        if (store.cards().length >= MAX_CARDS) return null;
        const id = proximoId();
        const ivsBase = store.ivLock() ? clonarStats(store.globalIvs()) : statsComValor(31);
        const card: VersusCard = {
          ...cardVazio(id, ivsBase),
          ...patch,
          id,
          species: species && especiePorNome(species) ? species : null,
          ivs: clonarStats(patch.ivs ?? ivsBase),
          evs: { ...(patch.evs ?? cardVazio(id).evs) },
        };
        patchState(store, { cards: [...store.cards(), card] });
        return id;
      },

      removeCard(id: string): void {
        patchState(store, { cards: store.cards().filter((c) => c.id !== id) });
      },

      duplicateCard(id: string): void {
        const lista = store.cards();
        const indice = lista.findIndex((c) => c.id === id);
        if (indice < 0 || lista.length >= MAX_CARDS) return;
        const original = lista[indice];
        const novo = proximoId();
        const copia: VersusCard = {
          ...original,
          id: novo,
          ivs: clonarStats(original.ivs),
          evs: { ...original.evs },
        };
        const novaLista = [...lista];
        novaLista.splice(indice + 1, 0, copia);
        patchState(store, { cards: novaLista });
      },

      setSpecies(id: string, nome: string | null): void {
        const species = nome && especiePorNome(nome) ? nome : null;
        alterarCard(id, (c) => ({ ...c, species }));
      },

      setIv(id: string, stat: StatKey, valor: number): void {
        const n = limitar(Math.round(Number(valor) || 0), 0, IV_MAX);
        alterarCard(id, (c) => ({ ...c, ivs: { ...c.ivs, [stat]: n } }));
      },

      setIvPreset(id: string, valor: number): void {
        const n = limitar(Math.round(Number(valor) || 0), 0, IV_MAX);
        alterarCard(id, (c) => ({ ...c, ivs: statsComValor(n) }));
      },

      setNature(id: string, natureza: Natureza): void {
        alterarCard(id, (c) => ({ ...c, natureza }));
      },

      toggleShiny(id: string): void {
        alterarCard(id, (c) => ({ ...c, shiny: !c.shiny }));
      },

      setEv(id: string, stat: StatKey, valor: number): void {
        alterarCard(id, (c) => {
          const outros = STAT_KEYS.filter((k) => k !== stat).reduce(
            (soma, k) => soma + (+c.evs[k] || 0),
            0,
          );
          const max = Math.max(0, Math.min(EV_MAX_STAT, EV_MAX_TOTAL - outros));
          const n = duasCasas(limitar(Number(valor) || 0, 0, max));
          return { ...c, evs: { ...c.evs, [stat]: n } };
        });
      },

      setItemHpPct(id: string, valor: number): void {
        const n = duasCasas(limitar(Number(valor) || 0, 0, 100));
        alterarCard(id, (c) => ({ ...c, itemHpPct: n }));
      },

      setVidaX(id: string, valor: number): void {
        const n = duasCasas(Math.max(1, Number(valor) || 1));
        alterarCard(id, (c) => ({ ...c, vidaX: n }));
      },

      setForcaModo(id: string, modo: ForcaModo): void {
        alterarCard(id, (c) => ({ ...c, forcaModo: modo === "manual" ? "manual" : "auto" }));
      },

      setForcaManual(id: string, valor: number): void {
        const n = duasCasas(limitar(Number(valor) || 0, 0, 10));
        alterarCard(id, (c) => ({ ...c, forcaManual: n }));
      },

      toggleIvLock(): void {
        if (store.ivLock()) {
          patchState(store, { ivLock: false });
          return;
        }
        const base = store.cards()[0]?.ivs ?? store.globalIvs();
        const globalIvs = clonarStats(base);
        patchState(store, {
          ivLock: true,
          globalIvs,
          cards: store.cards().map((c) => ({ ...c, ivs: clonarStats(globalIvs) })),
        });
      },

      setGlobalIv(stat: StatKey, valor: number): void {
        const n = limitar(Math.round(Number(valor) || 0), 0, IV_MAX);
        const globalIvs: Stats = { ...store.globalIvs(), [stat]: n };
        patchState(store, {
          globalIvs,
          cards: store.cards().map((c) => ({ ...c, ivs: clonarStats(globalIvs) })),
        });
      },

      setGlobalPreset(valor: number): void {
        const n = limitar(Math.round(Number(valor) || 0), 0, IV_MAX);
        const globalIvs = statsComValor(n);
        patchState(store, {
          globalIvs,
          cards: store.cards().map((c) => ({ ...c, ivs: clonarStats(globalIvs) })),
        });
      },

      limpar(): void {
        patchState(store, estadoPadrao());
      },

      importarEstado(bruto: unknown): { ok: boolean; erro?: string; avisos: string[] } {
        const resultado = sanitizarEstado(bruto);
        if (!resultado.ok || !resultado.state) {
          return { ok: false, erro: resultado.erro, avisos: [] };
        }
        patchState(store, resultado.state);
        return { ok: true, avisos: resultado.avisos };
      },

      adicionarImportados(mons: PokemonImportado[]): number {
        if (mons.length === 0) return 0;
        let n = store.nextId();
        const espaco = Math.max(0, MAX_CARDS - store.cards().length);
        const aceitos = mons.slice(0, espaco);
        const novos: VersusCard[] = aceitos.map((m) => ({
          id: `p${n++}`,
          species: m.especie.name,
          ivs: { ...m.ivs },
          natureza: m.natureza,
          shiny: m.shiny,
          evs: { ...m.evs },
          itemHpPct: m.itemHpPct,
          vidaX: m.vidaX,
          forcaModo: m.forcaModo,
          forcaManual: m.forcaManual,
        }));
        // Cards importados trazem IVs próprios; a trava global é desligada para preservá-los.
        patchState(store, {
          cards: [...store.cards(), ...novos],
          nextId: n,
          ivLock: false,
        });
        return novos.length;
      },
    };
  }),
);
