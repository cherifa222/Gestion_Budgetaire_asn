import { DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { EngagementService } from "../../core/engagement.service";
import { BudgetModificatifService } from "../../core/budget-modificatif.service";
import { ExerciceService } from "../../core/exercice.service";
import { LigneService } from "../../core/ligne.service";
import { MandatService } from "../../core/mandat.service";
import {
  BudgetModificatif, Encaissement, EngagementDepense, Exercice, LigneBudgetaire, Mandat, Paiement, Role,
  TitreRecette, Utilisateur,
} from "../../core/modeles";
import { DELAI_RECOUVREMENT_JOURS, DELAI_VALIDATION_JOURS, SEUIL_ALERTE } from "../../core/parametres";
import { PaiementService } from "../../core/paiement.service";
import { RecetteService } from "../../core/recette.service";
import { UtilisateurService } from "../../core/utilisateur.service";

type Etat = "chargement" | "ok" | "echec";
type Gravite = "danger" | "alerte" | "info";

interface Alerte { gravite: Gravite; texte: string; lien: string; roles: Role[]; }
interface Tache { libelle: string; nombre: number; detail: string; lien: string; }
interface Indicateur { libelle: string; valeur: string; }

const MOIS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];
const METIERS: Role[] = ["DG", "SERVICE_FINANCIER", "SERVICE_COMMERCIAL"];

const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(Math.round(n));
const pourcentage = (n: number) =>
  new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n) + " %";
const somme = (valeurs: (number | string)[]) => valeurs.reduce<number>((s, v) => s + Number(v), 0);
const joursDepuis = (date: string) => Math.floor((Date.now() - Date.parse(date)) / 86400000);
const duree = (jours: number) => jours + (jours > 1 ? " jours" : " jour");

