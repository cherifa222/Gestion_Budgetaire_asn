import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { BudgetModificatif, SensAjustement } from "./modeles";

export interface NouveauBudgetModificatif {
  exerciceId: number;
  motif: string;
  impacts: { ligneBudgetaireId: number; montant: number; sens: SensAjustement }[];
}

@Injectable({ providedIn: "root" })
export class BudgetModificatifService {
  private http = inject(HttpClient);
  private readonly base = "/api/budgets-modificatifs";

  lister() {
    return this.http.get<BudgetModificatif[]>(this.base);
  }

  creer(donnees: NouveauBudgetModificatif) {
    return this.http.post<BudgetModificatif>(this.base, donnees);
  }

  valider(id: number) {
    return this.http.put<BudgetModificatif>(this.base + "/" + id + "/valider", {});
  }

  rejeter(id: number, motif: string) {
    return this.http.put<BudgetModificatif>(this.base + "/" + id + "/rejeter", { motif });
  }
}
