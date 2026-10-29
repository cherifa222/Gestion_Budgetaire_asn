import { registerLocaleData } from "@angular/common";
import { provideHttpClient, withInterceptors } from "@angular/common/http";
import localeFr from "@angular/common/locales/fr";
import { ApplicationConfig, ErrorHandler, LOCALE_ID } from "@angular/core";
import { TitleStrategy, provideRouter } from "@angular/router";
import { routes } from "./app.routes";
import { GestionnaireErreurs } from "./core/gestionnaire-erreurs";
import { chargementInterceptor, erreurInterceptor, jetonInterceptor } from "./core/intercepteurs";
import { TitreStrategie } from "./core/titre-strategie";

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(withInterceptors([chargementInterceptor, jetonInterceptor, erreurInterceptor])),
    { provide: LOCALE_ID, useValue: "fr" },
    { provide: TitleStrategy, useExisting: TitreStrategie },
    { provide: ErrorHandler, useClass: GestionnaireErreurs },
  ],
};