@Component({
  selector: "app-tableau-de-bord",
  standalone: true,
  imports: [DecimalPipe, ReactiveFormsModule, RouterLink],
  template: `
    <h1 class="page-titre">Tableau de bord</h1>
    <p class="page-sous">{{ sousTitre() }}</p>

    @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
    @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données du tableau de bord.</p> }
    @else {
      @if (estAdmin) {
        <section class="bloc" aria-labelledby="t-comptes">
          <h2 id="t-comptes">Comptes utilisateurs</h2>
          <dl class="indicateurs">
            <div><dt>Comptes</dt><dd>{{ comptes().length }}</dd></div>
            <div><dt>Comptes verrouillés</dt><dd>{{ comptesVerrouilles().length }}</dd></div>
          </dl>
        </section>
      } @else {
        <section class="bloc no-print">
          <div class="row">
            <div class="col-md-3">
              <label class="form-label" for="tb-exercice">Exercice</label>
              <select id="tb-exercice" class="form-select" [formControl]="exerciceId">
                @for (e of exercices(); track e.id) { <option [ngValue]="e.id">{{ e.annee }}</option> }
              </select>
            </div>
          </div>
        </section>
      }

      @if (alertes().length > 0) {
        <section class="bloc" aria-labelledby="t-alertes">
          <h2 id="t-alertes">Alertes ({{ alertes().length }})</h2>
          <ul class="liste-alertes">
            @for (a of alertes(); track $index) {
              <li [class]="'alerte-ligne g-' + a.gravite">
                <span>{{ a.texte }}</span>
                <a [routerLink]="a.lien">Voir</a>
              </li>
            }
          </ul>
        </section>
      } @else if (!estAdmin) {
        <p class="message">Aucune alerte pour le moment.</p>
      }

      @if (!estAdmin) {
        @if (taches().length > 0) {
          <section class="bloc" aria-labelledby="t-taches">
            <h2 id="t-taches">À traiter</h2>
            <dl class="indicateurs">
              @for (t of taches(); track t.libelle) {
                <div>
                  <dt>{{ t.libelle }}</dt>
                  <dd><a [routerLink]="t.lien">{{ t.nombre }}</a></dd>
                  @if (t.detail) { <dd class="detail">{{ t.detail }}</dd> }
                </div>
              }
            </dl>
          </section>
        }

        <section class="bloc" aria-labelledby="t-situation">
          <h2 id="t-situation">Situation de l'exercice {{ exerciceObjet()?.annee }}</h2>
          <dl class="indicateurs">
            @for (i of indicateurs(); track i.libelle) {
              <div><dt>{{ i.libelle }}</dt><dd>{{ i.valeur }}</dd></div>
            }
          </dl>
        </section>

        @if (metier !== "SERVICE_COMMERCIAL" && consommation().length > 0) {
          <section class="bloc" aria-labelledby="t-conso">
            <h2 id="t-conso">Consommation des lignes de dépense</h2>
            <p class="aide-champ">Les lignes les plus consommées en premier. Le seuil d'alerte est de {{ seuil }} %.</p>
            <ul class="barres">
              @for (l of consommation(); track l.id) {
                <li>
                  <span class="nom-barre">{{ l.codeComplet }}  {{ l.libelle }}</span>
                  <span class="piste" aria-hidden="true">
                    <span class="remplissage" [style.width.%]="plafonner(taux(l))"
                          [class.alerte]="taux(l) >= seuil && taux(l) < 100" [class.depasse]="taux(l) >= 100"></span>
                  </span>
                  <span class="valeur-barre">{{ taux(l) }} %</span>
                </li>
              }
            </ul>
          </section>
        }

        @if (graphique(); as g) {
          <section class="bloc" aria-labelledby="t-mois">
            <h2 id="t-mois">Évolution mensuelle de l'exercice {{ exerciceObjet()?.annee }}</h2>
            <p class="legende">
              <span><i class="cle s-engagements"></i>Engagements</span>
              <span><i class="cle s-paiements"></i>Paiements</span>
              <span><i class="cle s-encaissements"></i>Encaissements</span>
            </p>
            <svg class="graphique" viewBox="0 0 720 250" role="img"
                 aria-label="Montants mensuels des engagements, des paiements et des encaissements">
              <line x1="70" y1="210" x2="715" y2="210" class="axe" />
              <line x1="70" y1="10" x2="70" y2="210" class="axe" />
              <text x="64" y="214" text-anchor="end" class="texte-axe">0</text>
              <text x="64" y="18" text-anchor="end" class="texte-axe">{{ g.maxTexte }}</text>
              @for (m of g.groupes; track m.libelle) {
                @for (b of m.barres; track b.classe) {
                  <rect [attr.x]="b.x" [attr.y]="b.y" width="14" [attr.height]="b.h" [attr.class]="b.classe" />
                }
                <text [attr.x]="m.xCentre" y="228" text-anchor="middle" class="texte-axe">{{ m.libelle }}</text>
              }
            </svg>
            <details class="mt-2">
              <summary>Voir les montants en tableau</summary>
              <div class="defilement-x">
                <table class="tableau">
                  <thead><tr><th>Mois</th><th class="num">Engagements</th><th class="num">Paiements</th><th class="num">Encaissements</th></tr></thead>
                  <tbody>
                    @for (m of g.groupes; track m.libelle) {
                      <tr><td>{{ m.libelle }}</td><td class="num">{{ m.valeurs[0] | number: "1.0-0" }}</td>
                          <td class="num">{{ m.valeurs[1] | number: "1.0-0" }}</td><td class="num">{{ m.valeurs[2] | number: "1.0-0" }}</td></tr>
                    }
                  </tbody>
                </table>
              </div>
            </details>
          </section>
        }
      }
    }
  `,
  styles: [`
    .indicateurs { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1px;
      background: var(--bordure); border: 1px solid var(--bordure); margin: 0; }
    .indicateurs > div { background: var(--surface); padding: .8rem 1rem; }
    .indicateurs dt { font-weight: 600; color: var(--texte-doux); font-size: .9rem; }
    .indicateurs dd { margin: .15rem 0 0; font-size: 1.4rem; font-weight: 700; font-variant-numeric: tabular-nums; }
    .indicateurs dd.detail { font-size: .9rem; font-weight: 400; color: var(--texte-doux); }
    .liste-alertes { list-style: none; margin: 0; padding: 0; }
    .alerte-ligne { display: flex; justify-content: space-between; gap: 1rem; padding: .55rem .75rem;
      border: 1px solid var(--bordure); border-left: 5px solid var(--accent); margin-bottom: .4rem; background: var(--surface); }
    .g-danger { border-left-color: var(--danger); }
    .g-alerte { border-left-color: var(--alerte); }
    .barres { list-style: none; margin: 0; padding: 0; }
    .barres li { display: grid; grid-template-columns: minmax(10rem, 22rem) 1fr 4.5rem; gap: .75rem; align-items: center; margin-bottom: .4rem; }
    .nom-barre { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .piste { display: block; height: .9rem; background: var(--surface-2); border: 1px solid var(--bordure); }
    .remplissage { display: block; height: 100%; background: var(--accent); }
    .remplissage.alerte { background: var(--alerte); }
    .remplissage.depasse { background: var(--danger); }
    .valeur-barre { text-align: right; font-variant-numeric: tabular-nums; }
    .legende { display: flex; gap: 1.25rem; flex-wrap: wrap; margin: 0 0 .5rem; }
    .cle { display: inline-block; width: .9rem; height: .9rem; margin-right: .4rem; vertical-align: -.1rem; }
    .graphique { width: 100%; height: auto; max-height: 20rem; }
    .axe { stroke: var(--bordure); stroke-width: 1; }
    .texte-axe { fill: var(--texte-doux); font-size: 11px; }
    .s-engagements { fill: var(--accent); background: var(--accent); }
    .s-paiements { fill: var(--alerte); background: var(--alerte); }
    .s-encaissements { fill: var(--succes); background: var(--succes); }
    summary { cursor: pointer; }
  `],
})
export class TableauDeBordComponent implements OnInit {
  private auth = inject(AuthService);
  private exerciceService = inject(ExerciceService);
  private ligneService = inject(LigneService);
  private mandatService = inject(MandatService);
  private recetteService = inject(RecetteService);
  private paiementService = inject(PaiementService);
  private engagementService = inject(EngagementService);
  private budgetModificatifService = inject(BudgetModificatifService);
  private utilisateurService = inject(UtilisateurService);

