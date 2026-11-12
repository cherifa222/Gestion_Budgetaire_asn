import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { ModePaiement, Paiement } from "./modeles";

export interface NouveauPaiement {
  mandatId: number;
  montant: number;
  modePaiement: ModePaiement;
  reference: string | null;
}

@Injectable({ providedIn: "root" })
export class PaiementService {
  private http = inject(HttpClient);
  private readonly base = "/api/paiements";

  lister() { return this.http.get<Paiement[]>(this.base); }
  payer(donnees: NouveauPaiement) { return this.http.post<Paiement>(this.base, donnees); }
}
