import { Component, OnInit, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize, forkJoin } from "rxjs";
import { DocumentService, dateFr } from "../../core/document.service";
import { EngagementService } from "../../core/engagement.service";
import { ExerciceService } from "../../core/exercice.service";
import { exporterCsv } from "../../core/export";
import { LigneService } from "../../core/ligne.service";
import { LiquidationService } from "../../core/liquidation.service";
import { STATUTS } from "../../core/libelles";
import { MandatService } from "../../core/mandat.service";
import { PaiementService } from "../../core/paiement.service";
import {
  Encaissement, EngagementDepense, Exercice, LigneBudgetaire, LigneEtatDepense, LigneEtatRecette,
  Liquidation, Mandat, Paiement, TitreRecette,
} from "../../core/modeles";
import { RecetteService } from "../../core/recette.service";
import { OccupeDirective } from "../../partage/directives";

type TypeEtat = "depenses" | "recettes" | "mensuelle" | "fiche";

interface Resultat {
  titre: string;
  sousTitre: string;
  nomFichier: string;
  entetes: string[];
  lignes: (string | number)[][];
  pied?: (string | number)[];
  colonnesNumeriques: number[];
}

interface Mouvement { date: string; nature: string; reference: string; tiers: string; montant: number; }

const formaterNombre = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
const formaterTaux = (n: number) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(n)) + " %";
const somme = (valeurs: (number | string)[]) => valeurs.reduce<number>((s, v) => s + Number(v), 0);

@Component({
  selector: "app-etats",
  standalone: true,
  imports: [ReactiveFormsModule, OccupeDirective],
  template: `
    <h1 class="page-titre">États et situations</h1>
    <p class="page-sous">Choisissez un état, générez-le, puis imprimez-le ou exportez-le vers Excel.</p>

    <section class="bloc" aria-labelledby="t-parametres">
      <h2 id="t-parametres">Paramètres</h2>
      <form [formGroup]="formulaire" (ngSubmit)="generer()" novalidate>
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label" for="etat-type">État</label>
            <select id="etat-type" class="form-select" formControlName="type">
              <option value="depenses">État d'exécution des dépenses</option>
              <option value="recettes">État d'exécution des recettes</option>
              <option value="mensuelle">Situation mensuelle des opérations</option>
              <option value="fiche">Fiche de compte d'une ligne budgétaire</option>
            </select>
          </div>
          <div class="col-md-2">
            <label class="form-label" for="etat-exercice">Exercice</label>
            <select id="etat-exercice" class="form-select" formControlName="exerciceId" [class.is-invalid]="invalide('exerciceId')">
              <option [ngValue]="null">Choisir</option>
              @for (e of exercices(); track e.id) { <option [ngValue]="e.id">{{ e.annee }}</option> }
            </select>
            @if (invalide('exerciceId')) { <p class="message-champ">Choisissez un exercice.</p> }
          </div>
          @if (typeChoisi() === "mensuelle") {
            <div class="col-md-3">
              <label class="form-label" for="etat-mois">Mois</label>
              <input id="etat-mois" type="month" class="form-control" formControlName="mois" [class.is-invalid]="invalide('mois')">
              @if (invalide('mois')) { <p class="message-champ">Choisissez un mois.</p> }
            </div>
          }
          @if (typeChoisi() === "fiche") {
            <div class="col-md-6">
              <label class="form-label" for="etat-ligne">Ligne budgétaire</label>
              <select id="etat-ligne" class="form-select" formControlName="ligneId" [class.is-invalid]="invalide('ligneId')">
                <option [ngValue]="null">Choisir une ligne</option>
                @for (l of lignes(); track l.id) { <option [ngValue]="l.id">{{ l.codeComplet }}  {{ l.libelle }}</option> }
              </select>
              @if (invalide('ligneId')) { <p class="message-champ">Choisissez une ligne.</p> }
            </div>
          }
          <div class="col-md-3 d-flex align-items-end">
            <button type="submit" class="btn btn-principal" [appOccupe]="enCours()">Générer l'état</button>
          </div>
        </div>
      </form>
    </section>

    @if (resultat(); as r) {
      <section class="bloc" aria-labelledby="t-resultat">
        <div class="entete-bloc">
          <div>
            <h2 id="t-resultat">{{ r.titre }}</h2>
            <p class="aide-champ mb-0">{{ r.sousTitre }}</p>
          </div>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-principal btn-petit" (click)="imprimer()">Imprimer</button>
            <button type="button" class="btn btn-secondaire btn-petit" (click)="exporter()">Exporter vers Excel (CSV)</button>
          </div>
        </div>
        @if (r.lignes.length === 0) { <p class="vide">Aucune donnée pour ces paramètres.</p> }
        @else {
          <div class="defilement-x">
            <table class="tableau">
              <thead>
                <tr>
                  @for (e of r.entetes; track $index; let j = $index) {
                    <th [class.num]="r.colonnesNumeriques.includes(j)">{{ e }}</th>
                  }
                </tr>
              </thead>
              <tbody>
                @for (ligne of r.lignes; track $index) {
                  <tr>
                    @for (c of ligne; track $index; let j = $index) {
                      <td [class.num]="r.colonnesNumeriques.includes(j)">{{ texte(c, r.colonnesNumeriques.includes(j)) }}</td>
                    }
                  </tr>
                }
              </tbody>
              @if (r.pied) {
                <tfoot>
                  <tr>
                    @for (c of r.pied; track $index; let j = $index) {
                      <td [class.num]="r.colonnesNumeriques.includes(j)"><strong>{{ texte(c, r.colonnesNumeriques.includes(j)) }}</strong></td>
                    }
                  </tr>
                </tfoot>
              }
            </table>
          </div>
        }
      </section>
    }
  `,
  styles: [`
    .entete-bloc { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: .75rem; }
    .entete-bloc h2 { margin: 0 0 .25rem; font-size: 1.15rem; }
  `],
})
export class EtatsComponent implements OnInit {
  private service = inject(RecetteService);
  private exerciceService = inject(ExerciceService);
  private ligneService = inject(LigneService);
  private engagementService = inject(EngagementService);
  private liquidationService = inject(LiquidationService);
  private mandatService = inject(MandatService);
  private paiementService = inject(PaiementService);
  private documents = inject(DocumentService);

