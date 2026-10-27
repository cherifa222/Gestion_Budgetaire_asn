import { Routes } from "@angular/router";
import { authGuard, dejaConnecteGuard, roleGuard } from "./core/auth.guard";
import { TOUS_LES_METIERS } from "./core/menu";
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
 {
 path: "exercices",
 title: "Exercices budgétaires",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/exercices/exercices.component").then(m => m.ExercicesComponent),
 },
 {
 path: "budget",
 title: "Budget",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/budget/budget.component").then(m => m.BudgetComponent),
 },
 {
 path: "budgets-modificatifs",
 title: "Budgets modificatifs",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/budgets-modificatifs/budgets-modificatifs.component")
 .then(m => m.BudgetsModificatifsComponent),
 },
 {
 path: "engagements",
 title: "Engagements de dépenses",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/engagements/engagements.component").then(m => m.EngagementsComponent),
 },
 {
 path: "liquidations",
 title: "Liquidations",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/liquidations/liquidations.component").then(m =>
 m.LiquidationsComponent),
 },
 {
 path: "mandats",
 title: "Mandats",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/mandats/mandats.component").then(m => m.MandatsComponent),
 },
 {
 path: "bordereaux",
 title: "Bordereaux et annulations",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/bordereaux/bordereaux.component").then(m => m.BordereauxComponent),
 },
 {
 path: "tiers",
 title: "Répertoire des tiers",
 canActivate: [roleGuard(...TOUS_LES_METIERS)],
 loadComponent: () => import("./pages/tiers/tiers.component").then(m => m.TiersComponent),
 },
 {
 path: "utilisateurs",
 title: "Gestion des utilisateurs",
 canActivate: [roleGuard("ADMIN")],
 loadComponent: () => import("./pages/utilisateurs/utilisateurs.component").then(m =>
 m.UtilisateursComponent),
 },
 ],
 },
 {
 path: "**",
 title: "Page introuvable",
 loadComponent: () => import("./pages/non-trouve/non-trouve.component").then(m => m.NonTrouveComponent),
 },
];