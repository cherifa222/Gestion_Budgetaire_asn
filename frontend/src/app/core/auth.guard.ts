import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { AuthService } from "./auth.service";
import { Role } from "./modeles";

// Bloque l'accès aux pages privées si l'utilisateur n'est pas connecté
export const authGuard: CanActivateFn = (_route, etat) => {
  if (inject(AuthService).estConnecte()) return true;
  return inject(Router).createUrlTree(["/connexion"], { queryParams: { retour: etat.url } });
};

// Évite de réafficher la page de connexion à quelqu'un déjà connecté
export const dejaConnecteGuard: CanActivateFn = () => {
  return inject(AuthService).estConnecte() ? inject(Router).createUrlTree(["/accueil"]) : true;
};

// Réserve une page à certains rôles : roleGuard("DG", "SERVICE_FINANCIER")
export const roleGuard = (...roles: Role[]): CanActivateFn => () => {
  const role = inject(AuthService).role();
  if (role && roles.includes(role)) return true;
  return inject(Router).createUrlTree(["/acces-refuse"]);
};
