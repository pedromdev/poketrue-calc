import { Component, computed, inject, input } from "@angular/core";
import {
  STAT_KEYS,
  STAT_LABELS,
  type Especie,
  type ResultadoCalculo,
  type Stats,
  type VersusCard,
} from "../../../core/models";
import { notaIv, qualidade, somaStats } from "../../../core/calc";
import {
  LISTA_NATUREZAS,
  descreverNatureza,
  efeitoNatureza,
  ehNatureza,
} from "../../../core/naturezas";
import { corTipo, rotuloTipo } from "../../../data/species";
import { VersusStore } from "../store/versus.store";
import { IvInputs } from "../iv-inputs/iv-inputs";
import { SpeciesPicker } from "../species-picker/species-picker";

@Component({
  selector: "app-pokemon-card",
  imports: [SpeciesPicker, IvInputs],
  templateUrl: "./pokemon-card.html",
  styleUrl: "./pokemon-card.css",
})
export class PokemonCard {
  readonly card = input.required<VersusCard>();
  readonly especie = input<Especie | null>(null);
  readonly resultado = input<ResultadoCalculo | null>(null);
  readonly ivLock = input(false);
  readonly posicao = input(0);

  private readonly store = inject(VersusStore);

  protected readonly stats = STAT_KEYS;
  protected readonly labels = STAT_LABELS;

  protected readonly ivPct = computed(() => notaIv(this.card().ivs));
  protected readonly banda = computed(() => qualidade(this.ivPct()));

  protected readonly numTexto = computed(() => {
    const sp = this.especie();
    return sp ? `#${String(sp.num).padStart(3, "0")}` : "";
  });

  protected readonly tipos = computed(() => {
    const sp = this.especie();
    return sp ? sp.types.map((t) => ({ nome: t, rotulo: rotuloTipo(t), cor: corTipo(t) })) : [];
  });

  protected readonly baseItens = computed(() => {
    const sp = this.especie();
    return sp ? STAT_KEYS.map((stat) => ({ stat, label: STAT_LABELS[stat], valor: sp.base[stat] })) : [];
  });

  protected readonly opcoesNatureza = computed(() =>
    LISTA_NATUREZAS.map((n) => ({ valor: n, texto: descreverNatureza(n) })),
  );
  protected readonly naturezaHint = computed(() => efeitoNatureza(this.card().natureza));
  protected readonly evTotalTexto = computed(() =>
    somaStats(this.card().evs).toLocaleString("pt-BR", { maximumFractionDigits: 2 }),
  );

  protected readonly seloForca = computed<string | null>(() => {
    const sp = this.especie();
    const c = this.card();
    if (!sp) return null;
    if (c.shiny) {
      const tier = sp.tier?.s;
      return tier ? `Shiny T${tier}` : "Shiny";
    }
    if (sp.boss) return "Boss +40%";
    return null;
  });

  protected readonly mostrarSelos = computed(() => {
    const r = this.resultado();
    return !!this.seloForca() || (r !== null && Math.abs(r.forca - 1) > 1e-9);
  });

  protected readonly forcaTexto = computed<string | null>(() => {
    const r = this.resultado();
    return r
      ? r.forca.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : null;
  });

  protected readonly miniStats = computed<{
    itens: Array<{ label: string; texto: string }>;
    total: string;
  } | null>(() => {
    const r = this.resultado();
    if (!r) return null;
    const fmt = (n: number) => n.toLocaleString("pt-BR");
    return {
      itens: [
        { label: "HP", texto: fmt(r.hpMax) },
        { label: "Atk", texto: fmt(r.atk) },
        { label: "Def", texto: fmt(r.def) },
        { label: "SpA", texto: fmt(r.spa) },
        { label: "SpD", texto: fmt(r.spd) },
        { label: "Spe", texto: fmt(r.spe) },
      ],
      total: fmt(r.total),
    };
  });

  protected aoEscolherEspecie(nome: string | null): void {
    this.store.setSpecies(this.card().id, nome);
  }

  protected aoMudarIvs(novos: Stats): void {
    const atual = this.card().ivs;
    for (const stat of STAT_KEYS) {
      if (novos[stat] !== atual[stat]) this.store.setIv(this.card().id, stat, novos[stat]);
    }
  }

  protected aoMudarEvs(novos: Stats): void {
    const atual = this.card().evs;
    for (const stat of STAT_KEYS) {
      if (novos[stat] !== atual[stat]) this.store.setEv(this.card().id, stat, novos[stat]);
    }
  }

  protected aplicarPresetIv(valor: number): void {
    this.store.setIvPreset(this.card().id, valor);
  }

  protected aoMudarNatureza(ev: Event): void {
    const valor = (ev.target as HTMLSelectElement).value;
    if (ehNatureza(valor)) this.store.setNature(this.card().id, valor);
  }

  protected alternarShiny(): void {
    this.store.toggleShiny(this.card().id);
  }

  protected aoMudarItemHp(ev: Event): void {
    this.lerNumero(ev, 0, 100, 0, (n) => this.store.setItemHpPct(this.card().id, n));
  }

  protected aoMudarVidaX(ev: Event): void {
    this.lerNumero(ev, 1, 999, 1, (n) => this.store.setVidaX(this.card().id, n));
  }

  protected aoMudarForcaModo(ev: Event): void {
    const valor = (ev.target as HTMLSelectElement).value;
    this.store.setForcaModo(this.card().id, valor === "manual" ? "manual" : "auto");
  }

  protected aoMudarForcaManual(ev: Event): void {
    this.lerNumero(ev, 0, 10, 1, (n) => this.store.setForcaManual(this.card().id, n));
  }

  protected duplicar(): void {
    this.store.duplicateCard(this.card().id);
  }

  protected remover(): void {
    this.store.removeCard(this.card().id);
  }

  protected selecionar(ev: Event): void {
    (ev.target as HTMLInputElement).select();
  }

  private lerNumero(
    ev: Event,
    min: number,
    max: number,
    padrao: number,
    aplicar: (n: number) => void,
  ): void {
    const alvo = ev.target as HTMLInputElement;
    const bruto = Number(alvo.value);
    const base = Number.isFinite(bruto) && alvo.value.trim() !== "" ? bruto : padrao;
    const n = Math.round(Math.min(max, Math.max(min, base)) * 100) / 100;
    alvo.value = String(n);
    aplicar(n);
  }
}
