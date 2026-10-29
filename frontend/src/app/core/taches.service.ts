import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Mandat, TitreRecette } from "./modeles";

@Injectable({ providedIn: "root" })
export class TachesService {
  private http = inject(HttpClient);

  mandatsEnAttente() {
    return this.http.get<Mandat[]>("/api/mandats/en-attente");
  }

  titresEdites() {
    return this.http.get<TitreRecette[]>("/api/titres-recette", { params: { statut: "EDITE" } });
  }
}
