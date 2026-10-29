import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";

@Component({
  selector: "app-acces-refuse",
  standalone: true,
  imports: [RouterLink],
  template: `
    <h1 class="page-titre">Accès refusé</h1>
    <p class="page-sous">Votre profil ne permet pas d'ouvrir cette page. Si vous pensez que c'est une erreur, contactez l'administrateur.</p>
    <a routerLink="/accueil" class="btn btn-principal">Retour à l'accueil</a>
  `,
})
export class AccesRefuseComponent {}
