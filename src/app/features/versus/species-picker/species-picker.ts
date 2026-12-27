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
import type { Especie } from "../../../core/models";
import { buscarEspecies, corTipo, especiePorNome, rotuloTipo } from "../../../data/species";

interface ItemEspecie {
  especie: Especie;
  num: string;
  tipos: Array<{ nome: string; rotulo: string; cor: string }>;
}

@Component({
  selector: "app-species-picker",
  imports: [],
  templateUrl: "./species-picker.html",
  styleUrl: "./species-picker.css",
})
export class SpeciesPicker {
  readonly species = model<string | null>(null);
  readonly placeholder = input("Buscar espécie pelo nome ou nº...");

  protected readonly query = signal("");
  protected readonly aberto = signal(false);
  protected readonly ativo = signal(0);
  private readonly entrada = viewChild<ElementRef<HTMLInputElement>>("entrada");
  private timerFechar: ReturnType<typeof setTimeout> | null = null;

  protected readonly selecionada = computed(() => especiePorNome(this.species()));

  protected readonly resultados = computed<ItemEspecie[]>(() =>
    buscarEspecies(this.query(), 80).map((especie) => ({
      especie,
      num: `#${String(especie.num).padStart(3, "0")}`,
      tipos: especie.types.map((t) => ({ nome: t, rotulo: rotuloTipo(t), cor: corTipo(t) })),
    })),
  );

  constructor() {
    // Mantém o texto do campo em sincronia quando a espécie muda por fora
    // (estado salvo, importação, duplicar card etc.).
    // Só reage à espécie selecionada; a query é lida dentro de untracked para
    // que digitar um termo parcial (sem espécie escolhida ainda) não seja
    // apagado pelo efeito — quem atualiza a query durante a digitação é aoDigitar().
    effect(() => {
      const selecionada = this.selecionada();
      const nome = selecionada ? selecionada.name : "";
      untracked(() => {
        if (this.query() !== nome) this.query.set(nome);
      });
    });
  }

  protected aoFocar(ev: FocusEvent): void {
    if (this.timerFechar) {
      clearTimeout(this.timerFechar);
      this.timerFechar = null;
    }
    this.aberto.set(true);
    this.ativo.set(0);
    if (this.selecionada()) (ev.target as HTMLInputElement).select();
  }

  protected aoDigitar(ev: Event): void {
    const valor = (ev.target as HTMLInputElement).value;
    this.query.set(valor);
    this.aberto.set(true);
    this.ativo.set(0);
    const termo = valor.trim();
    if (!termo) {
      this.species.set(null);
      return;
    }
    const exata = buscarEspecies(termo, 5).find(
      (e) => e.name.toLowerCase() === termo.toLowerCase(),
    );
    if (exata) this.species.set(exata.name);
  }

  protected aoSair(): void {
    this.timerFechar = setTimeout(() => {
      this.timerFechar = null;
      this.aberto.set(false);
      const selecionada = this.selecionada();
      this.query.set(selecionada ? selecionada.name : "");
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
      const selecionada = this.selecionada();
      this.query.set(selecionada ? selecionada.name : "");
      return;
    }
  }

  protected escolher(item: ItemEspecie): void {
    this.species.set(item.especie.name);
    this.query.set(item.especie.name);
    this.aberto.set(false);
  }

  protected limpar(): void {
    this.species.set(null);
    this.query.set("");
    this.aberto.set(true);
    this.ativo.set(0);
    const el = this.entrada()?.nativeElement;
    if (el) {
      el.focus();
      el.value = "";
    }
  }

  protected impedirBlur(ev: MouseEvent): void {
    ev.preventDefault();
  }
}
