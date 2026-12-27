import { Component, computed, inject, signal } from "@angular/core";
import {
  STAT_KEYS,
  type Especie,
  type ResultadoCalculo,
  type Stats,
  type VersusCard,
} from "../../../core/models";
import { FileIo } from "../../../core/file-io";
import { ESPECIES, especiePorNome } from "../../../data/species";
import { IvInputs } from "../iv-inputs/iv-inputs";
import { PokemonCard } from "../pokemon-card/pokemon-card";
import { SaveImportDialog } from "../save-import-dialog/save-import-dialog";
import { StatTable } from "../stat-table/stat-table";
import { VersusStore } from "../store/versus.store";
import { MAX_CARDS } from "../store/versus-state";

interface CardView {
  card: VersusCard;
  especie: Especie | null;
  resultado: ResultadoCalculo | null;
}

interface Toast {
  texto: string;
  tipo: "ok" | "erro" | "info";
}

@Component({
  selector: "app-versus-page",
  imports: [PokemonCard, StatTable, SaveImportDialog, IvInputs],
  templateUrl: "./versus-page.html",
  styleUrl: "./versus-page.css",
})
export class VersusPage {
  protected readonly store = inject(VersusStore);
  private readonly fileIo = inject(FileIo);

  protected readonly totalEspecies = ESPECIES.length;
  protected readonly maxCards = MAX_CARDS;
  protected readonly mostrarImportar = signal(false);
  protected readonly toast = signal<Toast | null>(null);
  protected readonly pedindoLimpar = signal(false);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private limparTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly cardsView = computed<CardView[]>(() => {
    const calculados = new Map(
      this.store.cardsCalculados().map((c) => [c.card.id, c.resultado]),
    );
    return this.store.cards().map((card) => ({
      card,
      especie: especiePorNome(card.species),
      resultado: calculados.get(card.id) ?? null,
    }));
  });

  protected readonly temResultados = computed(() => this.store.cardsCalculados().length > 0);
  protected readonly podeAdicionar = computed(() => this.store.cards().length < MAX_CARDS);
  protected readonly totalCards = computed(() => this.store.cards().length);

  protected adicionarCard(): void {
    if (!this.podeAdicionar()) return;
    this.store.addCard();
  }

  protected aoMudarNivel(ev: Event): void {
    const alvo = ev.target as HTMLInputElement;
    this.store.setLevel(Number(alvo.value));
    alvo.value = String(this.store.level());
  }

  protected aoMudarGlobalIvs(novos: Stats): void {
    const atual = this.store.globalIvs();
    for (const stat of STAT_KEYS) {
      if (novos[stat] !== atual[stat]) this.store.setGlobalIv(stat, novos[stat]);
    }
  }

  protected presetGlobal(valor: number): void {
    this.store.setGlobalPreset(valor);
  }

  protected alternarTrava(): void {
    this.store.toggleIvLock();
  }

  protected selecionar(ev: Event): void {
    (ev.target as HTMLInputElement).select();
  }

  protected limpar(): void {
    if (!this.pedindoLimpar()) {
      this.pedindoLimpar.set(true);
      if (this.limparTimer) clearTimeout(this.limparTimer);
      this.limparTimer = setTimeout(() => this.pedindoLimpar.set(false), 3500);
      return;
    }
    if (this.limparTimer) clearTimeout(this.limparTimer);
    this.pedindoLimpar.set(false);
    this.store.limpar();
    this.avisar("Comparação reiniciada (nível 100 e dois cards vazios).", "info");
  }

  protected abrirImportar(): void {
    this.mostrarImportar.set(true);
  }

  protected async exportar(): Promise<void> {
    try {
      const conteudo = JSON.stringify(this.store.estadoExportavel(), null, 2);
      const salvo = await this.fileIo.salvarTexto("poketrue-versus.json", conteudo, [
        { name: "JSON", extensions: ["json"] },
      ]);
      if (salvo) this.avisar("Versus exportado.", "ok");
    } catch (erro) {
      this.avisar("Não foi possível exportar: " + this.mensagemErro(erro), "erro");
    }
  }

  protected async importar(): Promise<void> {
    try {
      const arquivo = await this.fileIo.abrirTexto([{ name: "JSON", extensions: ["json"] }]);
      if (!arquivo) return;
      const resultado = this.store.importarEstado(arquivo.conteudo);
      if (!resultado.ok) {
        this.avisar(resultado.erro ?? "Arquivo inválido.", "erro");
        return;
      }
      if (resultado.avisos.length > 0) {
        this.avisar(`Importado com avisos: ${resultado.avisos.join(" ")}`, "info");
      } else {
        this.avisar(`Versus importado de ${arquivo.nome}.`, "ok");
      }
    } catch (erro) {
      this.avisar("Não foi possível importar: " + this.mensagemErro(erro), "erro");
    }
  }

  private mensagemErro(erro: unknown): string {
    return erro instanceof Error ? erro.message : String(erro);
  }

  private avisar(texto: string, tipo: Toast["tipo"] = "ok"): void {
    this.toast.set({ texto, tipo });
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => this.toast.set(null), 4500);
  }
}
