import { Component, inject } from "@angular/core";
import { ChargementService } from "../core/chargement.service";

@Component({
  selector: "app-barre-chargement",
  standalone: true,
  template: `
    @if (service.actif()) {
      <div class="piste no-print" role="progressbar" aria-label="Chargement en cours">
        <div class="barre"></div>
      </div>
    }
  `,
  styles: [`
    .piste { position: fixed; top: 0; left: 0; width: 100%; height: 3px; overflow: hidden; z-index: 5000; }
    .barre { height: 100%; width: 40%; background: var(--accent); animation: avance 1.1s ease-in-out infinite; }
    @keyframes avance { from { transform: translateX(-100%); } to { transform: translateX(250%); } }
  `],
})
export class BarreChargementComponent {
  service = inject(ChargementService);
}
