import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { RoleTiers, Tiers } from "./modeles";

export interface DonneesTiers {
  raisonSocialeOuNom: string;
  contact: string | null;
  adresse: string | null;
  compteBancaire: string | null;
  role: RoleTiers;
}

@Injectable({ providedIn: "root" })
export class TiersService {
  private http = inject(HttpClient);
  private readonly base = "/api/tiers";

  lister() {
    return this.http.get<Tiers[]>(this.base);
  }

  creer(donnees: DonneesTiers) {
    return this.http.post<Tiers>(this.base, donnees);
  }

  modifier(id: number, donnees: DonneesTiers) {
    return this.http.put<Tiers>(this.base + "/" + id, donnees);
  }
}
