import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { CodeLibelle } from "./nomenclature.service";

export type NiveauNomenclature = "titre" | "chapitre" | "article" | "paragraphe";

// Modifications et suppressions : toutes les règles sont contrôlées par le serveur
@Injectable({ providedIn: "root" })
export class GestionService {
  private http = inject(HttpClient);

  private urlNomenclature(niveau: NiveauNomenclature, id: number): string {
    switch (niveau) {
      case "titre": return "/api/titres/" + id;
      case "chapitre": return "/api/titres/chapitres/" + id;
      case "article": return "/api/titres/articles/" + id;
      default: return "/api/titres/paragraphes/" + id;
    }
  }

  modifierNomenclature(niveau: NiveauNomenclature, id: number, donnees: CodeLibelle) {
    return this.http.put<void>(this.urlNomenclature(niveau, id), donnees);
  }
  supprimerNomenclature(niveau: NiveauNomenclature, id: number) {
    return this.http.delete<void>(this.urlNomenclature(niveau, id));
  }

  modifierLigne(id: number, donnees: { libelle: string; montantPrevisionnel: number }) {
    return this.http.put<void>("/api/lignes-budgetaires/" + id, donnees);
  }
  supprimerLigne(id: number) { return this.http.delete<void>("/api/lignes-budgetaires/" + id); }

  supprimerExercice(id: number) { return this.http.delete<void>("/api/exercices/" + id); }

  modifierMandat(id: number, donnees: { objet: string | null; dateEmission: string }) {
    return this.http.put<void>("/api/mandats/" + id, donnees);
  }
  supprimerMandat(id: number) { return this.http.delete<void>("/api/mandats/" + id); }

  supprimerBordereau(id: number) { return this.http.delete<void>("/api/bordereaux-mandats/" + id); }
  supprimerTiers(id: number) { return this.http.delete<void>("/api/tiers/" + id); }
  supprimerUtilisateur(id: number) { return this.http.delete<void>("/api/utilisateurs/" + id); }
}
