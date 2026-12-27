import { Component, computed, inject, output, signal } from "@angular/core";
import { FileIo } from "../../../core/file-io";
import {
  ordenarImportados,
  parseGameSave,
  type PokemonImportado,
} from "../../../core/game-save";
import { VersusStore } from "../store/versus.store";

@Component({
  selector: "app-save-import-dialog",
  imports: [],
  templateUrl: "./save-import-dialog.html",
  styleUrl: "./save-import-dialog.css",
  host: { "(document:keydown.escape)": "aoEscapar()" },
})
export class SaveImportDialog {
  readonly fechar = output<void>();

  private readonly fileIo = inject(FileIo);
  private readonly store = inject(VersusStore);

  protected readonly texto = signal("");
  protected readonly filtro = signal("");
  protected readonly status = signal<string | null>(null);
  protected readonly erroArquivo = signal<string | null>(null);
  private statusTimer: ReturnType<typeof setTimeout> | null = null;

  protected readonly analise = computed(() => {
    const conteudo = this.texto();
    if (!conteudo.trim()) return null;
    return parseGameSave(conteudo);
  });

  protected readonly todos = computed<PokemonImportado[]>(() => {
    const a = this.analise();
    return a?.ok ? ordenarImportados(a.mons) : [];
  });

  protected readonly filtrados = computed<PokemonImportado[]>(() => {
    const termo = this.filtro().trim().toLowerCase();
    const lista = this.todos();
    if (!termo) return lista;
    return lista.filter(
      (m) =>
        m.especie.name.toLowerCase().includes(termo) ||
        String(m.especie.num).includes(termo),
    );
  });

  protected aoEscapar(): void {
    this.fechar.emit();
  }

  protected aoClicarFundo(ev: MouseEvent): void {
    if (ev.target === ev.currentTarget) this.fechar.emit();
  }

  protected aoColar(ev: Event): void {
    this.texto.set((ev.target as HTMLTextAreaElement).value);
    this.status.set(null);
    this.erroArquivo.set(null);
  }

  protected aoFiltrar(ev: Event): void {
    this.filtro.set((ev.target as HTMLInputElement).value);
  }

  protected async abrirArquivo(): Promise<void> {
    this.erroArquivo.set(null);
    try {
      const arquivo = await this.fileIo.abrirTexto([
        { name: "Save do PokeTrue (JSON)", extensions: ["json"] },
      ]);
      if (!arquivo) return;
      this.texto.set(arquivo.conteudo);
      this.status.set(null);
    } catch (erro) {
      this.erroArquivo.set(
        "Não foi possível abrir o arquivo: " +
          (erro instanceof Error ? erro.message : String(erro)),
      );
    }
  }

  protected adicionar(m: PokemonImportado): void {
    const adicionados = this.store.adicionarImportados([m]);
    this.avisar(
      adicionados > 0 ? `Adicionado: ${m.especie.name}.` : "Limite de cartões atingido.",
    );
  }

  protected adicionarTodos(): void {
    const lista = this.filtrados();
    const adicionados = this.store.adicionarImportados(lista);
    this.avisar(
      adicionados > 0
        ? `${adicionados} pokémon(s) adicionado(s) ao Versus.`
        : "Nada para adicionar (lista vazia ou limite de cartões atingido).",
    );
  }

  private avisar(mensagem: string): void {
    this.status.set(mensagem);
    if (this.statusTimer) clearTimeout(this.statusTimer);
    this.statusTimer = setTimeout(() => this.status.set(null), 4000);
  }
}
