import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { LigneBudgetaire, SensLigne } from "./modeles";

export interface NouvelleLigne {
  libelle: string;
  montantPrevisionnel: number;
  sens: SensLigne;
}

@Injectable({ providedIn: "root" })
export class LigneService {
  private http = inject(HttpClient);
  private readonly base = "/api/lignes-budgetaires";

  lister(exerciceId: number) {
    return this.http.get<LigneBudgetaire[]>(this.base + "/exercice/" + exerciceId);
  }

  creer(paragrapheId: number, exerciceId: number, donnees: NouvelleLigne) {
    return this.http.post<LigneBudgetaire>(
      this.base + "/paragraphe/" + paragrapheId + "/exercice/" + exerciceId, donnees);
  }
}