  readonly role = this.auth.role();
  readonly estAdmin = this.role === "ADMIN";
  readonly metier: Role = this.role ?? "SERVICE_FINANCIER";
  readonly seuil = SEUIL_ALERTE;

  etat = signal<Etat>("chargement");
  exercices = signal<Exercice[]>([]);
  lignes = signal<LigneBudgetaire[]>([]);
  mandats = signal<Mandat[]>([]);
  titres = signal<TitreRecette[]>([]);
  encaissements = signal<Encaissement[]>([]);
  paiements = signal<Paiement[]>([]);
  engagements = signal<EngagementDepense[]>([]);
  budgetsModificatifs = signal<BudgetModificatif[]>([]);
  comptes = signal<Utilisateur[]>([]);
  exerciceChoisi = signal<number | null>(null);
  exerciceId = new FormControl<number | null>(null);

  exerciceObjet = computed(() => this.exercices().find(e => e.id === this.exerciceChoisi()) ?? null);
  comptesVerrouilles = computed(() => this.comptes().filter(c => c.compteVerrouille));

  // ----- Données de l'exercice choisi -----
  private lignesDepense = computed(() => this.lignes().filter(l => l.sens === "DEPENSE"));
  private lignesRecette = computed(() => this.lignes().filter(l => l.sens === "RECETTE"));
  private mandatsExercice = computed(() => this.mandats()
    .filter(m => m.ligneBudgetaire?.exercice?.id === this.exerciceChoisi()));
  private titresExercice = computed(() => this.titres()
    .filter(t => t.ligneBudgetaire?.exercice?.id === this.exerciceChoisi()));

  private paye = (m: Mandat) => somme(this.paiements().filter(p => p.mandat.id === m.id).map(p => p.montant));
  private reste = (m: Mandat) => Number(m.montant) - this.paye(m);

  private aRecouvrer = computed(() => this.titresExercice().filter(t =>
    ["ENREGISTRE", "PARTIELLEMENT_RECOUVRE", "REDUIT"].includes(t.statut) && Number(t.soldeRestant) > 0));

