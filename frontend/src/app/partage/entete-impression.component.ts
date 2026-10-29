import { DatePipe } from "@angular/common";
import { Component, HostListener, inject, input, signal } from "@angular/core";
import { AuthService } from "../core/auth.service";

// Bloc invisible à l'écran, affiché seulement sur la version imprimée
@Component({
  selector: "app-entete-impression",
  standalone: true,
  imports: [DatePipe],
  template: `
    <div class="entete-impression">
      <strong>ASN Technology, Système intégré de gestion budgétaire</strong><br>
      {{ titre() }}<br>
      Imprimé le {{ maintenant() | date: "dd/MM/yyyy 'à' HH:mm" }} par {{ auth.session()?.nom }}
    </div>
  `,
})
export class EnteteImpressionComponent {
  titre = input.required<string>();
  auth = inject(AuthService);
  maintenant = signal(new Date());

  @HostListener("window:beforeprint")
  avantImpression() { this.maintenant.set(new Date()); }
}
