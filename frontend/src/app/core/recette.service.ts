import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import {
  AnnulationTitre, BordereauTitre, Encaissement, LigneEtatDepense, LigneEtatRecette, ModePaiement,
  ReductionTitre, TitreRecette,
} from "./modeles";

export interface DonneesTitre {
  ligneBudgetaireId: number;
  tiersId: number;
  montantInitial: number;
}

export interface NouvelEncaissement {
  titreId: number;
  montant: number;
  modePaiement: ModePaiement;
  libelle: string | null;
}

@Injectable({ providedIn: "root" })
export class RecetteService {
  private http = inject(HttpClient);
  private readonly base = "/api/titres-recette";

  // ----- Titres de recette -----
  listerTitres() { return this.http.get<TitreRecette[]>(this.base + "/tous"); }
  creerTitre(d: DonneesTitre) { return this.http.post<TitreRecette>(this.base, d); }
  modifierTitre(id: number, d: DonneesTitre) { return this.http.put<void>(this.base + "/" + id, d); }
  supprimerTitre(id: number) { return this.http.delete<void>(this.base + "/" + id); }
  enregistrer(id: number) { return this.http.put<TitreRecette>(this.base + "/" + id + "/enregistrer", {}); }

  annuler(id: number, motif: string) {
    return this.http.post<AnnulationTitre>(this.base + "/" + id + "/annuler", { motif });
  }
  reduire(id: number, montantReduction: number, motif: string) {
    return this.http.post<ReductionTitre>(this.base + "/" + id + "/reduire", { montantReduction, motif });
  }
  listerAnnulations() { return this.http.get<AnnulationTitre[]>("/api/annulations-titres"); }
  listerReductions() { return this.http.get<ReductionTitre[]>("/api/reductions-titres"); }

  // ----- Encaissements -----
  encaisser(d: NouvelEncaissement) { return this.http.post<Encaissement>("/api/encaissements", d); }
  listerEncaissements() { return this.http.get<Encaissement[]>("/api/encaissements"); }

  // ----- Bordereaux de titres -----
  creerBordereau(titreIds: number[]) {
    return this.http.post<BordereauTitre>("/api/bordereaux-titres-recette", { titreIds });
  }
  listerBordereaux() { return this.http.get<BordereauTitre[]>("/api/bordereaux-titres-recette"); }
  supprimerBordereau(id: number) { return this.http.delete<void>("/api/bordereaux-titres-recette/" + id); }

  // ----- États -----
  etatDepenses(exerciceId: number) {
    return this.http.get<LigneEtatDepense[]>("/api/documents/etat-execution-depenses/" + exerciceId);
  }
  etatRecettes(exerciceId: number) {
    return this.http.get<LigneEtatRecette[]>("/api/documents/etat-execution-recettes/" + exerciceId);
  }
}