  sousTitre = computed(() => this.estAdmin
    ? "Vue d'ensemble des comptes utilisateurs."
    : "Indicateurs et alertes calculés à partir des opérations enregistrées.");

  // ----- Alertes -----
  alertes = computed<Alerte[]>(() => {
    const role = this.role;
    if (!role) return [];
    const liste: Alerte[] = [];

    if (this.estAdmin) {
      this.comptesVerrouilles().forEach(c => liste.push({
        gravite: "alerte", texte: "Le compte de " + c.nom + " (" + c.login + ") est verrouillé.",
        lien: "/utilisateurs", roles: ["ADMIN"] }));
    } else {
      this.lignesDepense().forEach(l => {
        const t = this.taux(l);
        if (t >= 100) {
          liste.push({ gravite: "danger", texte: "La ligne " + l.codeComplet + " (" + l.libelle + ") est épuisée : crédit consommé à 100 %.",
            lien: "/budget", roles: METIERS });
        } else if (t >= SEUIL_ALERTE) {
          liste.push({ gravite: "alerte", texte: "La ligne " + l.codeComplet + " (" + l.libelle + ") a consommé " + t + " % de son crédit.",
            lien: "/budget", roles: METIERS });
        }
      });
      this.mandatsExercice().filter(m => m.statut === "EMIS" && joursDepuis(m.dateEmission) > DELAI_VALIDATION_JOURS)
        .forEach(m => liste.push({ gravite: "alerte",
          texte: "Le mandat n° " + m.id + " (" + (m.tiers?.raisonSocialeOuNom ?? "") + ") attend la signature depuis "
               + duree(joursDepuis(m.dateEmission)) + ".",
          lien: "/mandats", roles: ["DG", "SERVICE_FINANCIER"] }));
      this.budgetsModificatifs()
        .filter(b => b.statut === "SOUMIS" && b.exercice?.id === this.exerciceChoisi()
                     && joursDepuis(b.date) > DELAI_VALIDATION_JOURS)
        .forEach(b => liste.push({ gravite: "alerte",
          texte: "Le budget modificatif n° " + b.id + " attend une décision depuis " + duree(joursDepuis(b.date)) + ".",
          lien: "/budgets-modificatifs", roles: ["DG", "SERVICE_FINANCIER"] }));
      this.exercices().filter(e => e.statut === "SOUMIS").forEach(e => liste.push({ gravite: "info",
        texte: "L'exercice " + e.annee + " est soumis et attend la validation du Directeur général.",
        lien: "/exercices", roles: ["DG"] }));
      this.titresExercice().filter(t => t.statut === "EDITE" && joursDepuis(t.dateEdition) > DELAI_VALIDATION_JOURS)
        .forEach(t => liste.push({ gravite: "alerte",
          texte: "Le titre " + t.numTitre + " est édité depuis " + duree(joursDepuis(t.dateEdition)) + " sans être enregistré.",
          lien: "/titres-recette", roles: ["SERVICE_FINANCIER", "SERVICE_COMMERCIAL"] }));
      this.aRecouvrer().filter(t => joursDepuis(t.dateEdition) > DELAI_RECOUVREMENT_JOURS)
        .forEach(t => liste.push({ gravite: "alerte",
          texte: "Le titre " + t.numTitre + " : " + formater(Number(t.soldeRestant)) + " FCFA non recouvrés depuis "
               + duree(joursDepuis(t.dateEdition)) + ".",
          lien: "/recouvrement", roles: METIERS }));
    }
    const ordre: Record<Gravite, number> = { danger: 0, alerte: 1, info: 2 };
    return liste.filter(a => a.roles.includes(role)).sort((a, b) => ordre[a.gravite] - ordre[b.gravite]);
  });

