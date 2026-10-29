import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Observable, finalize, forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import { documentTitreRecette } from "../../core/documents";
import { ExerciceService } from "../../core/exercice.service";
import { LigneService } from "../../core/ligne.service";
import { Encaissement, Exercice, LigneBudgetaire, StatutTitre, Tiers, TitreRecette } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { RecetteService } from "../../core/recette.service";
import { TiersService } from "../../core/tiers.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";
type FiltreStatut = "TOUS" | StatutTitre;

const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

// Minuscules et sans accents, pour comparer et chercher
function normaliser(texte: string | null | undefined): string {
  return (texte ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

@Component({
  selector: "app-titres-recette",
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, EtiquetteComponent, OccupeDirective],
  template: `
    <h1 class="page-titre">Titres de recette</h1>
    <p class="page-sous">Constatation des créances : édition par le Service commercial, enregistrement par le Service financier.</p>

    @if (estCommercial) {
      <section class="bloc no-print" aria-labelledby="t-nouveau">
        <h2 id="t-nouveau">Nouveau titre de recette</h2>
        @if (exercicesValides().length === 0) {
          <p class="message message-alerte">Aucun exercice validé : un titre de recette ne peut être édité qu'après la validation du budget par le Directeur général.</p>
        }
        <form [formGroup]="formulaire" (ngSubmit)="editer()" novalidate>
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label" for="tr-exercice">Exercice</label>
              <select id="tr-exercice" class="form-select" formControlName="exerciceId" [class.is-invalid]="invalide('exerciceId')">
                <option [ngValue]="null">Choisir</option>
                @for (e of exercicesValides(); track e.id) { <option [ngValue]="e.id">{{ e.annee }}</option> }
              </select>
              @if (invalide('exerciceId')) { <p class="message-champ">Choisissez un exercice.</p> }
            </div>
            <div class="col-md-9">
              <label class="form-label" for="tr-ligne">Ligne budgétaire de recette</label>
              <select id="tr-ligne" class="form-select" formControlName="ligneId" [class.is-invalid]="invalide('ligneId')">
                <option [ngValue]="null">Choisir une ligne</option>
                @for (l of lignes(); track l.id) { <option [ngValue]="l.id">{{ l.codeComplet }}  {{ l.libelle }}</option> }
              </select>
              @if (invalide('ligneId')) { <p class="message-champ">Choisissez une ligne de recette.</p> }
            </div>
            <div class="col-md-6">
              <label class="form-label" for="tr-tiers">Débiteur (client)</label>
              <select id="tr-tiers" class="form-select" formControlName="tiersId" [class.is-invalid]="invalide('tiersId')">
                <option [ngValue]="null">Choisir un débiteur</option>
                @for (t of debiteurs(); track t.id) { <option [ngValue]="t.id">{{ t.raisonSocialeOuNom }}</option> }
              </select>
              @if (invalide('tiersId')) { <p class="message-champ">Choisissez un débiteur.</p> }
            </div>
            <div class="col-md-4">
              <label class="form-label" for="tr-montant">Montant (FCFA)</label>
              <input id="tr-montant" type="number" min="1" step="1" class="form-control" formControlName="montant"
                     [class.is-invalid]="invalide('montant')">
              @if (invalide('montant')) { <p class="message-champ">Montant entier supérieur à zéro.</p> }
            </div>
            <div class="col-md-2 d-flex align-items-end">
              <button type="submit" class="btn btn-principal w-100" [appOccupe]="envoiEnCours()">Éditer</button>
            </div>
          </div>
        </form>
      </section>

      @if (edition(); as ed) {
        <section class="bloc panneau-modif no-print" aria-labelledby="t-modif">
          <h2 id="t-modif">Modifier le titre {{ ed.numTitre }}</h2>
          <p class="aide-champ">Un titre ne se modifie que tant qu'il n'est pas enregistré par le Service financier.</p>
          <form [formGroup]="formModif" (ngSubmit)="enregistrerModification()" novalidate>
            <div class="row g-3">
              <div class="col-md-6">
                <label class="form-label" for="tm-ligne">Ligne budgétaire de recette</label>
                <select id="tm-ligne" class="form-select" formControlName="ligneId">
                  @for (l of lignesModif(); track l.id) { <option [ngValue]="l.id">{{ l.codeComplet }}  {{ l.libelle }}</option> }
                </select>
              </div>
              <div class="col-md-3">
                <label class="form-label" for="tm-tiers">Débiteur</label>
                <select id="tm-tiers" class="form-select" formControlName="tiersId">
                  @for (t of debiteurs(); track t.id) { <option [ngValue]="t.id">{{ t.raisonSocialeOuNom }}</option> }
                </select>
              </div>
              <div class="col-md-3">
                <label class="form-label" for="tm-montant">Montant (FCFA)</label>
                <input id="tm-montant" type="number" min="1" step="1" class="form-control" formControlName="montant">
              </div>
            </div>
            <div class="d-flex gap-2 mt-3">
              <button type="submit" class="btn btn-principal" [appOccupe]="modifEnCours()">Enregistrer</button>
              <button type="button" class="btn btn-secondaire" (click)="fermerModification()">Annuler</button>
            </div>
          </form>
        </section>
      }
    }

    <section class="bloc" aria-labelledby="t-liste">
      <h2 id="t-liste">Titres de recette</h2>
      <div class="row g-3 mb-3 no-print">
        <div class="col-md-4">
          <label class="form-label" for="tr-filtre">Statut</label>
          <select id="tr-filtre" class="form-select" [value]="statutFiltre()" (change)="changerStatut($event)">
            <option value="TOUS">Tous</option>
            <option value="EDITE">Édités (à enregistrer)</option>
            <option value="ENREGISTRE">Enregistrés</option>
            <option value="PARTIELLEMENT_RECOUVRE">Partiellement recouvrés</option>
            <option value="SOLDE">Soldés</option>
            <option value="REDUIT">Réduits</option>
            <option value="ANNULE">Annulés</option>
          </select>
        </div>
        <div class="col-md-8">
          <label class="form-label" for="tr-recherche">Rechercher</label>
          <input id="tr-recherche" type="search" class="form-control" placeholder="Référence, débiteur ou ligne"
                 [value]="recherche()" (input)="changerRecherche($event)">
        </div>
      </div>

      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les titres de recette.</p> }
      @else if (titres().length === 0) { <p class="vide">Aucun titre de recette pour le moment.</p> }
      @else if (visibles().length === 0) { <p class="vide">Aucun titre ne correspond à la recherche.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>{{ visibles().length }} titre(s) affiché(s) sur {{ titres().length }}. Montants en FCFA.</caption>
            <thead>
              <tr><th>Référence</th><th>Date</th><th>Ligne</th><th>Débiteur</th><th class="num">Montant exigible</th>
                  <th class="num">Recouvré</th><th class="num">Solde restant</th><th>Statut</th>
                  <th class="no-print">Actions</th></tr>
            </thead>
            <tbody>
              @for (t of visibles(); track t.id) {
                <tr>
                  <td>{{ t.numTitre }}</td>
                  <td>{{ t.dateEdition | date: "dd/MM/yyyy" }}</td>
                  <td>{{ t.ligneBudgetaire?.codeComplet }}</td>
                  <td>{{ t.tiers?.raisonSocialeOuNom }}</td>
                  <td class="num">{{ t.montantInitial | number: "1.0-0" }}</td>
                  <td class="num">{{ t.montantRegle | number: "1.0-0" }}</td>
                  <td class="num">{{ t.soldeRestant | number: "1.0-0" }}</td>
                  <td><app-etiquette [statut]="t.statut" /></td>
                  <td class="no-print">
                    <div class="actions">
                      <button type="button" class="btn btn-secondaire btn-petit" (click)="imprimer(t)">Imprimer</button>
                      @if (estFinancier && t.statut === "EDITE") {
                        <button type="button" class="btn btn-principal btn-petit" [appOccupe]="actionEnCours() === t.id"
                                (click)="enregistrer(t)">Enregistrer</button>
                      }
                      @if (estCommercial && t.statut === "EDITE") {
                        <button type="button" class="btn btn-secondaire btn-petit" (click)="ouvrirModification(t)">Modifier</button>
                        <button type="button" class="btn btn-risque btn-petit" [appOccupe]="actionEnCours() === t.id"
                                (click)="supprimer(t)">Supprimer</button>
                      }
                    </div>
                  </td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr><th colspan="4">Total des titres affichés</th>
                  <td class="num"><strong>{{ totalExigible() | number: "1.0-0" }}</strong></td>
                  <td class="num"><strong>{{ totalRecouvre() | number: "1.0-0" }}</strong></td>
                  <td class="num"><strong>{{ totalSolde() | number: "1.0-0" }}</strong></td>
                  <td></td><td class="no-print"></td></tr>
            </tfoot>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`.panneau-modif { border-color: var(--accent); }`],
})
export class TitresRecetteComponent implements OnInit {
  private auth = inject(AuthService);
  private service = inject(RecetteService);
  private exerciceService = inject(ExerciceService);
  private ligneService = inject(LigneService);
  private tiersService = inject(TiersService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private documents = inject(DocumentService);

  estCommercial = this.auth.role() === "SERVICE_COMMERCIAL";
  estFinancier = this.auth.role() === "SERVICE_FINANCIER";

  titres = signal<TitreRecette[]>([]);
  encaissements = signal<Encaissement[]>([]);
  etat = signal<Etat>("chargement");
  exercicesValides = signal<Exercice[]>([]);
  lignes = signal<LigneBudgetaire[]>([]);          // lignes de recette de l'exercice choisi
  lignesModif = signal<LigneBudgetaire[]>([]);
  debiteurs = signal<Tiers[]>([]);
  statutFiltre = signal<FiltreStatut>("TOUS");
  recherche = signal("");
  envoiEnCours = signal(false);
  modifEnCours = signal(false);
  actionEnCours = signal<number | null>(null);
  edition = signal<TitreRecette | null>(null);

  formulaire = new FormGroup({
    exerciceId: new FormControl<number | null>(null, [Validators.required]),
    ligneId: new FormControl<number | null>(null, [Validators.required]),
    tiersId: new FormControl<number | null>(null, [Validators.required]),
    montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  formModif = new FormGroup({
    ligneId: new FormControl<number | null>(null, [Validators.required]),
    tiersId: new FormControl<number | null>(null, [Validators.required]),
    montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  visibles = computed(() => {
    const statut = this.statutFiltre();
    const mot = normaliser(this.recherche());
    return this.titres().filter(t => {
      const statutOk = statut === "TOUS" || t.statut === statut;
      const texteOk = !mot || [t.numTitre, t.tiers?.raisonSocialeOuNom, t.ligneBudgetaire?.codeComplet,
        t.ligneBudgetaire?.libelle].some(v => normaliser(v).includes(mot));
      return statutOk && texteOk;
    });
  });
  totalExigible = computed(() => this.visibles().reduce((s, t) => s + Number(t.montantInitial), 0));
  totalRecouvre = computed(() => this.visibles().reduce((s, t) => s + Number(t.montantRegle), 0));
  totalSolde = computed(() => this.visibles().reduce((s, t) => s + Number(t.soldeRestant), 0));

  constructor() {
    this.formulaire.controls.exerciceId.valueChanges.pipe(takeUntilDestroyed())
      .subscribe(id => this.chargerLignes(id));
  }

  ngOnInit() {
    this.charger();
    if (this.estCommercial) {
      this.exerciceService.lister().subscribe({
        next: liste => this.exercicesValides.set(liste.filter(e => e.statut === "VALIDE")),
        error: () => undefined,
      });
      this.tiersService.lister().subscribe({
        next: liste => this.debiteurs.set(liste.filter(t => t.role === "DEBITEUR" || t.role === "LES_DEUX")),
        error: () => undefined,
      });
    }
  }

  // ----- Affichage -----
  changerStatut(e: Event) { this.statutFiltre.set((e.target as HTMLSelectElement).value as FiltreStatut); }
  changerRecherche(e: Event) { this.recherche.set((e.target as HTMLInputElement).value); }

  invalide(nom: "exerciceId" | "ligneId" | "tiersId" | "montant") {
    const c = this.formulaire.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }

  // Imprime le titre de recette avec ses encaissements
  imprimer(t: TitreRecette) {
    const siens = this.encaissements().filter(e => e.titreRecette.id === t.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    this.documents.ouvrir(documentTitreRecette(t, siens));
  }

  // ----- Chargements -----
  charger() {
    forkJoin({ titres: this.service.listerTitres(), encaissements: this.service.listerEncaissements() })
      .subscribe({
        next: r => { this.titres.set(r.titres); this.encaissements.set(r.encaissements); this.etat.set("ok"); },
        error: () => this.etat.set("echec"),
      });
  }

  private chargerLignes(exerciceId: number | null) {
    this.formulaire.controls.ligneId.reset(null);
    if (exerciceId === null) { this.lignes.set([]); return; }
    this.ligneService.lister(exerciceId).subscribe({
      next: liste => this.lignes.set(liste.filter(l => l.sens === "RECETTE")),
      error: () => this.lignes.set([]),
    });
  }

  // ----- Édition d'un titre (Service commercial) -----
  async editer() {
    if (this.envoiEnCours()) return;
    if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
    const v = this.formulaire.getRawValue();
    const debiteur = this.debiteurs().find(t => t.id === v.tiersId);
    const r = await this.confirmation.demander({
      titre: "Éditer ce titre de recette ?",
      message: "Un titre de " + formater(v.montant!) + " FCFA sera édité au nom de " + debiteur?.raisonSocialeOuNom
             + ". Il devra ensuite être enregistré par le Service financier.",
      libelleConfirmer: "Éditer le titre",
    });
    if (!r.confirme) return;

    this.envoiEnCours.set(true);
    this.service.creerTitre({ ligneBudgetaireId: v.ligneId!, tiersId: v.tiersId!, montantInitial: v.montant! })
      .pipe(finalize(() => this.envoiEnCours.set(false)))
      .subscribe({
        next: t => {
          this.notification.succes("Titre " + t.numTitre + " édité. Il attend l'enregistrement du Service financier.");
          this.formulaire.reset({ exerciceId: v.exerciceId, ligneId: null, tiersId: null, montant: null });
          this.charger();
        },
        error: () => undefined,   // refus du serveur déjà affiché par l'intercepteur
      });
  }

  // ----- Modification et suppression d'un titre édité -----
  ouvrirModification(t: TitreRecette) {
    const exerciceId = t.ligneBudgetaire?.exercice?.id;
    this.lignesModif.set([]);
    if (exerciceId !== undefined) {
      this.ligneService.lister(exerciceId).subscribe({
        next: liste => this.lignesModif.set(liste.filter(l => l.sens === "RECETTE")),
        error: () => undefined,
      });
    }
    this.formModif.reset({
      ligneId: t.ligneBudgetaire?.id ?? null, tiersId: t.tiers?.id ?? null, montant: Number(t.montantInitial),
    });
    this.edition.set(t);
  }

  fermerModification() { this.edition.set(null); }

  enregistrerModification() {
    const t = this.edition();
    if (!t || this.modifEnCours()) return;
    if (this.formModif.invalid) { this.formModif.markAllAsTouched(); return; }
    const v = this.formModif.getRawValue();
    this.modifEnCours.set(true);
    this.service.modifierTitre(t.id, { ligneBudgetaireId: v.ligneId!, tiersId: v.tiersId!, montantInitial: v.montant! })
      .pipe(finalize(() => this.modifEnCours.set(false)))
      .subscribe({
        next: () => {
          this.notification.succes("Titre " + t.numTitre + " modifié.");
          this.fermerModification();
          this.charger();
        },
        error: () => undefined,
      });
  }

  async supprimer(t: TitreRecette) {
    const r = await this.confirmation.demander({
      titre: "Supprimer le titre " + t.numTitre + " ?",
      message: "Ce titre édité, pas encore enregistré, sera effacé. "
             + "Un titre enregistré ne peut plus être supprimé : il s'annule ou se réduit.",
      libelleConfirmer: "Supprimer", risque: true,
    });
    if (r.confirme) this.executer(t.id, this.service.supprimerTitre(t.id), "Titre " + t.numTitre + " supprimé.");
  }

  // ----- Enregistrement (Service financier) -----
  async enregistrer(t: TitreRecette) {
    const r = await this.confirmation.demander({
      titre: "Enregistrer le titre " + t.numTitre + " ?",
      message: "Créance de " + formater(Number(t.montantInitial)) + " FCFA sur " + t.tiers?.raisonSocialeOuNom
             + ". Après enregistrement, le titre ne peut plus être modifié ni supprimé.",
      libelleConfirmer: "Enregistrer",
    });
    if (r.confirme) this.executer(t.id, this.service.enregistrer(t.id), "Titre " + t.numTitre + " enregistré.");
  }

  private executer(id: number, appel: Observable<unknown>, messageSucces: string) {
    if (this.actionEnCours() !== null) return;
    this.actionEnCours.set(id);
    appel.pipe(finalize(() => this.actionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes(messageSucces); this.charger(); },
      error: () => undefined,
    });
  }
}
