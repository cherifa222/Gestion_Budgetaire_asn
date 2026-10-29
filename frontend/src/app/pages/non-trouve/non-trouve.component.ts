import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-non-trouve",
  standalone: true,
  imports: [RouterLink],
  template: `
    <main class="container py-5" id="contenu">
      <h1 class="page-titre">Page introuvable</h1>
      <p class="page-sous">L'adresse demandée n'existe pas ou a été déplacée.</p>
      <a routerLink="/accueil" class="btn btn-principal">Retour à l'accueil</a>
    </main>
  `,
})
export class NonTrouveComponent {}