  // ----- Tâches à traiter, selon le rôle -----
  taches = computed<Tache[]>(() => {
    const aSigner = this.mandatsExercice().filter(m => m.statut === "EMIS");
    const aPayer = this.mandatsExercice().filter(m => m.statut === "SIGNE" && this.reste(m) > 0);
    const aEnregistrer = this.titresExercice().filter(t => t.statut === "EDITE");
    const soldeARecouvrer = somme(this.aRecouvrer().map(t => t.soldeRestant));
    const bm = this.budgetsModificatifs().filter(b => b.statut === "SOUMIS");
    const exercicesSoumis = this.exercices().filter(e => e.statut === "SOUMIS");
    const exercicesACorriger = this.exercices().filter(e => e.statut === "EN_PREPARATION" || e.statut === "REJETE");

    switch (this.role) {
      case "DG":
        return [
          { libelle: "Mandats à signer", nombre: aSigner.length, detail: formater(somme(aSigner.map(m => m.montant))) + " FCFA", lien: "/mandats" },
          { libelle: "Budgets modificatifs à décider", nombre: bm.length, detail: "", lien: "/budgets-modificatifs" },
          { libelle: "Exercices à valider", nombre: exercicesSoumis.length, detail: "", lien: "/exercices" },
        ];
      case "SERVICE_FINANCIER":
        return [
          { libelle: "Titres à enregistrer", nombre: aEnregistrer.length, detail: "", lien: "/titres-recette" },
          { libelle: "Mandats à payer", nombre: aPayer.length, detail: formater(somme(aPayer.map(m => this.reste(m)))) + " FCFA restants", lien: "/paiements" },
          { libelle: "Titres à recouvrer", nombre: this.aRecouvrer().length, detail: formater(soldeARecouvrer) + " FCFA à recouvrer", lien: "/recouvrement" },
          { libelle: "Exercices à préparer ou corriger", nombre: exercicesACorriger.length, detail: "", lien: "/exercices" },
        ];
      case "SERVICE_COMMERCIAL":
        return [
          { libelle: "Titres édités, en attente d'enregistrement", nombre: aEnregistrer.length, detail: formater(somme(aEnregistrer.map(t => t.montantInitial))) + " FCFA", lien: "/titres-recette" },
          { libelle: "Titres à recouvrer", nombre: this.aRecouvrer().length, detail: formater(soldeARecouvrer) + " FCFA à recouvrer", lien: "/recouvrement" },
        ];
      default:
        return [];
    }
  });

  // ----- Indicateurs de l'exercice -----
  indicateurs = computed<Indicateur[]>(() => {
    const depenses = this.lignesDepense();
    const prevD = somme(depenses.map(l => l.montantPrevisionnel));
    const consoD = somme(depenses.map(l => l.montantConsomme));
    const dispoD = somme(depenses.map(l => l.montantDisponible));
    const prevR = somme(this.lignesRecette().map(l => l.montantPrevisionnel));
    const reconnus = this.titresExercice().filter(t => t.statut !== "EDITE" && t.statut !== "ANNULE");
    const exigible = somme(reconnus.map(t => t.montantInitial));
    const recouvre = somme(reconnus.map(t => t.montantRegle));
    const payeTotal = somme(this.paiements().filter(p => p.mandat.ligneBudgetaire?.exercice?.id === this.exerciceChoisi())
      .map(p => p.montant));

    const recettes: Indicateur[] = [
      { libelle: "Recettes prévues", valeur: formater(prevR) + " FCFA" },
      { libelle: "Montant exigible", valeur: formater(exigible) + " FCFA" },
      { libelle: "Recouvré", valeur: formater(recouvre) + " FCFA" },
      { libelle: "Taux de recouvrement", valeur: pourcentage(prevR > 0 ? (recouvre / prevR) * 100 : 0) },
    ];
    if (this.role === "SERVICE_COMMERCIAL") return recettes;
    return [
      { libelle: "Budget de dépenses", valeur: formater(prevD) + " FCFA" },
      { libelle: "Engagé", valeur: formater(consoD) + " FCFA" },
      { libelle: "Disponible", valeur: formater(dispoD) + " FCFA" },
      { libelle: "Taux d'exécution", valeur: pourcentage(prevD > 0 ? (consoD / prevD) * 100 : 0) },
      { libelle: "Payé", valeur: formater(payeTotal) + " FCFA" },
      ...recettes,
    ];
  });