  exercices = signal<Exercice[]>([]);
  lignes = signal<LigneBudgetaire[]>([]);
  resultat = signal<Resultat | null>(null);
  enCours = signal(false);

  formulaire = new FormGroup({
    type: new FormControl<TypeEtat>("depenses", { nonNullable: true }),
    exerciceId: new FormControl<number | null>(null, [Validators.required]),
    mois: new FormControl(new Date().toISOString().substring(0, 7), { nonNullable: true }),
    ligneId: new FormControl<number | null>(null),
  });

  constructor() {
    this.formulaire.controls.exerciceId.valueChanges.pipe(takeUntilDestroyed())
      .subscribe(id => this.chargerLignes(id));
  }

  ngOnInit() {
    this.exerciceService.lister().subscribe({
      next: liste => {
        this.exercices.set(liste);
        if (liste.length > 0) this.formulaire.controls.exerciceId.setValue(liste[0].id);
      },
      error: () => undefined,
    });
  }

  typeChoisi(): TypeEtat { return this.formulaire.controls.type.value; }

  invalide(nom: "exerciceId" | "mois" | "ligneId") {
    const c = this.formulaire.controls[nom];
    const exige = nom === "exerciceId" || (nom === "mois" && this.typeChoisi() === "mensuelle")
      || (nom === "ligneId" && this.typeChoisi() === "fiche");
    const vide = c.value === null || c.value === "";
    return exige && vide && (c.touched || c.dirty);
  }

  texte(valeur: string | number, numerique: boolean): string {
    return typeof valeur === "number" && numerique ? formaterNombre(valeur) : String(valeur);
  }

  private chargerLignes(exerciceId: number | null) {
    this.formulaire.controls.ligneId.reset(null);
    if (exerciceId === null) { this.lignes.set([]); return; }
    this.ligneService.lister(exerciceId).subscribe({
      next: liste => this.lignes.set(liste),
      error: () => this.lignes.set([]),
    });
  }

  // ----- Génération -----
  generer() {
    if (this.enCours()) return;
    const v = this.formulaire.getRawValue();
    const exercice = this.exercices().find(e => e.id === v.exerciceId);
    const manque = !exercice || (v.type === "mensuelle" && !v.mois) || (v.type === "fiche" && v.ligneId === null);
    if (manque) {
      this.formulaire.markAllAsTouched();
      this.formulaire.controls.exerciceId.markAsDirty();
      this.formulaire.controls.mois.markAsDirty();
      this.formulaire.controls.ligneId.markAsDirty();
      return;
    }

    this.enCours.set(true);
    this.resultat.set(null);
    const fin = () => this.enCours.set(false);

    switch (v.type) {
      case "depenses":
        this.service.etatDepenses(exercice.id).pipe(finalize(fin)).subscribe({
          next: l => this.resultat.set(this.etatDepenses(exercice, l)),
          error: () => undefined,
        });
        break;
      case "recettes":
        this.service.etatRecettes(exercice.id).pipe(finalize(fin)).subscribe({
          next: l => this.resultat.set(this.etatRecettes(exercice, l)),
          error: () => undefined,
        });
        break;
      default:
        forkJoin({
          engagements: this.engagementService.lister(),
          liquidations: this.liquidationService.lister(),
          mandats: this.mandatService.lister(),
          titres: this.service.listerTitres(),
          encaissements: this.service.listerEncaissements(),
          paiements: this.paiementService.lister(),
        }).pipe(finalize(fin)).subscribe({
          next: r => this.resultat.set(v.type === "mensuelle"
            ? this.situationMensuelle(exercice, v.mois, r)
            : this.ficheCompte(exercice, v.ligneId!, r)),
          error: () => undefined,
        });
    }
  }

