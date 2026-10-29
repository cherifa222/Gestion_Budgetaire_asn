import { HttpClient } from "@angular/common/http";
import { Injectable, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { Observable, map, tap } from "rxjs";
import { ReponseConnexion, Role, Session } from "./modeles";

@Injectable({ providedIn: "root" })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private readonly CLE = "sigb.session";

  readonly session = signal<Session | null>(this.lireSession());

  connexion(login: string, motDePasse: string): Observable<Session> {
    return this.http.post<ReponseConnexion>("/api/auth/login", { login, motDePasse }).pipe(
      map(rep => ({
        token: rep.token, role: rep.role, nom: rep.nom, login,
        expiration: this.expirationDe(rep.token),
      })),
      tap(session => {
        sessionStorage.setItem(this.CLE, JSON.stringify(session));
        this.session.set(session);
      })
    );
  }

  estConnecte(): boolean {
    const s = this.session();
    return !!s && s.expiration > Date.now();
  }

  role(): Role | null { return this.session()?.role ?? null; }

  deconnexion(message?: string) {
    sessionStorage.removeItem(this.CLE);
    this.session.set(null);
    this.router.navigate(["/connexion"], { queryParams: message ? { message } : {} });
  }

  private lireSession(): Session | null {
    try {
      const brut = sessionStorage.getItem(this.CLE);
      if (!brut) return null;
      const s: Session = JSON.parse(brut);
      return s.expiration > Date.now() ? s : null;
    } catch { return null; }
  }

  // Le jeton JWT contient sa date d'expiration (champ exp, en secondes)
  private expirationDe(token: string): number {
    try {
      const charge = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      return JSON.parse(atob(charge)).exp * 1000;
    } catch { return Date.now() + 10 * 60 * 60 * 1000; }   // 10 h, comme le backend
  }
}