  // ----- Graphique : consommation par ligne -----
  consommation = computed(() => [...this.lignesDepense()]
    .filter(l => Number(l.montantPrevisionnel) > 0)
    .sort((a, b) => this.taux(b) - this.taux(a))
    .slice(0, 8));

  taux(l: LigneBudgetaire): number {
    return Number(l.montantPrevisionnel) > 0
      ? Math.round((Number(l.montantConsomme) / Number(l.montantPrevisionnel)) * 100) : 0;
  }
  plafonner(valeur: number): number { return Math.min(100, valeur); }

  // ----- Graphique : évolution mensuelle -----
  graphique = computed(() => {
    const ex = this.exerciceObjet();
    if (!ex) return null;
    const annee = String(ex.annee);
    const index = (date: string) => date.substring(0, 4) === annee ? Number(date.substring(5, 7)) - 1 : -1;
    const eng = new Array<number>(12).fill(0);
    const pai = new Array<number>(12).fill(0);
    const enc = new Array<number>(12).fill(0);

    this.engagements().filter(e => e.ligneBudgetaire.exercice?.id === ex.id).forEach(e => {
      const i = index(e.dateEngagement); if (i >= 0) eng[i] += Number(e.montantEngage);
    });
    this.paiements().filter(p => p.mandat.ligneBudgetaire?.exercice?.id === ex.id).forEach(p => {
      const i = index(p.datePaiement); if (i >= 0) pai[i] += Number(p.montant);
    });
    this.encaissements().filter(e => e.titreRecette.ligneBudgetaire?.exercice?.id === ex.id).forEach(e => {
      const i = index(e.date); if (i >= 0) enc[i] += Number(e.montant);
    });

    const max = Math.max(1, ...eng, ...pai, ...enc);
    const largeurGroupe = (715 - 70) / 12;
    const hauteurUtile = 200;
    const classes = ["s-engagements", "s-paiements", "s-encaissements"];
    const groupes = MOIS.map((libelle, i) => {
      const valeurs = [eng[i], pai[i], enc[i]];
      const x0 = 70 + i * largeurGroupe + 4;
      return {
        libelle, valeurs, xCentre: 70 + i * largeurGroupe + largeurGroupe / 2,
        barres: valeurs.map((v, k) => {
          const h = (v / max) * hauteurUtile;
          return { classe: classes[k], x: x0 + k * 16, y: 10 + hauteurUtile - h, h };
        }),
      };
    });
    return { groupes, maxTexte: formater(max) };
  });

  constructor() {
    this.exerciceId.valueChanges.pipe(takeUntilDestroyed()).subscribe(id => {
      this.exerciceChoisi.set(id);
      this.chargerLignes(id);
    });
  }

  ngOnInit() {
    if (this.estAdmin) {
      this.utilisateurService.lister().subscribe({
        next: liste => { this.comptes.set(liste); this.etat.set("ok"); },
        error: () => this.etat.set("echec"),
      });
      return;
    }
    forkJoin({
      exercices: this.exerciceService.lister(),
      mandats: this.mandatService.lister(),
      titres: this.recetteService.listerTitres(),
      encaissements: this.recetteService.listerEncaissements(),
      paiements: this.paiementService.lister(),
      engagements: this.engagementService.lister(),
      budgetsModificatifs: this.budgetModificatifService.lister(),
    }).subscribe({
      next: r => {
        this.exercices.set(r.exercices);
        this.mandats.set(r.mandats);
        this.titres.set(r.titres);
        this.encaissements.set(r.encaissements);
        this.paiements.set(r.paiements);
        this.engagements.set(r.engagements);
        this.budgetsModificatifs.set(r.budgetsModificatifs);
        this.etat.set("ok");
        const defaut = r.exercices.find(e => e.statut === "VALIDE") ?? r.exercices[0];
        if (defaut) this.exerciceId.setValue(defaut.id);
      },
      error: () => this.etat.set("echec"),
    });
  }

  private chargerLignes(exerciceId: number | null) {
    if (exerciceId === null) { this.lignes.set([]); return; }
    this.ligneService.lister(exerciceId).subscribe({
      next: liste => this.lignes.set(liste),
      error: () => this.lignes.set([]),
    });
  }
}
