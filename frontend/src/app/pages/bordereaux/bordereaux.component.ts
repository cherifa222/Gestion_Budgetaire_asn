import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { finalize, forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import { documentAnnulations, documentBordereau } from "../../core/documents";
import { GestionService } from "../../core/gestion.service";
import { MandatService } from "../../core/mandat.service";
import { AnnulationMandat, BordereauMandat, Mandat } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { OccupeDirective } from "../../partage/directives";

type Etat = "chargement" | "ok" | "echec";

@Component({
  selector: "app-bordereaux",
  standalone: true,
  imports: [DatePipe, DecimalPipe, OccupeDirective],
  template: `
    <h1 class="page-titre">Bordereaux et annulations</h1>
    <p class="page-sous">Regroupements de mandats signés et mandats annulés. Chaque document s'imprime seul.</p>

    <section class="bloc" aria-labelledby="t-liste">
      <h2 id="t-liste">Bordereaux de mandats</h2>
      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données.</p> }
      @else if (bordereaux().length === 0) { <p class="vide">Aucun bordereau pour le moment. Ils se créent depuis la page Mandats.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <thead><tr><th>N°</th><th>Date</th><th class="num">Mandats</th><th class="num">Total (FCFA)</th>
                       <th>Actions</th></tr></thead>
            <tbody>
              @for (b of bordereaux(); track b.id) {
                <tr>
                  <td>{{ b.id }}</td>
                  <td>{{ b.dateEmission | date: "dd/MM/yyyy" }}</td>
                  <td class="num">{{ mandatsDe(b.id).length }}</td>
                  <td class="num">{{ total(b.id) | number: "1.0-0" }}</td>
                  <td>
                    <div class="actions">
                      <button type="button" class="btn btn-secondaire btn-petit" (click)="imprimer(b)">Imprimer</button>
                      @if (estFinancier) {
                        <button type="button" class="btn btn-risque btn-petit" [appOccupe]="suppressionEnCours() === b.id"
                                (click)="supprimer(b)">Supprimer</button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <section class="bloc" aria-labelledby="t-annul">
      <div class="entete-bloc">
        <h2 id="t-annul">Annulations de mandats</h2>
        <button type="button" class="btn btn-secondaire btn-petit" [disabled]="annulations().length === 0"
                (click)="imprimerAnnulations()">Imprimer le bordereau d'annulation</button>
      </div>
      @if (etat() === "ok" && annulations().length === 0) { <p class="vide">Aucun mandat annulé.</p> }
      @else if (etat() === "ok") {
        <div class="defilement-x">
          <table class="tableau">
            <thead><tr><th>Date</th><th>N°</th><th>Mandat n°</th><th>Bénéficiaire</th>
                       <th class="num">Crédit restitué (FCFA)</th><th>Motif</th></tr></thead>
            <tbody>
              @for (a of annulations(); track a.id) {
                <tr>
                  <td>{{ a.date | date: "dd/MM/yyyy" }}</td>
                  <td>{{ a.id }}</td>
                  <td>{{ a.mandat.id }}</td>
                  <td>{{ a.mandat.tiers?.raisonSocialeOuNom }}</td>
                  <td class="num">{{ a.mandat.montant | number: "1.0-0" }}</td>
                  <td>{{ a.motif }}</td>
                </tr>
              }
            </tbody>
            <tfoot><tr><th colspan="4">Total restitué</th>
                       <td class="num"><strong>{{ totalAnnulations() | number: "1.0-0" }}</strong></td><td></td></tr></tfoot>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`
    .entete-bloc { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: .75rem; }
    .entete-bloc h2 { margin: 0; font-size: 1.15rem; }
  `],
})
export class BordereauxComponent implements OnInit {
  private service = inject(MandatService);
  private gestion = inject(GestionService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private documents = inject(DocumentService);
  private auth = inject(AuthService);

  estFinancier = this.auth.role() === "SERVICE_FINANCIER";

  bordereaux = signal<BordereauMandat[]>([]);
  mandats = signal<Mandat[]>([]);
  annulations = signal<AnnulationMandat[]>([]);
  etat = signal<Etat>("chargement");
  suppressionEnCours = signal<number | null>(null);

  totalAnnulations = computed(() => this.annulations()
    .reduce((somme, a) => somme + Number(a.mandat.montant), 0));

  ngOnInit() { this.charger(); }

  charger() {
    forkJoin({
      bordereaux: this.service.listerBordereaux(),
      mandats: this.service.lister(),
      annulations: this.service.listerAnnulations(),
    }).subscribe({
      next: r => {
        this.bordereaux.set(r.bordereaux);
        this.mandats.set(r.mandats);
        this.annulations.set(r.annulations);
        this.etat.set("ok");
      },
      error: () => this.etat.set("echec"),
    });
  }

  // Mandats rattachés à un bordereau, et leur total
  mandatsDe(bordereauId: number): Mandat[] {
    return this.mandats().filter(m => m.bordereauMandat?.id === bordereauId);
  }
  total(bordereauId: number): number {
    return this.mandatsDe(bordereauId).reduce((somme, m) => somme + Number(m.montant), 0);
  }

  imprimer(b: BordereauMandat) { this.documents.ouvrir(documentBordereau(b, this.mandatsDe(b.id))); }
  imprimerAnnulations() { this.documents.ouvrir(documentAnnulations(this.annulations())); }

  async supprimer(b: BordereauMandat) {
    if (this.suppressionEnCours() !== null) return;
    const r = await this.confirmation.demander({
      titre: "Supprimer le bordereau n° " + b.id + " ?",
      message: "Le bordereau sera supprimé. Ses " + this.mandatsDe(b.id).length
             + " mandat(s) restent signés et pourront être regroupés dans un autre bordereau.",
      libelleConfirmer: "Supprimer", risque: true,
    });
    if (!r.confirme) return;
    this.suppressionEnCours.set(b.id);
    this.gestion.supprimerBordereau(b.id).pipe(finalize(() => this.suppressionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes("Bordereau n° " + b.id + " supprimé."); this.charger(); },
      error: () => undefined,
    });
  }
}
