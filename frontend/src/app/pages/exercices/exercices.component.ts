import { DatePipe } from "@angular/common";
import { Component, OnInit, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors,
         Validators } from "@angular/forms";
import { Observable, finalize } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { ExerciceService } from "../../core/exercice.service";
import { DocumentService } from "../../core/document.service";
import { documentBudget } from "../../core/documents";
import { GestionService } from "../../core/gestion.service";
import { LigneService } from "../../core/ligne.service";
import { Exercice } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

function ordreDates(g: AbstractControl): ValidationErrors | null {
  const debut = g.get("dateDebut")?.value;
  const fin = g.get("dateFin")?.value;
  return debut && fin && fin < debut ? { ordreDates: true } : null;
}

@Component({
  selector: "app-exercices",
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, EtiquetteComponent, OccupeDirective],
  template: `
    <div class="d-flex justify-content-between align-items-start gap-3">
      <div>
        <h1 class="page-titre">Exercices budgétaires</h1>
        <p class="page-sous">Un exercice suit le cycle : en préparation, soumis, validé, puis clôturé.</p>
      </div>
    </div>

    @if (estFinancier) {
      <section class="bloc no-print" aria-labelledby="t-nouveau">
        <h2 id="t-nouveau">Nouvel exercice</h2>
        <form [formGroup]="formulaire" (ngSubmit)="creer()" novalidate>
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label" for="annee">Année</label>
              <input id="annee" type="number" class="form-control" formControlName="annee"
                     [class.is-invalid]="invalide('annee')">
              @if (invalide('annee')) { <p class="message-champ">Saisissez une année entre 2000 et 2100.</p> }
            </div>
            <div class="col-md-3">
              <label class="form-label" for="debut">Date de début</label>
              <input id="debut" type="date" class="form-control" formControlName="dateDebut"
                     [class.is-invalid]="invalide('dateDebut')">
              @if (invalide('dateDebut')) { <p class="message-champ">Date obligatoire.</p> }
            </div>
            <div class="col-md-3">
              <label class="form-label" for="fin">Date de fin</label>
              <input id="fin" type="date" class="form-control" formControlName="dateFin"
                     [class.is-invalid]="invalide('dateFin')">
              @if (invalide('dateFin')) { <p class="message-champ">Date obligatoire.</p> }
            </div>
            <div class="col-md-3">
              <span class="form-label d-block invisible" aria-hidden="true">.</span>
              <button type="submit" class="btn btn-principal w-100" [appOccupe]="creationEnCours()">
                Créer l'exercice
              </button>
            </div>
          </div>
          @if (formulaire.hasError('ordreDates') && formulaire.touched) {
            <p class="message-champ">La date de fin doit suivre la date de début.</p>
          }
        </form>
      </section>
    }

    <section class="bloc">
      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les exercices.</p> }
      @else if (exercices().length === 0) { <p class="vide">Aucun exercice enregistré.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>Liste des exercices, du plus récent au plus ancien</caption>
            <thead>
              <tr><th>Année</th><th>Début</th><th>Fin</th><th>Statut</th><th class="no-print">Actions</th></tr>
            </thead>
            <tbody>
              @for (e of exercices(); track e.id) {
                <tr>
                  <td>{{ e.annee }}</td>
                  <td>{{ e.dateDebut | date: "dd/MM/yyyy" }}</td>
                  <td>{{ e.dateFin | date: "dd/MM/yyyy" }}</td>
                  <td><app-etiquette [statut]="e.statut" /></td>
                  <td class="no-print">
                    <div class="actions">
                      @if (estFinancier && (e.statut === "EN_PREPARATION" || e.statut === "REJETE")) {
                        <button type="button" class="btn btn-principal btn-petit"
                                [appOccupe]="actionEnCours() === e.id" (click)="soumettre(e)">Soumettre au DG</button>
                      }
                      @if (estDG && e.statut === "SOUMIS") {
                        <button type="button" class="btn btn-principal btn-petit"
                                [appOccupe]="actionEnCours() === e.id" (click)="valider(e)">Valider</button>
                        <button type="button" class="btn btn-risque btn-petit"
                                [appOccupe]="actionEnCours() === e.id" (click)="rejeter(e)">Rejeter</button>
                      }
                      @if (estDG && e.statut === "VALIDE") {
                        <button type="button" class="btn btn-secondaire btn-petit"
                                [appOccupe]="actionEnCours() === e.id" (click)="cloturer(e)">Clôturer</button>
                      }
                      <button type="button" class="btn btn-secondaire btn-petit"
                              (click)="imprimerBudget(e)">Imprimer</button>
                      @if (estFinancier && (e.statut === "EN_PREPARATION" || e.statut === "REJETE")) {
                        <button type="button" class="btn btn-risque btn-petit"
                                [appOccupe]="actionEnCours() === e.id" (click)="supprimer(e)">Supprimer</button>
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
  `,
})

