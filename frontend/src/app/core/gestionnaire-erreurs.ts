import { ErrorHandler, Injectable, Injector, inject } from "@angular/core";
import { ErreurApi } from "./erreur-api";
import { NotificationService } from "./notification.service";

// Reçoit toute erreur JavaScript non attrapée : on la garde en console et on prévient l'utilisateur.
@Injectable()
export class GestionnaireErreurs implements ErrorHandler {
  private injector = inject(Injector);

  handleError(erreur: unknown): void {
    console.error(erreur);
    if (erreur instanceof ErreurApi) return;   // déjà signalée par l'intercepteur HTTP
    this.injector.get(NotificationService).erreur(
      "Une erreur inattendue est survenue. Rechargez la page. Si elle persiste, contactez l'administrateur."
    );
  }
}
