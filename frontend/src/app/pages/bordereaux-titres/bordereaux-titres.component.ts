import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { finalize, forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import {
  documentAnnulationsTitres, documentBordereauTitres, documentReductionsTitres,
} from "../../core/documents";
import { AnnulationTitre, BordereauTitre, ReductionTitre, TitreRecette } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { RecetteService } from "../../core/recette.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";

const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

@Component({
  selector: "app-bordereaux-titres",
  standalone: true,
  imports: [DatePipe, DecimalPipe, EtiquetteComponent, OccupeDirective],
  template: `
    <h1 class="page-titre">Bordereaux de titres de recette</h1>
    <p class="page-sous">Regroupement des titres enregistrés, bordereaux d'annulation et de réduction. Chaque document s'imprime seul.</p>

    @if (estFinancier) {
      <section class="bloc no-print" aria-labelledby="t-selection">
        <h2 id="t-selection">Titres à regrouper</h2>
        <p class="aide-champ">Seuls les titres enregistrés, non annulés et pas encore dans un bordereau peuvent être cochés.</p>
        @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
        @else if (libres().length === 0) { <p class="vide">Aucun titre disponible pour un bordereau.</p> }
        @else {
          @if (selection().length > 0) {
            <div class="message" role="status">
              {{ selection().length }} titre(s) sélectionné(s), total <strong>{{ totalSelection() | number: "1.0-0" }} FCFA</strong>.
              <button type="button" class="btn btn-principal btn-petit ms-2" [appOccupe]="creationEnCours()"
                      (click)="creerBordereau()">Créer le bordereau</button>
              <button type="button" class="btn btn-secondaire btn-petit ms-2" (click)="selection.set([])">Tout désélectionner</button>
            </div>
          }
          <div class="defilement-x">
            <table class="tableau">
              <thead>
                <tr><th><span class="visually-hidden">Sélection</span></th><th>Référence</th><th>Débiteur</th>
                    <th>Ligne</th><th class="num">Montant exigible (FCFA)</th><th>Statut</th></tr>
              </thead>
              <tbody>
                @for (t of libres(); track t.id) {
                  <tr>
                    <td><input type="checkbox" class="form-check-input" [checked]="selection().includes(t.id)"
                               (change)="basculer(t.id)" [attr.aria-label]="'Sélectionner le titre ' + t.numTitre"></td>
                    <td>{{ t.numTitre }}</td>
                    <td>{{ t.tiers?.raisonSocialeOuNom }}</td>
                    <td>{{ t.ligneBudgetaire?.codeComplet }}</td>
                    <td class="num">{{ t.montantInitial | number: "1.0-0" }}</td>
                    <td><app-etiquette [statut]="t.statut" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    <section class="bloc" aria-labelledby="t-liste">
      <h2 id="t-liste">Bordereaux de titres</h2>
      @if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données.</p> }
      @else if (etat() === "ok" && bordereaux().length === 0) { <p class="vide">Aucun bordereau pour le moment.</p> }
      @else if (etat() === "ok") {
        <div class="defilement-x">
          <table class="tableau">
            <thead><tr><th>N°</th><th>Date</th><th class="num">Titres</th><th class="num">Total (FCFA)</th><th class="no-print">Actions</th></tr></thead>
            <tbody>
              @for (b of bordereaux(); track b.id) {
                <tr>
                  <td>{{ b.id }}</td>
                  <td>{{ b.dateEmission | date: "dd/MM/yyyy" }}</td>
                  <td class="num">{{ titresDe(b.id).length }}</td>
                  <td class="num">{{ total(b.id) | number: "1.0-0" }}</td>
                  <td class="no-print">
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
        <h2 id="t-annul">Annulations de titres</h2>
        <button type="button" class="btn btn-secondaire btn-petit no-print" [disabled]="annulations().length === 0"
                (click)="imprimerAnnulations()">Imprimer le bordereau d'annulation</button>
      </div>
      @if (etat() === "ok" && annulations().length === 0) { <p class="vide">Aucun titre annulé.</p> }
      @else if (etat() === "ok") {
        <div class="defilement-x">
          <table class="tableau">
            <thead><tr><th>Date</th><th>Titre</th><th>Débiteur</th><th class="num">Montant (FCFA)</th><th>Motif</th></tr></thead>
            <tbody>
              @for (a of annulations(); track a.id) {
                <tr>
                  <td>{{ a.date | date: "dd/MM/yyyy" }}</td>
                  <td>{{ a.titreRecette.numTitre }}</td>
                  <td>{{ a.titreRecette.tiers?.raisonSocialeOuNom }}</td>
                  <td class="num">{{ a.titreRecette.montantInitial | number: "1.0-0" }}</td>
                  <td>{{ a.motif }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <section class="bloc" aria-labelledby="t-red">
      <div class="entete-bloc">
        <h2 id="t-red">Réductions de titres</h2>
        <button type="button" class="btn btn-secondaire btn-petit no-print" [disabled]="reductions().length === 0"
                (click)="imprimerReductions()">Imprimer le bordereau de réduction</button>
      </div>
      @if (etat() === "ok" && reductions().length === 0) { <p class="vide">Aucune réduction accordée.</p> }
      @else if (etat() === "ok") {
        <div class="defilement-x">
          <table class="tableau">
            <thead><tr><th>Date</th><th>Titre</th><th>Débiteur</th><th class="num">Réduction (FCFA)</th><th>Motif</th></tr></thead>
            <tbody>
              @for (r of reductions(); track r.id) {
                <tr>
                  <td>{{ r.date | date: "dd/MM/yyyy" }}</td>
                  <td>{{ r.titreRecette.numTitre }}</td>
                  <td>{{ r.titreRecette.tiers?.raisonSocialeOuNom }}</td>
                  <td class="num">{{ r.montantReduction | number: "1.0-0" }}</td>
                  <td>{{ r.motif }}</td>
                </tr>
              }
            </tbody>
            <tfoot><tr><th colspan="3">Total des réductions</th>
                       <td class="num"><strong>{{ totalReductions() | number: "1.0-0" }}</strong></td><td></td></tr></tfoot>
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
export class BordereauxTitresComponent implements OnInit {
  private auth = inject(AuthService);
  private service = inject(RecetteService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private documents = inject(DocumentService);

  estFinancier = this.auth.role() === "SERVICE_FINANCIER";

  titres = signal<TitreRecette[]>([]);
  bordereaux = signal<BordereauTitre[]>([]);
  annulations = signal<AnnulationTitre[]>([]);
  reductions = signal<ReductionTitre[]>([]);
  etat = signal<Etat>("chargement");
  selection = signal<number[]>([]);
  creationEnCours = signal(false);
  suppressionEnCours = signal<number | null>(null);

  // Titres que l'on peut encore regrouper
  libres = computed(() => this.titres().filter(t =>
    t.statut !== "EDITE" && t.statut !== "ANNULE" && !t.bordereauTitreRecette));
  totalSelection = computed(() => this.titres()
    .filter(t => this.selection().includes(t.id))
    .reduce((s, t) => s + Number(t.montantInitial), 0));
  totalReductions = computed(() => this.reductions().reduce((s, r) => s + Number(r.montantReduction), 0));

  ngOnInit() { this.charger(); }

  charger() {
    forkJoin({
      titres: this.service.listerTitres(),
      bordereaux: this.service.listerBordereaux(),
      annulations: this.service.listerAnnulations(),
      reductions: this.service.listerReductions(),
    }).subscribe({
      next: r => {
        this.titres.set(r.titres);
        this.bordereaux.set(r.bordereaux);
        this.annulations.set(r.annulations);
        this.reductions.set(r.reductions);
        this.selection.set([]);
        this.etat.set("ok");
      },
      error: () => this.etat.set("echec"),
    });
  }

  titresDe(bordereauId: number): TitreRecette[] {
    return this.titres().filter(t => t.bordereauTitreRecette?.id === bordereauId);
  }
  total(bordereauId: number): number {
    return this.titresDe(bordereauId).reduce((s, t) => s + Number(t.montantInitial), 0);
  }

  basculer(id: number) {
    this.selection.update(liste => liste.includes(id) ? liste.filter(x => x !== id) : [...liste, id]);
  }

  imprimer(b: BordereauTitre) { this.documents.ouvrir(documentBordereauTitres(b, this.titresDe(b.id))); }
  imprimerAnnulations() { this.documents.ouvrir(documentAnnulationsTitres(this.annulations())); }
  imprimerReductions() { this.documents.ouvrir(documentReductionsTitres(this.reductions())); }

  async creerBordereau() {
    if (this.creationEnCours() || this.selection().length === 0) return;
    const nombre = this.selection().length;
    const r = await this.confirmation.demander({
      titre: "Créer un bordereau ?",
      message: nombre + " titre(s), pour un total de " + formater(this.totalSelection()) + " FCFA, seront regroupés dans un bordereau.",
      libelleConfirmer: "Créer le bordereau",
    });
    if (!r.confirme) return;
    this.creationEnCours.set(true);
    this.service.creerBordereau(this.selection())
      .pipe(finalize(() => this.creationEnCours.set(false)))
      .subscribe({
        next: b => {
          this.notification.succes("Bordereau n° " + b.id + " créé avec " + nombre + " titre(s).");
          this.charger();
        },
        error: () => undefined,
      });
  }

  async supprimer(b: BordereauTitre) {
    if (this.suppressionEnCours() !== null) return;
    const r = await this.confirmation.demander({
      titre: "Supprimer le bordereau n° " + b.id + " ?",
      message: "Le bordereau sera supprimé. Ses " + this.titresDe(b.id).length
             + " titre(s) restent enregistrés et pourront être regroupés dans un autre bordereau.",
      libelleConfirmer: "Supprimer", risque: true,
    });
    if (!r.confirme) return;
    this.suppressionEnCours.set(b.id);
    this.service.supprimerBordereau(b.id).pipe(finalize(() => this.suppressionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes("Bordereau n° " + b.id + " supprimé."); this.charger(); },
      error: () => undefined,
    });
  }
}
