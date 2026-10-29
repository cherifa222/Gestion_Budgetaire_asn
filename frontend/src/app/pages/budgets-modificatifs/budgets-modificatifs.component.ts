import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { AbstractControl, FormArray, FormControl, FormGroup, ReactiveFormsModule,
         ValidationErrors, Validators } from "@angular/forms";
import { Observable, finalize } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { BudgetModificatifService } from "../../core/budget-modificatif.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import { documentBudgetModificatif } from "../../core/documents";
import { ExerciceService } from "../../core/exercice.service";
import { LigneService } from "../../core/ligne.service";
import { LIBELLE_AJUSTEMENT } from "../../core/libelles";
import { BudgetModificatif, Exercice, Impact, LigneBudgetaire, SensAjustement } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";

// Une même ligne budgétaire ne doit pas apparaître deux fois dans le même budget modificatif
function lignesDistinctes(g: AbstractControl): ValidationErrors | null {
  const rangees: { ligneId: number | null }[] = g.get("impacts")?.value ?? [];
  const ids = rangees.map(r => r.ligneId).filter(id => id !== null);
  return new Set(ids).size < ids.length ? { doublon: true } : null;
}

@Component({
  selector: "app-budgets-modificatifs",
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, EtiquetteComponent,
            OccupeDirective],
  template: `
    <div class="d-flex justify-content-between align-items-start gap-3">
      <div>
        <h1 class="page-titre">Budgets modificatifs</h1>
        <p class="page-sous">Ajustements du budget en cours d'exercice, soumis au Directeur général.</p>
      </div>
    </div>

    @if (estFinancier) {
      <section class="bloc no-print" aria-labelledby="t-nouveau">
        <h2 id="t-nouveau">Nouveau budget modificatif</h2>
        @if (exercicesValides().length === 0) {
          <p class="message message-alerte">Un budget modificatif ne porte que sur un exercice validé par le Directeur général. Aucun exercice validé pour le moment.</p>
        }
        <form [formGroup]="formulaire" (ngSubmit)="soumettre()" novalidate>
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label" for="bm-exercice">Exercice</label>
              <select id="bm-exercice" class="form-select" formControlName="exerciceId" [class.is-invalid]="invalide('exerciceId')">
                <option [ngValue]="null">Choisir</option>
                @for (e of exercicesValides(); track e.id) { <option [ngValue]="e.id">{{ e.annee }}</option> }
              </select>
              @if (invalide('exerciceId')) { <p class="message-champ">Choisissez un exercice.</p> }
            </div>
            <div class="col-md-9">
              <label class="form-label" for="bm-motif">Motif de l'ajustement</label>
              <input id="bm-motif" class="form-control" formControlName="motif" autocomplete="off" [class.is-invalid]="invalide('motif')">
              @if (invalide('motif')) { <p class="message-champ">Indiquez le motif (5 caractères au moins).</p> }
            </div>
          </div>

          <h3 class="sous-titre mt-4">Lignes à ajuster</h3>
          <div formArrayName="impacts">
            @for (ligne of impacts.controls; track $index; let i = $index) {
              <div class="row g-3 mb-3" [formGroupName]="i">
                <div class="col-md-5">
                  <label class="form-label" [attr.for]="'bm-ligne-' + i">Ligne {{ i + 1 }}</label>
                  <select class="form-select" [id]="'bm-ligne-' + i" formControlName="ligneId" [class.is-invalid]="champInvalide(ligne, 'ligneId')">
                    <option [ngValue]="null">Choisir une ligne</option>
                    @for (l of lignes(); track l.id) { <option [ngValue]="l.id">{{ l.codeComplet }}  {{ l.libelle }}</option> }
                  </select>
                  @if (champInvalide(ligne, 'ligneId')) { <p class="message-champ">Choisissez une ligne.</p> }
                  @if (ligneDe(ligne.controls.ligneId.value); as l) {
                    <p class="aide-champ">Prévisionnel : {{ l.montantPrevisionnel | number: "1.0-0" }}. Disponible : {{ l.montantDisponible | number: "1.0-0" }}.</p>
                  }
                </div>
                <div class="col-md-3">
                  <label class="form-label" [attr.for]="'bm-sens-' + i">Sens</label>
                  <select class="form-select" [id]="'bm-sens-' + i" formControlName="sens" [class.is-invalid]="champInvalide(ligne, 'sens')">
                    <option [ngValue]="null">Choisir</option>
                    <option [ngValue]="'DIMINUTION'">Diminution</option>
                    <option [ngValue]="'AUGMENTATION'">Augmentation</option>
                  </select>
                  @if (champInvalide(ligne, 'sens')) { <p class="message-champ">Choisissez le sens.</p> }
                </div>
                <div class="col-md-3">
                  <label class="form-label" [attr.for]="'bm-montant-' + i">Montant (FCFA)</label>
                  <input type="number" min="1" step="1" class="form-control" [id]="'bm-montant-' + i" formControlName="montant"
                         [class.is-invalid]="champInvalide(ligne, 'montant')">
                  @if (champInvalide(ligne, 'montant')) { <p class="message-champ">Montant entier supérieur à zéro.</p> }
                </div>
                <div class="col-md-1 d-flex align-items-end">
                  <button type="button" class="btn btn-secondaire btn-petit" [disabled]="impacts.length <= 1"
                          (click)="retirerLigne(i)">Retirer</button>
                </div>
              </div>
            }
          </div>

          @if (formulaire.hasError('doublon')) {
            <p class="message-champ">Une même ligne ne peut figurer qu'une seule fois dans un budget modificatif.</p>
          }
          <button type="button" class="btn btn-secondaire btn-petit" (click)="ajouterLigne()">Ajouter une ligne</button>

          <p class="synthese mt-3">
            Augmentations : <strong>{{ totalAugmentations() | number: "1.0-0" }}</strong>.
            Diminutions : <strong>{{ totalDiminutions() | number: "1.0-0" }}</strong>. {{ messageEquilibre() }}
          </p>
          <button type="submit" class="btn btn-principal" [appOccupe]="envoiEnCours()">Soumettre au Directeur général</button>
        </form>
      </section>
    }

    <section class="bloc" aria-labelledby="t-liste">
      <h2 id="t-liste">Budgets modificatifs enregistrés</h2>
      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger la liste.</p> }
      @else if (liste().length === 0) { <p class="vide">Aucun budget modificatif pour le moment.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>Du plus récent au plus ancien</caption>
            <thead>
              <tr><th>N°</th><th>Date</th><th>Exercice</th><th>Motif</th><th>Statut</th><th class="num">Lignes</th>
                  <th class="no-print">Actions</th></tr>
            </thead>
            <tbody>
              @for (bm of liste(); track bm.id) {
                <tr>
                  <td>{{ bm.id }}</td>
                  <td>{{ bm.date | date: "dd/MM/yyyy" }}</td>
                  <td>{{ bm.exercice?.annee }}</td>
                  <td>{{ bm.motif }}</td>
                  <td>
                    <app-etiquette [statut]="bm.statut" />
                    @if (bm.statut === "VALIDE" && bm.validateur) { <br><small>par {{ bm.validateur.nom }}</small> }
                    @if (bm.statut === "REJETE") { <br><small>Motif du rejet : {{ bm.motifRejet }}</small> }
                  </td>
                  <td class="num">{{ bm.impacts.length }}</td>
                  <td class="no-print">
                    <div class="actions">
                      <button type="button" class="btn btn-secondaire btn-petit" [attr.aria-expanded]="detail() === bm.id"
                              (click)="basculer(bm.id)">{{ detail() === bm.id ? "Masquer le détail" : "Voir le détail" }}</button>
                      <button type="button" class="btn btn-secondaire btn-petit" (click)="imprimer(bm)">Imprimer</button>
                      @if (estDG && bm.statut === "SOUMIS") {
                        <button type="button" class="btn btn-principal btn-petit" [appOccupe]="actionEnCours() === bm.id"
                                (click)="valider(bm)">Valider</button>
                        <button type="button" class="btn btn-risque btn-petit" [appOccupe]="actionEnCours() === bm.id"
                                (click)="rejeter(bm)">Rejeter</button>
                      }
                    </div>
                  </td>
                </tr>
                @if (detail() === bm.id) {
                  <tr>
                    <td colspan="7" class="cellule-detail">
                      <table class="tableau">
                        <caption>Lignes impactées par le budget modificatif n° {{ bm.id }}</caption>
                        <thead>
                          <tr><th>Ligne</th><th>Sens</th><th class="num">Ajustement</th>
                              <th class="num">Prévisionnel actuel</th>
                              @if (bm.statut === "SOUMIS") { <th class="num">Après validation</th> }</tr>
                        </thead>
                        <tbody>
                          @for (i of bm.impacts; track i.id) {
                            <tr>
                              <td>{{ i.ligneBudgetaire.codeComplet }}  {{ i.ligneBudgetaire.libelle }}</td>
                              <td>{{ libelleAjustement[i.sens] }}</td>
                              <td class="num">{{ i.montantAjustement | number: "1.0-0" }}</td>
                              <td class="num">{{ i.ligneBudgetaire.montantPrevisionnel | number: "1.0-0" }}</td>
                              @if (bm.statut === "SOUMIS") {
                                <td class="num">
                                  {{ apres(i) | number: "1.0-0" }}
                                  @if (apres(i) < 0) { <br><small>Négatif : le serveur refusera</small> }
                                </td>
                              }
                            </tr>
                          }
                        </tbody>
                      </table>
                      <p class="aide-champ">
                        @if (bm.statut === "SOUMIS") { La colonne « Après validation » est calculée à partir du prévisionnel actuel de chaque ligne. }
                        @else if (bm.statut === "VALIDE") { Le prévisionnel actuel inclut déjà cet ajustement. }
                      </p>
                    </td>
                  </tr>
                }
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`
    .sous-titre { font-size: 1rem; font-weight: 700; margin: 0 0 .75rem; }
    .cellule-detail { background: var(--fond); padding: 1rem !important; }
    .synthese { margin-bottom: 1rem; }
  `],
})

export class BudgetsModificatifsComponent implements OnInit {
  private auth = inject(AuthService);
  private service = inject(BudgetModificatifService);
  private exerciceService = inject(ExerciceService);
  private ligneService = inject(LigneService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private documents = inject(DocumentService);

  estFinancier = this.auth.role() === "SERVICE_FINANCIER";
  estDG = this.auth.role() === "DG";
  readonly libelleAjustement = LIBELLE_AJUSTEMENT;

  liste = signal<BudgetModificatif[]>([]);
  etat = signal<Etat>("chargement");
  exercicesValides = signal<Exercice[]>([]);
  lignes = signal<LigneBudgetaire[]>([]);
  detail = signal<number | null>(null);
  envoiEnCours = signal(false);
  actionEnCours = signal<number | null>(null);

  formulaire = new FormGroup({
    exerciceId: new FormControl<number | null>(null, [Validators.required]),
    motif: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(5)] }),
    impacts: new FormArray([this.nouvelleLigne(), this.nouvelleLigne()]),
  }, { validators: [lignesDistinctes] });

  get impacts() { return this.formulaire.controls.impacts; }

  constructor() {
    this.formulaire.controls.exerciceId.valueChanges.pipe(takeUntilDestroyed())
      .subscribe(id => this.chargerLignes(id));
  }

  ngOnInit() {
    this.charger();
    if (this.estFinancier) {
      this.exerciceService.lister().subscribe({
        next: liste => this.exercicesValides.set(liste.filter(e => e.statut === "VALIDE")),
        error: () => undefined,
      });
    }
  }

  private nouvelleLigne() {
    return new FormGroup({
      ligneId: new FormControl<number | null>(null, [Validators.required]),
      sens: new FormControl<SensAjustement | null>(null, [Validators.required]),
      montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    });
  }

  // ----- Affichage -----
  imprimer(bm: BudgetModificatif) { this.documents.ouvrir(documentBudgetModificatif(bm)); }
  basculer(id: number) { this.detail.set(this.detail() === id ? null : id); }
  ligneDe(id: number | null) { return this.lignes().find(l => l.id === id); }

  invalide(nom: "exerciceId" | "motif") {
    const c = this.formulaire.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }
  champInvalide(groupe: AbstractControl, nom: string) {
    const c = groupe.get(nom);
    return !!c && c.invalid && (c.touched || c.dirty);
  }

  // Prévisionnel d'une ligne si ce budget modificatif était validé tout de suite
  apres(i: Impact): number {
    const actuel = Number(i.ligneBudgetaire.montantPrevisionnel);
    const delta = Number(i.montantAjustement);
    return i.sens === "AUGMENTATION" ? actuel + delta : actuel - delta;
  }

  totalAugmentations() { return this.total("AUGMENTATION"); }
  totalDiminutions() { return this.total("DIMINUTION"); }
  private total(sens: SensAjustement) {
    return this.impacts.getRawValue()
      .filter(r => r.sens === sens)
      .reduce((somme, r) => somme + Number(r.montant ?? 0), 0);
  }

  messageEquilibre(): string {
    const a = this.totalAugmentations();
    const d = this.totalDiminutions();
    if (a === 0 && d === 0) return "";
    if (a === d) return "Réaffectation équilibrée : ce qui est retiré d'une ligne est ajouté à une autre.";
    const ecart = a - d;
    return "Écart de " + new Intl.NumberFormat("fr-FR").format(Math.abs(ecart)) + " FCFA : le budget total "
      + (ecart > 0 ? "augmente." : "diminue.");
  }

  // ----- Chargements -----
  charger() {
    this.service.lister().subscribe({
      next: liste => { this.liste.set(liste); this.etat.set("ok"); },
      error: () => this.etat.set("echec"),
    });
  }

  private chargerLignes(exerciceId: number | null) {
    this.impacts.controls.forEach(g => g.controls.ligneId.reset(null));
    if (exerciceId === null) { this.lignes.set([]); return; }
    this.ligneService.lister(exerciceId).subscribe({
      next: liste => this.lignes.set(liste),
      error: () => this.lignes.set([]),
    });
  }

  // ----- Formulaire -----
  ajouterLigne() { this.impacts.push(this.nouvelleLigne()); }
  retirerLigne(i: number) { if (this.impacts.length > 1) this.impacts.removeAt(i); }

  async soumettre() {
    if (this.envoiEnCours()) return;
    if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
    const v = this.formulaire.getRawValue();
    const r = await this.confirmation.demander({
      titre: "Soumettre ce budget modificatif ?",
      message: "Il sera transmis au Directeur général avec " + v.impacts.length
             + " ligne(s) à ajuster. Aucune ligne ne change avant sa validation.",
      libelleConfirmer: "Soumettre",
    });
    if (!r.confirme) return;

    this.envoiEnCours.set(true);
    this.service.creer({
      exerciceId: v.exerciceId!,
      motif: v.motif.trim(),
      impacts: v.impacts.map(i => ({ ligneBudgetaireId: i.ligneId!, montant: i.montant!, sens: i.sens! })),
    }).pipe(finalize(() => this.envoiEnCours.set(false))).subscribe({
      next: bm => {
        this.notification.succes("Budget modificatif n° " + bm.id + " soumis au Directeur général.");
        this.formulaire.reset({ exerciceId: v.exerciceId, motif: "" });
        while (this.impacts.length > 2) this.impacts.removeAt(this.impacts.length - 1);
        this.charger();
      },
      error: () => undefined,   // message déjà affiché par l'intercepteur
    });
  }

  // ----- Décisions du Directeur général -----
  async valider(bm: BudgetModificatif) {
    const r = await this.confirmation.demander({
      titre: "Valider le budget modificatif n° " + bm.id + " ?",
      message: "Les prévisionnels des " + bm.impacts.length + " ligne(s) concernée(s) seront modifiés immédiatement. "
             + "Votre nom sera conservé comme validateur.",
      libelleConfirmer: "Valider",
    });
    if (r.confirme) {
      this.executer(bm.id, this.service.valider(bm.id), "Budget modificatif n° " + bm.id + " validé. Les prévisionnels sont à jour.");
    }
  }

  async rejeter(bm: BudgetModificatif) {
    const r = await this.confirmation.demander({
      titre: "Rejeter le budget modificatif n° " + bm.id + " ?",
      message: "Aucune ligne ne sera modifiée. Le motif sera conservé.",
      libelleConfirmer: "Rejeter", risque: true, motifObligatoire: true, libelleMotif: "Motif du rejet",
    });
    if (r.confirme) {
      this.executer(bm.id, this.service.rejeter(bm.id, r.motif), "Budget modificatif n° " + bm.id + " rejeté.");
    }
  }

  private executer(id: number, appel: Observable<BudgetModificatif>, messageSucces: string) {
    if (this.actionEnCours() !== null) return;
    this.actionEnCours.set(id);
    appel.pipe(finalize(() => this.actionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes(messageSucces); this.charger(); },
      error: () => undefined,
    });
  }
}
