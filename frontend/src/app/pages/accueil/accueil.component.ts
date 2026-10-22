import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { AuthService } from "../../core/auth.service";
import { ExerciceService } from "../../core/exercice.service";
import { LIBELLE_ROLE } from "../../core/libelles";
import { Exercice, Mandat, TitreRecette, Utilisateur } from "../../core/modeles";
import { TachesService } from "../../core/taches.service";
import { UtilisateurService } from "../../core/utilisateur.service";
import { EnteteImpressionComponent } from "../../partage/entete-impression.component";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";

@Component({
  selector: "app-accueil",
  standalone: true,
  imports: [DatePipe, DecimalPipe, RouterLink, EtiquetteComponent, EnteteImpressionComponent],
  template: `
    <app-entete-impression titre="Tâches en attente" />
    <h1 class="page-titre">Bonjour, {{ auth.session()?.nom }}</h1>

    @if (voirExercices) {
      <section class="bloc" aria-labelledby="t-exercices">
        <h2 id="t-exercices">{{ role === "DG" ? "Exercices à valider" : "Exercices à préparer ou à corriger" }}</h2>
        @if (etatExercices() === "chargement") { <p class="vide">Chargement en cours.</p> }
        @else if (etatExercices() === "echec") { <p class="message message-erreur">Impossible de charger cette liste.</p> }
        @else if (exercices().length === 0) { <p class="vide">Aucun exercice en attente.</p> }
        @else {
          <div class="defilement-x">
            <table class="tableau">
              <thead><tr><th>Année</th><th>Statut</th><th>Observation</th><th class="no-print">Suite</th></tr></thead>
              <tbody>
                @for (e of exercices(); track e.id) {
                  <tr>
                    <td>{{ e.annee }}</td>
                    <td><app-etiquette [statut]="e.statut" /></td>
                    <td>{{ e.motifRejet ?? "" }}</td>
                    <td class="no-print"><a routerLink="/exercices">Ouvrir les exercices</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (voirComptes) {
      <section class="bloc" aria-labelledby="t-comptes">
        <h2 id="t-comptes">Comptes verrouillés</h2>
        @if (etatComptes() === "chargement") { <p class="vide">Chargement en cours.</p> }
        @else if (etatComptes() === "echec") { <p class="message message-erreur">Impossible de charger cette liste.</p> }
        @else if (comptes().length === 0) { <p class="vide">Aucun compte verrouillé.</p> }
        @else {
          <div class="defilement-x">
            <table class="tableau">
              <thead><tr><th>Nom</th><th>Identifiant</th><th>Tentatives échouées</th><th class="no-print">Suite</th></tr></thead>
              <tbody>
                @for (c of comptes(); track c.id) {
                  <tr>
                    <td>{{ c.nom }}</td>
                    <td>{{ c.login }}</td>
                    <td>{{ c.nombreTentativesEchouees }}</td>
                    <td class="no-print"><a routerLink="/utilisateurs">Gérer les comptes</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (voirMandats) {
      <section class="bloc" aria-labelledby="t-mandats">
        <div class="entete-bloc">
          <h2 id="t-mandats">{{ role === "DG" ? "Mandats à signer" : "Mandats en attente de signature du Directeur général" }}</h2>
          <button type="button" class="btn btn-secondaire btn-petit no-print" (click)="imprimer()">Imprimer</button>
        </div>
        @if (etatMandats() === "chargement") { <p class="vide">Chargement en cours.</p> }
        @else if (etatMandats() === "echec") { <p class="message message-erreur">Impossible de charger cette liste.</p> }
        @else if (mandats().length === 0) { <p class="vide">Aucun mandat en attente.</p> }
        @else {
          <div class="defilement-x">
            <table class="tableau">
              <thead><tr><th>N°</th><th>Bénéficiaire</th><th>Date d'émission</th><th class="num">Montant (FCFA)</th><th>Statut</th></tr></thead>
              <tbody>
                @for (m of mandats(); track m.id) {
                  <tr>
                    <td>{{ m.id }}</td>
                    <td>{{ m.tiers?.raisonSocialeOuNom ?? "Non renseigné" }}</td>
                    <td>{{ m.dateEmission | date: "dd/MM/yyyy" }}</td>
                    <td class="num">{{ m.montant | number: "1.0-0" }}</td>
                    <td><app-etiquette [statut]="m.statut" /></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    }

    @if (voirTitres) {
      <section class="bloc" aria-labelledby="t-titres">
        <h2 id="t-titres">{{ role === "SERVICE_FINANCIER" ? "Titres de recette à enregistrer" : "Titres de recette édités, en attente d'enregistrement" }}</h2>
        @if (etatTitres() === "chargement") { <p class="vide">Chargement en cours.</p> }
        @else if (etatTitres() === "echec") { <p class="message message-erreur">Impossible de charger cette liste.</p> }
        @else if (titres().length === 0) { <p class="vide">Aucun titre en attente.</p> }
        @else {
          <div class="defilement-x">
            <table class="tableau">
              <thead><tr><th>Référence</th><th>Débiteur</th><th>Date d'édition</th><th class="num">Montant initial (FCFA)</th><th>Statut</th></tr></thead>
              <tbody>
                @for (t of titres(); track t.id) {
                  <tr>
                    <td>{{ t.numTitre }}</td>
                    <td>{{ t.tiers?.raisonSocialeOuNom ?? "Non renseigné" }}</td>
                    <td>{{ t.dateEdition | date: "dd/MM/yyyy" }}</td>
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

    @if (!voirMandats && !voirTitres && !voirExercices && !voirComptes) {
      <p class="vide">Aucune tâche en attente pour ce profil.</p>
    }
  `,
  styles: [`
    .entete-bloc { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
    .entete-bloc h2 { margin: 0 0 .75rem; font-size: 1.15rem; }
  `],
})
export class AccueilComponent implements OnInit {
  auth = inject(AuthService);
  private taches = inject(TachesService);
  private exerciceService = inject(ExerciceService);
  private utilisateurService = inject(UtilisateurService);