  private etatDepenses(e: Exercice, l: LigneEtatDepense[]): Resultat {
    return {
      titre: "État d'exécution des dépenses",
      sousTitre: "Exercice " + e.annee + ". Montants en FCFA.",
      nomFichier: "etat-execution-depenses-" + e.annee,
      entetes: ["Ligne", "Prévisionnel", "Consommé", "Disponible", "Taux d'exécution"],
      colonnesNumeriques: [1, 2, 3, 4],
      lignes: l.map(x => [x.libelleLigne, Number(x.montantPrevisionnel), Number(x.montantConsomme),
        Number(x.montantDisponible), formaterTaux(x.tauxExecution)]),
      pied: ["Total", somme(l.map(x => x.montantPrevisionnel)), somme(l.map(x => x.montantConsomme)),
        somme(l.map(x => x.montantDisponible)), ""],
    };
  }

  private etatRecettes(e: Exercice, l: LigneEtatRecette[]): Resultat {
    return {
      titre: "État d'exécution des recettes",
      sousTitre: "Exercice " + e.annee + ". Montants en FCFA. Les titres édités non enregistrés et les titres annulés ne sont pas comptés.",
      nomFichier: "etat-execution-recettes-" + e.annee,
      entetes: ["Code", "Ligne", "Prévisionnel", "Exigible", "Recouvré", "Reste à recouvrer", "Taux de recouvrement"],
      colonnesNumeriques: [2, 3, 4, 5, 6],
      lignes: l.map(x => [x.codeComplet, x.libelleLigne, Number(x.montantPrevisionnel), Number(x.montantExigible),
        Number(x.montantRecouvre), Number(x.resteARecouvrer), formaterTaux(x.tauxRecouvrement)]),
      pied: ["Total", "", somme(l.map(x => x.montantPrevisionnel)), somme(l.map(x => x.montantExigible)),
        somme(l.map(x => x.montantRecouvre)), somme(l.map(x => x.resteARecouvrer)), ""],
    };
  }

  private situationMensuelle(e: Exercice, mois: string, r: {
    engagements: EngagementDepense[]; liquidations: Liquidation[]; mandats: Mandat[];
    titres: TitreRecette[]; encaissements: Encaissement[]; paiements: Paiement[];
  }): Resultat {
    const dansLeMois = (date: string | undefined) => !!date && date.substring(0, 7) === mois;
    const engagements = r.engagements.filter(x => x.ligneBudgetaire.exercice?.id === e.id && dansLeMois(x.dateEngagement));
    const liquidations = r.liquidations.filter(x => x.engagementDepense.ligneBudgetaire.exercice?.id === e.id
      && dansLeMois(x.datePreparation));
    const mandats = r.mandats.filter(x => x.ligneBudgetaire?.exercice?.id === e.id && x.statut !== "ANNULE"
      && dansLeMois(x.dateEmission));
    const titres = r.titres.filter(x => x.ligneBudgetaire?.exercice?.id === e.id && dansLeMois(x.dateEdition));
    const encaissements = r.encaissements.filter(x => x.titreRecette.ligneBudgetaire?.exercice?.id === e.id
      && dansLeMois(x.date));
    const paiements = r.paiements.filter(x => x.mandat.ligneBudgetaire?.exercice?.id === e.id
      && dansLeMois(x.datePaiement));
    const totalEncaisse = somme(encaissements.map(x => x.montant));
    const totalPaye = somme(paiements.map(x => x.montant));
    const [annee, numero] = mois.split("-");
    return {
      titre: "Situation mensuelle des opérations",
      sousTitre: "Exercice " + e.annee + ", mois " + numero + "/" + annee
        + ". Le solde de trésorerie est la différence entre les encaissements et les paiements du mois.",
      nomFichier: "situation-mensuelle-" + mois,
      entetes: ["Nature", "Opération", "Nombre", "Montant (FCFA)"],
      colonnesNumeriques: [2, 3],
      lignes: [
        ["Dépenses", "Engagements enregistrés", engagements.length, somme(engagements.map(x => x.montantEngage))],
        ["Dépenses", "Liquidations", liquidations.length, somme(liquidations.map(x => x.montantLiquide))],
        ["Dépenses", "Mandats émis (hors annulés)", mandats.length, somme(mandats.map(x => x.montant))],
        ["Dépenses", "Paiements (décaissements)", paiements.length, totalPaye],
        ["Recettes", "Titres de recette édités", titres.length, somme(titres.map(x => x.montantInitial))],
        ["Recettes", "Encaissements", encaissements.length, totalEncaisse],
        ["Trésorerie", "Solde du mois (encaissements moins paiements)", "", totalEncaisse - totalPaye],
      ],
    };
  }

