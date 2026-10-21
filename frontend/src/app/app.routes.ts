import { Routes } from "@angular/router";
export const routes: Routes = [
 {
 path: "essai",
 title: "Page d'essai",
 loadComponent: () => import("./pages/essai/essai.component").then(m => m.EssaiComponent),
 },
 { path: "**", redirectTo: "essai" },
];