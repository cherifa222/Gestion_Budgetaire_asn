import { Component } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { ApercuDocumentComponent } from "./partage/apercu-document.component";
import { BarreChargementComponent } from "./partage/barre-chargement.component";
import { ConfirmationComponent } from "./partage/confirmation.component";
import { RetourHautComponent } from "./partage/retour-haut.component";
import { ToastsComponent } from "./partage/toasts.component";

@Component({
  selector: "app-root",
  standalone: true,
  imports: [RouterOutlet, BarreChargementComponent, ConfirmationComponent, RetourHautComponent,
            ToastsComponent, ApercuDocumentComponent],
  template: `
    <app-barre-chargement />
    <router-outlet />
    <app-toasts />
    <app-confirmation />
    <app-apercu-document />
    <app-retour-haut />
  `,
})
export class AppComponent {}
