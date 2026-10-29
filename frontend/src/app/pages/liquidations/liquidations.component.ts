import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Observable, finalize, forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { EngagementService } from "../../core/engagement.service";
import { DocumentService } from "../../core/document.service";
import { documentLiquidation } from "../../core/documents";
import { LiquidationService } from "../../core/liquidation.service";
import { MandatService } from "../../core/mandat.service";
import { EngagementDepense, Liquidation, Mandat } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";

const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

@Component({
  selector: "app-liquidations",
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, EtiquetteComponent,
            OccupeDirective],
  template: `
    <div class="d-flex justify-content-between align-items-start gap-3">
      <div>
        <h1 class="page-titre">Liquidations</h1>
        <p class="page-sous">De l'engagement au mandat : constatation du service fait, puis émission du mandat.</p>
      </div>
    </div>

    @if (estFinancier) {
      @if (cible(); as c) {
        <section class="bloc panneau-liquidation no-print" aria-labelledby="t-liquider">
          <h2 id="t-liquider">Liquider l'engagement n° {{ c.id }}</h2>
          <p>Bénéficiaire : <strong>{{ c.tiers.raisonSocialeOuNom }}</strong>. Ligne : {{ c.ligneBudgetaire.codeComplet }}.
             Montant engagé : <strong>{{ c.montantEngage | number: "1.0-0" }} FCFA</strong>.</p>
          <form [formGroup]="formulaire" (ngSubmit)="liquider()" novalidate>
            <div class="row g-3">
              <div class="col-md-5">
                <label class="form-label" for="liq-montant">Montant liquidé (FCFA)</label>
                <input id="liq-montant" type="number" min="1" step="1" class="form-control" formControlName="montant"
                       [class.is-invalid]="montantInvalide()">
                @if (montantInvalide()) { <p class="message-champ">{{ messageMontant() }}</p> }
              </div>
              <div class="col-md-7 d-flex align-items-end">
                <p class="mb-2">Reliquat restitué au disponible : <strong>{{ reliquat() | number: "1.0-0" }} FCFA</strong>
                   (montant engagé moins montant liquidé).</p>
              </div>
            </div>
            <div class="d-flex gap-2 mt-3">
              <button type="submit" class="btn btn-principal" [appOccupe]="liquidationEnCours()">Liquider</button>
              <button type="button" class="btn btn-secondaire" (click)="fermer()">Annuler</button>
            </div>
          </form>
        </section>
      }

      <section class="bloc no-print" aria-labelledby="t-aliquider">
        <h2 id="t-aliquider">Engagements à liquider</h2>
        @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
        @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données.</p> }
        @else if (aLiquider().length === 0) { <p class="vide">Aucun engagement en attente de liquidation.</p> }
        @else {
          <div class="defilement-x">
            <table class="tableau">
              <thead><tr><th>N°</th><th>Date</th><th>Ligne</th><th>Bénéficiaire</th>
                         <th class="num">Montant engagé (FCFA)</th><th>Action</th></tr></thead>
              <tbody>
                @for (e of aLiquider(); track e.id) {
                  <tr>
                    <td>{{ e.id }}</td>
                    <td>{{ e.dateEngagement | date: "dd/MM/yyyy" }}</td>
                    <td>{{ e.ligneBudgetaire.codeComplet }}  {{ e.ligneBudgetaire.libelle }}</td>
                    <td>{{ e.tiers.raisonSocialeOuNom }}</td>
                    <td class="num">{{ e.montantEngage | number: "1.0-0" }}</td>
                    <td><button type="button" class="btn btn-principal btn-petit" (click)="ouvrir(e)">Liquider</button></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    <section class="bloc" aria-labelledby="t-liquidations">
      <h2 id="t-liquidations">Liquidations et mandats</h2>
      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données.</p> }
      @else if (liquidations().length === 0) { <p class="vide">Aucune liquidation pour le moment.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>Du plus récent au plus ancien</caption>
            <thead><tr><th>N°</th><th>Date</th><th>Engagement</th><th>Bénéficiaire</th>
                       <th class="num">Montant liquidé (FCFA)</th><th>Mandat</th><th class="no-print">Document</th></tr></thead>
            <tbody>
              @for (l of liquidations(); track l.id) {
                <tr>
                  <td>{{ l.id }}</td>
                  <td>{{ l.datePreparation | date: "dd/MM/yyyy" }}</td>
                  <td>n° {{ l.engagementDepense.id }}</td>
                  <td>{{ l.engagementDepense.tiers.raisonSocialeOuNom }}</td>
                  <td class="num">{{ l.montantLiquide | number: "1.0-0" }}</td>
                  <td>
                    @if (mandatDe(l); as m) {
                      Mandat n° {{ m.id }} <app-etiquette [statut]="m.statut" />
                    } @else if (estFinancier) {
                      <button type="button" class="btn btn-principal btn-petit no-print"
                              [appOccupe]="actionEnCours() === l.id" (click)="emettre(l)">Émettre le mandat</button>
                    } @else {
                      Pas encore de mandat
                    }
                  </td>
                  <td class="no-print"><button type="button" class="btn btn-secondaire btn-petit"
                      (click)="imprimer(l)">Imprimer</button></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`.panneau-liquidation { border-color: var(--accent); }`],
})

export class LiquidationsComponent implements OnInit {
  private auth = inject(AuthService);
  private engagementService = inject(EngagementService);
  private liquidationService = inject(LiquidationService);
  private mandatService = inject(MandatService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private documents = inject(DocumentService);

  estFinancier = this.auth.role() === "SERVICE_FINANCIER";

  engagements = signal<EngagementDepense[]>([]);
  liquidations = signal<Liquidation[]>([]);
  mandats = signal<Mandat[]>([]);
  etat = signal<Etat>("chargement");
  cible = signal<EngagementDepense | null>(null);
  liquidationEnCours = signal(false);
  actionEnCours = signal<number | null>(null);

  formulaire = new FormGroup({
    montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  aLiquider = computed(() => this.engagements().filter(e => e.statut === "ENGAGE"));

  ngOnInit() { this.charger(); }

  imprimer(l: Liquidation) { this.documents.ouvrir(documentLiquidation(l, this.mandatDe(l))); }

  // Mandat déjà émis pour cette liquidation, s'il existe
  mandatDe(l: Liquidation): Mandat | undefined {
    return this.mandats().find(m => m.liquidation?.id === l.id);
  }

  // ----- Formulaire de liquidation -----
  montantInvalide() {
    const c = this.formulaire.controls.montant;
    return c.invalid && (c.touched || c.dirty);
  }
  messageMontant(): string {
    const erreurs = this.formulaire.controls.montant.errors;
    if (erreurs?.["max"]) return "Le montant liquidé ne peut pas dépasser le montant engagé (RG29).";
    return "Saisissez un montant entier supérieur à zéro.";
  }
  reliquat(): number {
    const c = this.cible();
    if (!c) return 0;
    return Number(c.montantEngage) - Number(this.formulaire.controls.montant.value ?? 0);
  }

  ouvrir(e: EngagementDepense) {
    const champ = this.formulaire.controls.montant;
    champ.setValidators([Validators.required, Validators.min(1), Validators.max(Number(e.montantEngage))]);
    champ.setValue(Number(e.montantEngage));   // on propose la liquidation totale
    champ.markAsUntouched();
    this.cible.set(e);
    setTimeout(() => document.getElementById("liq-montant")?.focus(), 0);
  }

  fermer() { this.cible.set(null); }

  // ----- Chargement -----
  charger() {
    forkJoin({
      engagements: this.engagementService.lister(),
      liquidations: this.liquidationService.lister(),
      mandats: this.mandatService.lister(),
    }).subscribe({
      next: r => {
        this.engagements.set(r.engagements);
        this.liquidations.set(r.liquidations);
        this.mandats.set(r.mandats);
        this.etat.set("ok");
      },
      error: () => this.etat.set("echec"),
    });
  }

  // ----- Actions -----
  async liquider() {
    const c = this.cible();
    if (!c || this.liquidationEnCours()) return;
    if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
    const montant = Number(this.formulaire.controls.montant.value);
    const reliquat = Number(c.montantEngage) - montant;

    const r = await this.confirmation.demander({
      titre: "Liquider l'engagement n° " + c.id + " ?",
      message: "Montant liquidé : " + formater(montant) + " FCFA. "
             + (reliquat > 0
                 ? "Le reliquat de " + formater(reliquat) + " FCFA sera restitué au disponible de la ligne. "
                 : "L'engagement est liquidé en totalité. ")
             + "L'engagement passera au statut Liquidé.",
      libelleConfirmer: "Liquider",
    });
    if (!r.confirme) return;

    this.liquidationEnCours.set(true);
    this.liquidationService.liquider(c.id, montant)
      .pipe(finalize(() => this.liquidationEnCours.set(false)))
      .subscribe({
        next: l => {
          this.notification.succes("Liquidation n° " + l.id + " enregistrée. Vous pouvez maintenant émettre le mandat.");
          this.fermer();
          this.charger();
        },
        error: () => undefined,   // refus (RG29, statut) déjà affiché par l'intercepteur
      });
  }

  async emettre(l: Liquidation) {
    const r = await this.confirmation.demander({
      titre: "Émettre le mandat de la liquidation n° " + l.id + " ?",
      message: "Un mandat de " + formater(Number(l.montantLiquide)) + " FCFA sera émis au profit de "
             + l.engagementDepense.tiers.raisonSocialeOuNom + ". Il devra ensuite être signé par le Directeur général.",
      libelleConfirmer: "Émettre le mandat",
    });
    if (r.confirme) {
      this.executer(l.id, this.mandatService.emettre(l.id),
        m => "Mandat n° " + m.id + " émis. Il attend la signature du Directeur général.");
    }
  }

  private executer(id: number, appel: Observable<Mandat>, message: (m: Mandat) => string) {
    if (this.actionEnCours() !== null) return;
    this.actionEnCours.set(id);
    appel.pipe(finalize(() => this.actionEnCours.set(null))).subscribe({
      next: m => { this.notification.succes(message(m)); this.charger(); },
      error: () => undefined,
    });
  }
}
