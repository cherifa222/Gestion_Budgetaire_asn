import { Injectable, inject } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { RouterStateSnapshot, TitleStrategy } from "@angular/router";

// Donne à chaque page un titre d'onglet du type "Exercices budgétaires | SIGB ASN Technology"
@Injectable({ providedIn: "root" })
export class TitreStrategie extends TitleStrategy {
  private titre = inject(Title);

  override updateTitle(etat: RouterStateSnapshot): void {
    const t = this.buildTitle(etat);
    this.titre.setTitle(t ? t + " | SIGB ASN Technology" : "SIGB ASN Technology");
  }
}
