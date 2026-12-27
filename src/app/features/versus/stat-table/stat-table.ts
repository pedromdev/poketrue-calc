import { Component, computed, input } from "@angular/core";
import { STAT_LABELS, type CardCalculado, type StatKey } from "../../../core/models";

type ColunaKey = StatKey | "total";

interface Coluna {
  key: ColunaKey;
  label: string;
}

interface Celula {
  stat: ColunaKey;
  valor: number;
  texto: string;
  pct: number;
  melhor: boolean;
}

interface Linha {
  id: string;
  nome: string;
  numTxt: string;
  shiny: boolean;
  natureza: string;
  ivPct: number;
  bandaCor: string;
  bandaNome: string;
  celulas: Celula[];
}

@Component({
  selector: "app-stat-table",
  imports: [],
  templateUrl: "./stat-table.html",
  styleUrl: "./stat-table.css",
})
export class StatTable {
  readonly itens = input.required<CardCalculado[]>();

  protected readonly colunas: readonly Coluna[] = [
    { key: "hp", label: STAT_LABELS.hp },
    { key: "atk", label: STAT_LABELS.atk },
    { key: "def", label: STAT_LABELS.def },
    { key: "spa", label: STAT_LABELS.spa },
    { key: "spd", label: STAT_LABELS.spd },
    { key: "spe", label: STAT_LABELS.spe },
    { key: "total", label: "Total" },
  ];

  protected readonly linhas = computed<Linha[]>(() => {
    const itens = this.itens();
    const colunas = this.colunas;
    if (itens.length === 0) return [];

    const valores = itens.map(({ resultado }) => ({
      hp: resultado.hpMax,
      atk: resultado.atk,
      def: resultado.def,
      spa: resultado.spa,
      spd: resultado.spd,
      spe: resultado.spe,
      total: resultado.total,
    })) as Array<Record<ColunaKey, number>>;

    const maximos = {} as Record<ColunaKey, number>;
    for (const c of colunas) {
      maximos[c.key] = Math.max(1, ...valores.map((v) => v[c.key]));
    }
    const comparando = itens.length > 1;

    return itens.map((item, i) => {
      const v = valores[i];
      return {
        id: item.card.id,
        nome: item.especie.name,
        numTxt: String(item.especie.num).padStart(3, "0"),
        shiny: item.card.shiny,
        natureza: item.card.natureza,
        ivPct: item.resultado.ivPct,
        bandaCor: item.resultado.qualidade.cor,
        bandaNome: item.resultado.qualidade.nome,
        celulas: colunas.map((c) => {
          const valor = v[c.key];
          return {
            stat: c.key,
            valor,
            texto: valor.toLocaleString("pt-BR"),
            pct: Math.max(4, Math.round((valor / maximos[c.key]) * 100)),
            melhor: comparando && valor === maximos[c.key],
          };
        }),
      };
    });
  });
}
