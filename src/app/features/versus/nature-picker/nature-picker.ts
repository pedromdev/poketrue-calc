import {
  Component,
  ElementRef,
  computed,
  effect,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from "@angular/core";
import { STAT_LABELS, type Natureza } from "../../../core/models";
import { NATUREZAS, buscarNaturezas } from "../../../core/naturezas";

interface ItemNatureza {
  valor: Natureza;
  positivo: string | null;
  negativo: string | null;
}

/**
 * Combobox pesquisável de natureza: digita para filtrar por nome ou efeito
 * ("atk", "spa", "spe", "neutra"...), setas + Enter ou clique para escolher.
 */
@Component({
  selector: "app-nature-picker",
  imports: [],
  templateUrl: "./nature-picker.html",
  styleUrl: "./nature-picker.css",
})
export class NaturePicker {
  readonly natureza = model.required<Natureza>();
  readonly inputId = input("");

  protected readonly query = signal("");
  protected readonly aberto = signal(false);
  protected readonly ativo = signal(0);
  /** Ao abrir sem digitar, mostra as 25 naturezas; ao digitar, filtra pela query. */
  protected readonly digitando = signal(false);
  private readonly entrada = viewChild<ElementRef<HTMLInputElement>>("entrada");
  private timerFechar: ReturnType<typeof setTimeout> | null = null;

  protected readonly resultados = computed<ItemNatureza[]>(() =>
    buscarNaturezas(this.digitando() ? this.query() : "").map((valor) => {
      const par = NATUREZAS[valor];
      return {
        valor,
        positivo: par.length ? STAT_LABELS[par[0]] : null,
        negativo: par.length ? STAT_LABELS[par[1]] : null,
      };
    }),
  );

  constructor() {
    // Mantém o campo em sincronia com a natureza escolhida (inclusive quando
    // muda por fora). Só reage à natureza; a query é lida em untracked para não
    // apagar o termo parcial enquanto o usuário digita.
    effect(() => {
      const atual = this.natureza();
      untracked(() => {
        if (this.query() !== atual) this.query.set(atual);
      });
    });
  }

  protected aoFocar(ev: FocusEvent): void {
    if (this.timerFechar) {
      clearTimeout(this.timerFechar);
      this.timerFechar = null;
    }
    this.aberto.set(true);
    this.digitando.set(false);
    const atual = this.natureza();
    const lista = this.resultados();
    const indice = lista.findIndex((i) => i.valor === atual);
    this.ativo.set(indice >= 0 ? indice : 0);
    if (this.query() === atual) (ev.target as HTMLInputElement).select();
  }

  protected aoDigitar(ev: Event): void {
    const valor = (ev.target as HTMLInputElement).value;
    this.digitando.set(true);
    this.query.set(valor);
    this.aberto.set(true);
    this.ativo.set(0);
    const termo = valor.trim().toLowerCase();
    if (!termo) return;
    const exata = buscarNaturezas(termo).find((n) => n.toLowerCase() === termo);
    if (exata) this.natureza.set(exata);
  }

  protected aoSair(): void {
    this.timerFechar = setTimeout(() => {
      this.timerFechar = null;
      this.aberto.set(false);
      this.digitando.set(false);
      this.query.set(this.natureza());
    }, 120);
  }

  protected aoTeclar(ev: KeyboardEvent): void {
    const total = this.resultados().length;
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      if (!this.aberto()) this.aberto.set(true);
      else if (total > 0) this.ativo.update((i) => Math.min(total - 1, i + 1));
      return;
    }
    if (ev.key === "ArrowUp") {
      ev.preventDefault();
      if (total > 0) this.ativo.update((i) => Math.max(0, i - 1));
      return;
    }
    if (ev.key === "Enter") {
      if (this.aberto() && total > 0) {
        ev.preventDefault();
        const item = this.resultados()[this.ativo()] ?? this.resultados()[0];
        this.escolher(item);
      }
      return;
    }
    if (ev.key === "Escape") {
      this.aberto.set(false);
      this.digitando.set(false);
      this.query.set(this.natureza());
    }
  }

  protected escolher(item: ItemNatureza): void {
    this.natureza.set(item.valor);
    this.query.set(item.valor);
    this.aberto.set(false);
    this.digitando.set(false);
  }

  protected impedirBlur(ev: MouseEvent): void {
    ev.preventDefault();
  }
}
