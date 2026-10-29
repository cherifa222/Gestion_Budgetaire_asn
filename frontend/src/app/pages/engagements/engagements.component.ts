import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { EngagementService } from "../../core/engagement.service";
import { DocumentService } from "../../core/document.service";
import { documentEngagement } from "../../core/documents";
import { ExerciceService } from "../../core/exercice.service";
import { LigneService } from "../../core/ligne.service";
import { EngagementDepense, Exercice, LigneBudgetaire, StatutEngagement, Tiers } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { TiersService } from "../../core/tiers.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";
type FiltreStatut = "TOUS" | StatutEngagement;

const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

// Minuscules et sans accents, pour comparer et chercher
function normaliser(texte: string | null | undefined): string {
  return (texte ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

@Component({
  selector: "app-engagements",
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, EtiquetteComponent,
            OccupeDirective],
  template: `
    <div class="d-flex justify-content-between align-items-start gap-3">
      <div>
        <h1 class="page-titre">Engagements de dépenses</h1>
        <p class="page-sous">Réservation du crédit avant la liquidation et le paiement.</p>
      </div>
    </div>

    @if (estFinancier) {
      <section class="bloc no-print" aria-labelledby="t-nouveau">
        <h2 id="t-nouveau">Nouvel engagement</h2>
        @if (exercicesValides().length === 0) {
          <p class="message message-alerte">Aucun exercice validé : l'exécution du budget n'est possible qu'après la validation du Directeur général (RG24).</p>
        }
        <form [formGroup]="formulaire" (ngSubmit)="engager()" novalidate>
          <div class="row g-3">
            <div class="col-md-3">
              <label class="form-label" for="eng-exercice">Exercice</label>
              <select id="eng-exercice" class="form-select" formControlName="exerciceId" [class.is-invalid]="invalide('exerciceId')">
                <option [ngValue]="null">Choisir</option>
                @for (e of exercicesValides(); track e.id) { <option [ngValue]="e.id">{{ e.annee }}</option> }
              </select>
              @if (invalide('exerciceId')) { <p class="message-champ">Choisissez un exercice.</p> }
            </div>
            <div class="col-md-9">
              <label class="form-label" for="eng-ligne">Ligne budgétaire de dépense</label>
              <select id="eng-ligne" class="form-select" formControlName="ligneId" [class.is-invalid]="invalide('ligneId')">
                <option [ngValue]="null">Choisir une ligne</option>
                @for (l of lignes(); track l.id) { <option [ngValue]="l.id">{{ l.codeComplet }}  {{ l.libelle }}</option> }
              </select>
              @if (invalide('ligneId')) { <p class="message-champ">Choisissez une ligne.</p> }
            </div>
          </div>

          @if (ligneChoisie(); as l) {
            <table class="tableau mt-3 synthese-ligne">
              <caption>Situation de la ligne {{ l.codeComplet }}. Montants en FCFA.</caption>
              <thead><tr><th class="num">Prévisionnel</th><th class="num">Consommé</th><th class="num">Disponible</th>
                         <th class="num">Disponible après cet engagement</th></tr></thead>
              <tbody><tr>
                <td class="num">{{ l.montantPrevisionnel | number: "1.0-0" }}</td>
                <td class="num">{{ l.montantConsomme | number: "1.0-0" }}</td>
                <td class="num">{{ l.montantDisponible | number: "1.0-0" }}</td>
                <td class="num"><strong>{{ disponibleApres() | number: "1.0-0" }}</strong></td>
              </tr></tbody>
            </table>
          }

          <div class="row g-3 mt-1">
            <div class="col-md-6">
              <label class="form-label" for="eng-tiers">Bénéficiaire (créancier)</label>
              <select id="eng-tiers" class="form-select" formControlName="tiersId" [class.is-invalid]="invalide('tiersId')">
                <option [ngValue]="null">Choisir un bénéficiaire</option>
                @for (t of createurs(); track t.id) { <option [ngValue]="t.id">{{ t.raisonSocialeOuNom }}</option> }
              </select>
              @if (invalide('tiersId')) { <p class="message-champ">Choisissez un bénéficiaire.</p> }
            </div>
            <div class="col-md-4">
              <label class="form-label" for="eng-montant">Montant à engager (FCFA)</label>
              <input id="eng-montant" type="number" min="1" step="1" class="form-control" formControlName="montant"
                     [class.is-invalid]="invalide('montant')">
              @if (invalide('montant')) { <p class="message-champ">Montant entier supérieur à zéro.</p> }
            </div>
            <div class="col-md-2 d-flex align-items-end">
              <button type="submit" class="btn btn-principal w-100" [appOccupe]="envoiEnCours()">Engager</button>
            </div>
          </div>
          @if (depasse()) {
            <p class="message message-alerte mt-3">Le montant dépasse le disponible de la ligne. Le serveur refusera cet engagement (RG6).</p>
          }
        </form>
      </section>
    }

    <section class="bloc" aria-labelledby="t-liste">
      <h2 id="t-liste">Engagements enregistrés</h2>
      <div class="row g-3 mb-3 no-print">
        <div class="col-md-4">
          <label class="form-label" for="eng-filtre">Statut</label>
          <select id="eng-filtre" class="form-select" [value]="statutFiltre()" (change)="changerStatut($event)">
            <option value="TOUS">Tous</option>
            <option value="ENGAGE">Engagés</option>
            <option value="LIQUIDE">Liquidés</option>
            <option value="ANNULE">Annulés</option>
          </select>
        </div>
        <div class="col-md-8">
          <label class="form-label" for="eng-recherche">Rechercher</label>
          <input id="eng-recherche" type="search" class="form-control" placeholder="Numéro, bénéficiaire ou ligne"
                 [value]="recherche()" (input)="changerRecherche($event)">
        </div>
      </div>
      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les engagements.</p> }
      @else if (engagements().length === 0) { <p class="vide">Aucun engagement pour le moment.</p> }
      @else if (visibles().length === 0) { <p class="vide">Aucun engagement ne correspond à la recherche.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>{{ visibles().length }} engagement(s) affiché(s) sur {{ engagements().length }}</caption>
            <thead>
              <tr><th>N°</th><th>Date</th><th>Exercice</th><th>Ligne</th><th>Bénéficiaire</th>
                  <th class="num">Montant engagé (FCFA)</th><th>Statut</th><th class="no-print">Document</th></tr>
            </thead>
            <tbody>
              @for (e of visibles(); track e.id) {
                <tr>
                  <td>{{ e.id }}</td>
                  <td>{{ e.dateEngagement | date: "dd/MM/yyyy" }}</td>
                  <td>{{ e.ligneBudgetaire.exercice?.annee }}</td>
                  <td>{{ e.ligneBudgetaire.codeComplet }}  {{ e.ligneBudgetaire.libelle }}</td>
                  <td>{{ e.tiers.raisonSocialeOuNom }}</td>
                  <td class="num">{{ e.montantEngage | number: "1.0-0" }}</td>
                  <td><app-etiquette [statut]="e.statut" /></td>
                  <td class="no-print"><button type="button" class="btn btn-secondaire btn-petit"
                      (click)="imprimer(e)">Imprimer</button></td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr><th colspan="5">Total des engagements affichés</th>
                  <td class="num"><strong>{{ totalVisible() | number: "1.0-0" }}</strong></td><td></td><td class="no-print"></td></tr>
            </tfoot>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`.synthese-ligne { max-width: 48rem; }`],
})

export class EngagementsComponent implements OnInit {
  private auth = inject(AuthService);
  private service = inject(EngagementService);
  private exerciceService = inject(ExerciceService);
  private ligneService = inject(LigneService);
  private tiersService = inject(TiersService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private documents = inject(DocumentService);

  estFinancier = this.auth.role() === "SERVICE_FINANCIER";

  engagements = signal<EngagementDepense[]>([]);
  etat = signal<Etat>("chargement");
  exercicesValides = signal<Exercice[]>([]);
  lignes = signal<LigneBudgetaire[]>([]);        // lignes de dépense de l'exercice choisi
  createurs = signal<Tiers[]>([]);               // tiers créanciers (RG7)
  envoiEnCours = signal(false);
  statutFiltre = signal<FiltreStatut>("TOUS");
  recherche = signal("");

  formulaire = new FormGroup({
    exerciceId: new FormControl<number | null>(null, [Validators.required]),
    ligneId: new FormControl<number | null>(null, [Validators.required]),
    tiersId: new FormControl<number | null>(null, [Validators.required]),
    montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
  });

  visibles = computed(() => {
    const statut = this.statutFiltre();
    const mot = normaliser(this.recherche());
    return this.engagements().filter(e => {
      const statutOk = statut === "TOUS" || e.statut === statut;
      const texteOk = !mot || [String(e.id), e.tiers.raisonSocialeOuNom, e.ligneBudgetaire.codeComplet,
        e.ligneBudgetaire.libelle].some(v => normaliser(v).includes(mot));
      return statutOk && texteOk;
    });
  });
  totalVisible = computed(() => this.visibles().reduce((s, e) => s + Number(e.montantEngage), 0));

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
      this.tiersService.lister().subscribe({
        next: liste => this.createurs.set(liste.filter(t => t.role === "CREANCIER" || t.role === "LES_DEUX")),
        error: () => undefined,
      });
    }
  }

  // ----- Affichage -----
  imprimer(e: EngagementDepense) { this.documents.ouvrir(documentEngagement(e)); }
  changerStatut(e: Event) { this.statutFiltre.set((e.target as HTMLSelectElement).value as FiltreStatut); }
  changerRecherche(e: Event) { this.recherche.set((e.target as HTMLInputElement).value); }

  invalide(nom: "exerciceId" | "ligneId" | "tiersId" | "montant") {
    const c = this.formulaire.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }

  ligneChoisie(): LigneBudgetaire | null {
    const id = this.formulaire.controls.ligneId.value;
    return this.lignes().find(l => l.id === id) ?? null;
  }
  private montantSaisi(): number { return Number(this.formulaire.controls.montant.value ?? 0); }
  disponibleApres(): number { return Number(this.ligneChoisie()?.montantDisponible ?? 0) - this.montantSaisi(); }
  depasse(): boolean {
    const l = this.ligneChoisie();
    return !!l && this.montantSaisi() > Number(l.montantDisponible);
  }

  // ----- Chargements -----
  charger() {
    this.service.lister().subscribe({
      next: liste => { this.engagements.set(liste); this.etat.set("ok"); },
      error: () => this.etat.set("echec"),
    });
  }

  private chargerLignes(exerciceId: number | null) {
    this.formulaire.controls.ligneId.reset(null);
    if (exerciceId === null) { this.lignes.set([]); return; }
    this.ligneService.lister(exerciceId).subscribe({
      next: liste => this.lignes.set(liste.filter(l => l.sens === "DEPENSE")),   // RG25
      error: () => this.lignes.set([]),
    });
  }

  // ----- Enregistrement -----
  async engager() {
    if (this.envoiEnCours()) return;
    if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
    const v = this.formulaire.getRawValue();
    const ligne = this.ligneChoisie();
    const tiers = this.createurs().find(t => t.id === v.tiersId);

    const r = await this.confirmation.demander({
      titre: "Engager cette dépense ?",
      message: "Un engagement de " + formater(v.montant!) + " FCFA sera enregistré sur la ligne "
             + ligne?.codeComplet + " au profit de " + tiers?.raisonSocialeOuNom
             + ". Le crédit est réservé immédiatement.",
      libelleConfirmer: "Engager",
    });
    if (!r.confirme) return;

    this.envoiEnCours.set(true);
    this.service.engager({ ligneBudgetaireId: v.ligneId!, tiersId: v.tiersId!, montant: v.montant! })
      .pipe(finalize(() => this.envoiEnCours.set(false)))
      .subscribe({
        next: e => {
          this.notification.succes("Engagement n° " + e.id + " enregistré. Crédit réservé : "
            + formater(Number(e.montantEngage)) + " FCFA.");
          // On garde l'exercice ; le rechargement des lignes met à jour le disponible
          this.formulaire.reset({ exerciceId: v.exerciceId, ligneId: null, tiersId: null, montant: null });
          this.charger();
        },
        error: () => undefined,   // le refus (RG6, RG24, RG25) est déjà affiché par l'intercepteur
      });
  }
}
