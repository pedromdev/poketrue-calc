import { Component, effect, inject } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { VersusStore } from "./features/versus/store/versus.store";
import { STORAGE_KEY } from "./features/versus/store/versus-state";

@Component({
  selector: "app-root",
  imports: [RouterOutlet],
  templateUrl: "./app.component.html",
  styleUrl: "./app.component.css",
})
export class AppComponent {
  private readonly store = inject(VersusStore);

  constructor() {
    // Persistência local do Versus (nível, trava de IVs e cards).
    effect(() => {
      const estado = this.store.estadoParaSalvar();
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
      } catch {
        // localStorage indisponível: segue sem persistir
      }
    });
  }
}