  role = this.auth.role();
  libelleRole = this.role ? LIBELLE_ROLE[this.role] : "";

  voirMandats = this.role === "DG" || this.role === "SERVICE_FINANCIER";
  voirTitres = this.role === "SERVICE_FINANCIER" || this.role === "SERVICE_COMMERCIAL";
  voirExercices = this.role === "DG" || this.role === "SERVICE_FINANCIER";
  voirComptes = this.role === "ADMIN";

  mandats = signal<Mandat[]>([]);
  titres = signal<TitreRecette[]>([]);
  exercices = signal<Exercice[]>([]);
  comptes = signal<Utilisateur[]>([]);

  etatMandats = signal<Etat>("chargement");
  etatTitres = signal<Etat>("chargement");
  etatExercices = signal<Etat>("chargement");
  etatComptes = signal<Etat>("chargement");

  ngOnInit() {
    if (this.voirMandats) {
      this.taches.mandatsEnAttente().subscribe({
        next: liste => { this.mandats.set(liste); this.etatMandats.set("ok"); },
        error: () => this.etatMandats.set("echec"),
      });
    }
    if (this.voirTitres) {
      this.taches.titresEdites().subscribe({
        next: liste => { this.titres.set(liste); this.etatTitres.set("ok"); },
        error: () => this.etatTitres.set("echec"),
      });
    }
    if (this.voirExercices) {
      // Le DG voit les exercices soumis ; le Service financier ceux à préparer ou à corriger
      const retenus = this.role === "DG" ? ["SOUMIS"] : ["EN_PREPARATION", "REJETE"];
      this.exerciceService.lister().subscribe({
        next: liste => {
          this.exercices.set(liste.filter(e => retenus.includes(e.statut)));
          this.etatExercices.set("ok");
        },
        error: () => this.etatExercices.set("echec"),
      });
    }
    if (this.voirComptes) {
      this.utilisateurService.lister().subscribe({
        next: liste => {
          this.comptes.set(liste.filter(u => u.compteVerrouille));
          this.etatComptes.set("ok");
        },
        error: () => this.etatComptes.set("echec"),
      });
    }
  }

  imprimer() { window.print(); }
}