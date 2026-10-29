import { Injectable, signal } from "@angular/core";

export interface ChampDocument { libelle: string; valeur: string; }

export interface TableauDocument {
  titre?: string;
  entetes: string[];
  lignes: string[][];
  pied?: string[];
  colonnesNumeriques?: number[];   // positions des colonnes alignées à droite
}

export interface DocumentImprimable {
  titre: string;
  sousTitre?: string;
  champs?: ChampDocument[];
  tableaux?: TableauDocument[];
  signatures?: string[];
}

export const fcfa = (n: number | string | null | undefined): string =>
  new Intl.NumberFormat("fr-FR").format(Number(n ?? 0)) + " FCFA";

export const dateFr = (iso: string | null | undefined): string => {
  if (!iso) return "";
  const [annee, mois, jour] = iso.substring(0, 10).split("-");
  return jour + "/" + mois + "/" + annee;
};

@Injectable({ providedIn: "root" })
export class DocumentService {
  readonly ouvert = signal<DocumentImprimable | null>(null);
  readonly ouvertLe = signal(new Date());

  ouvrir(document: DocumentImprimable) {
    this.ouvertLe.set(new Date());
    this.ouvert.set(document);
  }

  fermer() { this.ouvert.set(null); }

  // N'imprime que le document : la classe posée sur body masque le reste de l'application
  imprimer() {
    const corps = document.body;
    const retirer = () => {
      corps.classList.remove("impression-document");
      window.removeEventListener("afterprint", retirer);
    };
    corps.classList.add("impression-document");
    window.addEventListener("afterprint", retirer);
    window.print();
    retirer();
  }
}
