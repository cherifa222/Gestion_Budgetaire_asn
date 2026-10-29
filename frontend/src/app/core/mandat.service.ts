import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { AnnulationMandat, BordereauMandat, Mandat, StatutMandat } from "./modeles";

@Injectable({ providedIn: "root" })
export class MandatService {
  private http = inject(HttpClient);
  private readonly base = "/api/mandats";

  lister(statut?: StatutMandat) {
    return this.http.get<Mandat[]>(this.base, statut ? { params: { statut } } : {});
  }

  emettre(liquidationId: number) {
    return this.http.post<Mandat>(this.base + "/emettre/" + liquidationId, {});
  }

  signer(id: number) {
    return this.http.put<Mandat>(this.base + "/" + id + "/signer", {});
  }

  annuler(id: number, motif: string) {
    return this.http.post<AnnulationMandat>(this.base + "/" + id + "/annuler", { motif });
  }

  creerBordereau(mandatIds: number[]) {
    return this.http.post<BordereauMandat>("/api/bordereaux-mandats", { mandatIds });
  }

  listerBordereaux() {
    return this.http.get<BordereauMandat[]>("/api/bordereaux-mandats");
  }

  listerAnnulations() {
    return this.http.get<AnnulationMandat[]>("/api/annulations-mandats");
  }
}