export class ExercicesComponent implements OnInit {
  private service = inject(ExerciceService);
  private auth = inject(AuthService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private gestion = inject(GestionService);
  private ligneService = inject(LigneService);
  private documents = inject(DocumentService);

  estFinancier = this.auth.role() === "SERVICE_FINANCIER";
  estDG = this.auth.role() === "DG";

  exercices = signal<Exercice[]>([]);
  etat = signal<"chargement" | "ok" | "echec">("chargement");
  actionEnCours = signal<number | null>(null);
  creationEnCours = signal(false);

  formulaire = new FormGroup({
    annee: new FormControl<number | null>(null,
      [Validators.required, Validators.min(2000), Validators.max(2100)]),
    dateDebut: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
    dateFin: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
  }, { validators: [ordreDates] });

  constructor() {
    // Propose le 1er janvier et le 31 décembre tant que l'utilisateur n'a pas touché aux dates
    this.formulaire.controls.annee.valueChanges.pipe(takeUntilDestroyed()).subscribe(annee => {
      if (annee && annee >= 2000 && annee <= 2100) {
        const c = this.formulaire.controls;
        if (c.dateDebut.pristine) c.dateDebut.setValue(annee + "-01-01");
        if (c.dateFin.pristine) c.dateFin.setValue(annee + "-12-31");
      }
    });
  }

  ngOnInit() { this.charger(); }

  invalide(nom: "annee" | "dateDebut" | "dateFin") {
    const c = this.formulaire.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }

  charger() {
    this.service.lister().subscribe({
      next: liste => { this.exercices.set(liste); this.etat.set("ok"); },
      error: () => this.etat.set("echec"),
    });
  }

  creer() {
    if (this.creationEnCours()) return;
    if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
    const v = this.formulaire.getRawValue();
    this.creationEnCours.set(true);
    this.service.creer(v.annee!, v.dateDebut, v.dateFin)
      .pipe(finalize(() => this.creationEnCours.set(false)))
      .subscribe({
        next: e => {
          this.notification.succes("Exercice " + e.annee + " créé. Il est en préparation.");
          this.formulaire.reset({ annee: null, dateDebut: "", dateFin: "" });
          this.charger();
        },
        error: () => undefined,   // le message est déjà affiché par l'intercepteur
      });
  }

  async soumettre(e: Exercice) {
    const r = await this.confirmation.demander({
      titre: "Soumettre l'exercice " + e.annee + " ?",
      message: "Le budget sera transmis au Directeur général. Tant qu'il n'a pas décidé, "
             + "aucune ligne ne pourra être ajoutée.",
      libelleConfirmer: "Soumettre",
    });
    if (r.confirme) {
      this.executer(e.id, this.service.soumettre(e.id), "Exercice " + e.annee + " soumis au Directeur général.");
    }
  }

  async valider(e: Exercice) {
    const r = await this.confirmation.demander({
      titre: "Valider l'exercice " + e.annee + " ?",
      message: "Le budget sera approuvé et l'exécution (engagements, titres de recette) deviendra possible. "
             + "Votre nom sera conservé comme validateur.",
      libelleConfirmer: "Valider",
    });
    if (r.confirme) this.executer(e.id, this.service.valider(e.id), "Exercice " + e.annee + " validé.");
  }

  async rejeter(e: Exercice) {
    const r = await this.confirmation.demander({
      titre: "Rejeter l'exercice " + e.annee + " ?",
      message: "Le Service financier pourra corriger le budget puis le soumettre de nouveau.",
      libelleConfirmer: "Rejeter", risque: true, motifObligatoire: true, libelleMotif: "Motif du rejet",
    });
    if (r.confirme) {
      this.executer(e.id, this.service.rejeter(e.id, r.motif), "Exercice " + e.annee + " rejeté. Le motif est conservé.");
    }
  }

  async cloturer(e: Exercice) {
    const r = await this.confirmation.demander({
      titre: "Clôturer l'exercice " + e.annee + " ?",
      message: "La clôture est refusée si des mandats émis restent à signer. Elle ne se défait pas.",
      libelleConfirmer: "Clôturer", risque: true,
    });
    if (r.confirme) this.executer(e.id, this.service.cloturer(e.id), "Exercice " + e.annee + " clôturé.");
  }

  private executer(id: number, appel: Observable<unknown>, messageSucces: string) {
    if (this.actionEnCours() !== null) return;
    this.actionEnCours.set(id);
    appel.pipe(finalize(() => this.actionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes(messageSucces); this.charger(); },
      error: () => undefined,
    });
  }

  // Imprime le budget de l'exercice : on charge ses lignes puis on ouvre l'aperçu du document
  imprimerBudget(e: Exercice) {
    this.ligneService.lister(e.id).subscribe({
      next: lignes => this.documents.ouvrir(documentBudget(e, lignes)),
      error: () => undefined,
    });
  }

  async supprimer(e: Exercice) {
    const r = await this.confirmation.demander({
      titre: "Supprimer l'exercice " + e.annee + " ?",
      message: "L'exercice et toutes ses lignes budgétaires seront définitivement supprimés. "
             + "Le serveur refuse si une ligne a déjà des engagements.",
      libelleConfirmer: "Supprimer", risque: true,
    });
    if (r.confirme) {
      this.executer(e.id, this.gestion.supprimerExercice(e.id), "Exercice " + e.annee + " supprimé.");
    }
  }
}
