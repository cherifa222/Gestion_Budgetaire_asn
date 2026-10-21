import { Routes } from "@angular/router";
import { authGuard, dejaConnecteGuard } from "./core/auth.guard";
import { ShellComponent } from "./structure/shell.component";
export const routes: Routes = [
 {
 path: "connexion",
 title: "Connexion",
 canActivate: [dejaConnecteGuard],
 loadComponent: () => import("./pages/connexion/connexion.component").then(m => m.ConnexionComponent),
 },
 {
 path: "",
 component: ShellComponent,
 canActivate: [authGuard],
 children: [
 { path: "", pathMatch: "full", redirectTo: "accueil" },
 {
 path: "accueil",
 title: "Accueil",
 loadComponent: () => import("./pages/accueil/accueil.component").then(m => m.AccueilComponent),
 },
 {
 path: "acces-refuse",
 title: "Accès refusé",
 loadComponent: () => import("./pages/acces-refuse/acces-refuse.component").then(m =>
 m.AccesRefuseComponent),
 },
 ],
 },
 {
 path: "**",
 title: "Page introuvable",
 loadComponent: () => import("./pages/non-trouve/non-trouve.component").then(m => m.NonTrouveComponent),
 },
];