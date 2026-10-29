import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import { Role, Utilisateur } from "./modeles";

export interface NouvelUtilisateur { nom: string; login: string; motDePasse: string; role: Role; }

@Injectable({ providedIn: "root" })
export class UtilisateurService {
  private http = inject(HttpClient);
  private readonly base = "/api/utilisateurs";

  lister() { return this.http.get<Utilisateur[]>(this.base); }
  creer(donnees: NouvelUtilisateur) { return this.http.post<Utilisateur>(this.base, donnees); }
  verrouiller(id: number) { return this.http.put<void>(this.base + "/" + id + "/verrouiller", {}); }
  deverrouiller(id: number) { return this.http.put<void>(this.base + "/" + id + "/deverrouiller", {}); }
  reinitialiserMotDePasse(id: number, motDePasse: string) {
    return this.http.put<void>(this.base + "/" + id + "/mot-de-passe", { motDePasse });
  }
}
