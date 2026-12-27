import { Component, computed, input, model } from "@angular/core";
import { STAT_KEYS, STAT_LABELS, type StatKey, type Stats } from "../../../core/models";

/**
 * Seis campos numéricos para um conjunto de stats (IVs 0–31 ou EVs 0–252).
 * Clampa por atributo e, quando `totalMax` é informado, também pelo total.
 */
@Component({
  selector: "app-iv-inputs",
  imports: [],
  templateUrl: "./iv-inputs.html",
  styleUrl: "./iv-inputs.css",
})
export class IvInputs {
  readonly valores = model.required<Stats>();
  readonly max = input(31);
  readonly totalMax = input<number | null>(null);
  readonly inteiro = input(true);
  readonly desabilitado = input(false);

  protected readonly stats = STAT_KEYS;
  protected readonly labels = STAT_LABELS;
  protected readonly passo = computed(() => (this.inteiro() ? 1 : 0.01));
  protected readonly modoTeclado = computed(() => (this.inteiro() ? "numeric" : "decimal"));

  protected readonly textos = computed<Record<StatKey, string>>(() => {
    const v = this.valores();
    const saida = {} as Record<StatKey, string>;
    for (const stat of STAT_KEYS) saida[stat] = String(v[stat]);
    return saida;
  });

  protected aoDigitar(stat: StatKey, ev: Event): void {
    const alvo = ev.target as HTMLInputElement;
    const bruto = alvo.value;
    if (bruto.trim() === "" || bruto === "-") return;
    const numero = Number(bruto);
    if (!Number.isFinite(numero)) return;

    const arredondado = this.inteiro()
      ? Math.round(numero)
      : Math.round(numero * 100) / 100;
    const atual = this.valores();
    const outros = STAT_KEYS.filter((k) => k !== stat).reduce(
      (soma, k) => soma + (+atual[k] || 0),
      0,
    );
    let maxStat = this.max();
    const totalMax = this.totalMax();
    if (totalMax !== null) {
      maxStat = Math.min(maxStat, Math.max(0, totalMax - outros));
    }
    const clamped = this.inteiro()
      ? Math.min(maxStat, Math.max(0, Math.round(arredondado)))
      : Math.min(maxStat, Math.max(0, arredondado));

    if (clamped !== numero) alvo.value = String(clamped);
    if (clamped !== atual[stat]) {
      this.valores.set({ ...atual, [stat]: clamped });
    }
  }

  protected aoSair(stat: StatKey, ev: Event): void {
    const alvo = ev.target as HTMLInputElement;
    const texto = String(this.valores()[stat]);
    if (alvo.value !== texto) alvo.value = texto;
  }

  protected selecionar(ev: Event): void {
    (ev.target as HTMLInputElement).select();
  }
}