  private ficheCompte(e: Exercice, ligneId: number, r: {
    engagements: EngagementDepense[]; liquidations: Liquidation[]; mandats: Mandat[];
    titres: TitreRecette[]; encaissements: Encaissement[]; paiements: Paiement[];
  }): Resultat {
    const ligne = this.lignes().find(l => l.id === ligneId);
    const mouvements: Mouvement[] = [];
    r.engagements.filter(x => x.ligneBudgetaire.id === ligneId).forEach(x => mouvements.push({
      date: x.dateEngagement, nature: "Engagement", reference: "n° " + x.id,
      tiers: x.tiers.raisonSocialeOuNom, montant: Number(x.montantEngage) }));
    r.liquidations.filter(x => x.engagementDepense.ligneBudgetaire.id === ligneId).forEach(x => mouvements.push({
      date: x.datePreparation, nature: "Liquidation", reference: "n° " + x.id,
      tiers: x.engagementDepense.tiers.raisonSocialeOuNom, montant: Number(x.montantLiquide) }));
    r.mandats.filter(x => x.ligneBudgetaire?.id === ligneId).forEach(x => mouvements.push({
      date: x.dateEmission, nature: "Mandat " + (STATUTS[x.statut]?.libelle ?? x.statut).toLowerCase(),
      reference: "n° " + x.id, tiers: x.tiers?.raisonSocialeOuNom ?? "", montant: Number(x.montant) }));
    r.titres.filter(x => x.ligneBudgetaire?.id === ligneId).forEach(x => mouvements.push({
      date: x.dateEdition, nature: "Titre de recette", reference: x.numTitre,
      tiers: x.tiers?.raisonSocialeOuNom ?? "", montant: Number(x.montantInitial) }));
    r.paiements.filter(x => x.mandat.ligneBudgetaire?.id === ligneId).forEach(x => mouvements.push({
      date: x.datePaiement, nature: "Paiement", reference: "n° " + x.id,
      tiers: x.mandat.tiers?.raisonSocialeOuNom ?? "", montant: Number(x.montant) }));
    r.encaissements.filter(x => x.titreRecette.ligneBudgetaire?.id === ligneId).forEach(x => mouvements.push({
      date: x.date, nature: "Encaissement", reference: "n° " + x.id,
      tiers: x.titreRecette.tiers?.raisonSocialeOuNom ?? "", montant: Number(x.montant) }));
    mouvements.sort((a, b) => a.date.localeCompare(b.date) || a.nature.localeCompare(b.nature));

    return {
      titre: "Fiche de compte " + (ligne?.codeComplet ?? ""),
      sousTitre: (ligne?.libelle ?? "") + ". Exercice " + e.annee + ". Prévisionnel " + formaterNombre(Number(ligne?.montantPrevisionnel ?? 0))
        + " FCFA, consommé " + formaterNombre(Number(ligne?.montantConsomme ?? 0))
        + " FCFA, disponible " + formaterNombre(Number(ligne?.montantDisponible ?? 0)) + " FCFA.",
      nomFichier: "fiche-compte-" + (ligne?.codeComplet ?? ligneId),
      entetes: ["Date", "Nature", "Référence", "Tiers", "Montant (FCFA)"],
      colonnesNumeriques: [4],
      lignes: mouvements.map(m => [dateFr(m.date), m.nature, m.reference, m.tiers, m.montant]),
    };
  }

  // ----- Impression et export -----
  imprimer() {
    const r = this.resultat();
    if (!r) return;
    const convertir = (ligne: (string | number)[]) =>
      ligne.map((c, j) => this.texte(c, r.colonnesNumeriques.includes(j)));
    this.documents.ouvrir({
      titre: r.titre,
      sousTitre: r.sousTitre,
      tableaux: [{
        entetes: r.entetes,
        colonnesNumeriques: r.colonnesNumeriques,
        lignes: r.lignes.map(convertir),
        pied: r.pied ? convertir(r.pied) : undefined,
      }],
      signatures: ["Le Service financier", "Le Directeur général"],
    });
  }

  exporter() {
    const r = this.resultat();
    if (!r) return;
    exporterCsv(r.nomFichier, r.entetes, r.pied ? [...r.lignes, r.pied] : r.lignes);
  }
}
