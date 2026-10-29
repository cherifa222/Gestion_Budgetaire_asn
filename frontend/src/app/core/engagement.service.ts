import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { EngagementDepense } from "./modeles";

export interface NouvelEngagement {
  ligneBudgetaireId: number;
  tiersId: number;
  montant: number;
}

@Injectable({ providedIn: "root" })
export class EngagementService {
  private http = inject(HttpClient);
  private readonly base = "/api/engagements";

  lister() {
    return this.http.get<EngagementDepense[]>(this.base);
  }

  engager(donnees: NouvelEngagement) {
    return this.http.post<EngagementDepense>(this.base, donnees);
  }
}
