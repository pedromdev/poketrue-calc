import { Service } from "@angular/core";

export interface ArquivoTexto {
  nome: string;
  conteudo: string;
}

export interface FiltroArquivo {
  name: string;
  extensions: string[];
}

type JanelaComTauri = Window & { __TAURI_INTERNALS__?: unknown };

/**
 * Abre/salva arquivos de texto. Dentro do Tauri usa o diálogo nativo + comandos
 * Rust (read_text_file/write_text_file). No navegador (ng serve) cai para
 * input[type=file] e download por Blob.
 */
@Service()
export class FileIo {
  get emTauri(): boolean {
    return typeof window !== "undefined" && !!(window as JanelaComTauri).__TAURI_INTERNALS__;
  }

  async abrirTexto(
    filtros: FiltroArquivo[],
    aceitarNoNavegador = ".json,.txt,application/json,text/plain",
  ): Promise<ArquivoTexto | null> {
    if (this.emTauri) {
      const [{ open }, { invoke }] = await Promise.all([
        import("@tauri-apps/plugin-dialog"),
        import("@tauri-apps/api/core"),
      ]);
      const caminho = await open({ multiple: false, directory: false, filters: filtros });
      if (!caminho || Array.isArray(caminho)) return null;
      const conteudo = await invoke<string>("read_text_file", { path: caminho });
      const nome = caminho.split(/[\\/]/).pop() ?? "arquivo";
      return { nome, conteudo };
    }
    return this.abrirTextoNavegador(aceitarNoNavegador);
  }

  async salvarTexto(
    nomeSugerido: string,
    conteudo: string,
    filtros: FiltroArquivo[],
  ): Promise<boolean> {
    if (this.emTauri) {
      const [{ save }, { invoke }] = await Promise.all([
        import("@tauri-apps/plugin-dialog"),
        import("@tauri-apps/api/core"),
      ]);
      const caminho = await save({ defaultPath: nomeSugerido, filters: filtros });
      if (!caminho) return false;
      await invoke("write_text_file", { path: caminho, contents: conteudo });
      return true;
    }
    return this.salvarTextoNavegador(nomeSugerido, conteudo);
  }

  private abrirTextoNavegador(aceitar: string): Promise<ArquivoTexto | null> {
    return new Promise((resolve, reject) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = aceitar;
      input.style.display = "none";
      let resolvido = false;
      const finalizar = (valor: ArquivoTexto | null): void => {
        if (resolvido) return;
        resolvido = true;
        input.remove();
        resolve(valor);
      };
      input.addEventListener("change", () => {
        const arquivo = input.files?.[0];
        if (!arquivo) {
          finalizar(null);
          return;
        }
        arquivo.text().then(
          (texto) => finalizar({ nome: arquivo.name, conteudo: texto }),
          (erro: unknown) => {
            if (!resolvido) {
              resolvido = true;
              input.remove();
              reject(erro instanceof Error ? erro : new Error(String(erro)));
            }
          },
        );
      });
      input.addEventListener("cancel", () => finalizar(null));
      document.body.appendChild(input);
      input.click();
    });
  }

  private salvarTextoNavegador(nome: string, conteudo: string): boolean {
    const blob = new Blob([conteudo], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = nome;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }
}
