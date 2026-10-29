import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Observable, map } from "rxjs";
import { Exercice } from "./modeles";

@Injectable({ providedIn: "root" })
export class ExerciceService {
  private http = inject(HttpClient);
  private readonly base = "/api/exercices";

  lister(): Observable<Exercice[]> {
    return this.http.get<any[]>(this.base).pipe(
      map(liste => liste.map(e => this.normaliser(e)).sort((a, b) => b.annee - a.annee))
    );
  }

  creer(annee: number, dateDebut: string, dateFin: string): Observable<Exercice> {
    return this.http.post<any>(this.base, { annee, dateDebut, dateFin }).pipe(map(e => this.normaliser(e)));
  }

  soumettre(id: number) { return this.action(id, "soumettre"); }
  valider(id: number) { return this.action(id, "valider"); }
  cloturer(id: number) { return this.action(id, "cloturer"); }

  rejeter(id: number, motif: string): Observable<Exercice> {
    return this.http.put<any>(this.base + "/" + id + "/rejeter", { motif }).pipe(map(e => this.normaliser(e)));
  }

  private action(id: number, nom: string): Observable<Exercice> {
    return this.http.put<any>(this.base + "/" + id + "/" + nom, {}).pipe(map(e => this.normaliser(e)));
  }

  // Accepte "id" ou "numExercice" selon la version du backend
  private normaliser(e: any): Exercice {
    return {
      id: e.id ?? e.numExercice,
      annee: e.annee,
      dateDebut: e.dateDebut ?? null,
      dateFin: e.dateFin ?? null,
      statut: e.statut,
      motifRejet: e.motifRejet ?? null,
    };
  }
}
