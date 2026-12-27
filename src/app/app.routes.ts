import { Routes } from "@angular/router";

export const routes: Routes = [
  {
    path: "",
    loadComponent: () =>
      import("./features/versus/versus-page/versus-page").then((m) => m.VersusPage),
  },
  { path: "**", redirectTo: "" },
];
