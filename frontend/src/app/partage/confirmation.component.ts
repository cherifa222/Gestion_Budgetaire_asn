import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ConfirmationService } from "../core/confirmation.service";
import { AutoFocusDirective } from "./directives";

@Component({
  selector: "app-confirmation",
  standalone: true,
  imports: [FormsModule, AutoFocusDirective],
  template: `
    @if (service.demande(); as d) {
      <div class="voile" (keydown.escape)="annuler()">
        <div class="dialogue" [class.risque]="d.risque" role="alertdialog" aria-modal="true"
             aria-labelledby="dlg-titre" aria-describedby="dlg-message">
          <h2 id="dlg-titre">{{ d.titre }}</h2>
          <p id="dlg-message">{{ d.message }}</p>
          @if (d.motifObligatoire) {
            <label class="form-label" for="dlg-motif">{{ d.libelleMotif ?? "Motif" }}</label>
            <textarea id="dlg-motif" class="form-control" rows="3" appAutoFocus
                      [class.is-invalid]="erreurMotif()" [ngModel]="motif()"
                      (ngModelChange)="motif.set($event)"></textarea>
            @if (erreurMotif()) { <p class="message-champ">Le motif est obligatoire (3 caractères au moins).</p> }
          }
          <div class="actions">
            <button type="button" class="btn btn-secondaire" [appAutoFocus]="!d.motifObligatoire"
                    (click)="annuler()">Annuler</button>
            <button type="button" [class]="d.risque ? 'btn btn-risque' : 'btn btn-principal'"
                    (click)="confirmer(d.motifObligatoire ?? false)">
              {{ d.libelleConfirmer ?? "Confirmer" }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .voile { position: fixed; inset: 0; background: rgba(0, 0, 0, .55); z-index: 3000; display: flex;
      align-items: center; justify-content: center; padding: 1rem; }
    .dialogue { background: var(--surface); color: var(--texte); border: 1px solid var(--bordure);
      border-top: 5px solid var(--accent); width: min(32rem, 100%); padding: 1.25rem 1.5rem; }
    .dialogue.risque { border-top-color: var(--danger); }
    h2 { font-size: 1.2rem; margin: 0 0 .5rem; }
    .actions { display: flex; justify-content: flex-end; gap: .75rem; margin-top: 1.25rem; }
  `],
})
export class ConfirmationComponent {
  service = inject(ConfirmationService);
  motif = signal("");
  erreurMotif = signal(false);

  confirmer(motifObligatoire: boolean) {
    if (motifObligatoire && this.motif().trim().length < 3) {
      this.erreurMotif.set(true);
      return;
    }
    this.service.repondre(true, this.motif());
    this.remettreAZero();
  }

  annuler() {
    this.service.repondre(false);
    this.remettreAZero();
  }

  private remettreAZero() {
    this.motif.set("");
    this.erreurMotif.set(false);
  }
}
