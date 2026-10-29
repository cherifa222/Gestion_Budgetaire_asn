import { HttpErrorResponse, HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { EMPTY, catchError, finalize, throwError } from "rxjs";
import { AuthService } from "./auth.service";
import { ChargementService } from "./chargement.service";
import { ErreurApi } from "./erreur-api";
import { NotificationService } from "./notification.service";

const estRouteConnexion = (url: string) => url.startsWith("/api/auth/");

// 1. Compte les requêtes en cours pour la barre de chargement
export const chargementInterceptor: HttpInterceptorFn = (req, next) => {
  const chargement = inject(ChargementService);
  chargement.debut();
  return next(req).pipe(finalize(() => chargement.fin()));
};

// 2. Ajoute le jeton à chaque appel vers l'API (sauf la connexion)
export const jetonInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const session = auth.session();
  if (session && req.url.startsWith("/api/") && !estRouteConnexion(req.url)) {
    if (!auth.estConnecte()) {
      auth.deconnexion("Votre session a expiré. Reconnectez-vous.");
      return EMPTY;
    }
    req = req.clone({ setHeaders: { Authorization: "Bearer " + session.token } });
  }
  return next(req);
};

function messageDe(err: HttpErrorResponse): string {
  if ([0, 502, 503, 504].includes(err.status)) {
    return "Le serveur ne répond pas. Vérifiez que le backend (IntelliJ) et PostgreSQL sont démarrés.";
  }
  const corps = err.error;
  if (corps && typeof corps === "object" && typeof corps.erreur === "string") return corps.erreur;
  if (err.status === 403) return "Vous n'avez pas les droits nécessaires pour cette action.";
  return "Une erreur est survenue (code " + err.status + ").";
}

// 3. Transforme les erreurs HTTP en messages lisibles et les affiche une seule fois
export const erreurInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const notification = inject(NotificationService);
  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const message = messageDe(err);
      if (!estRouteConnexion(req.url)) {
        // Ton backend répond 403 (et non 401) quand le jeton est expiré ou invalide
        if (err.status === 401 || (err.status === 403 && !auth.estConnecte())) {
          auth.deconnexion("Votre session a expiré. Reconnectez-vous.");
        } else {
          notification.erreur(message);
        }
      }
      return throwError(() => new ErreurApi(err.status, message));
    })
  );
};
