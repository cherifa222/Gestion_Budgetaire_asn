import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, inject, signal } from "@angular/core";
import { AuthService } from "../../core/auth.service";
import { LIBELLE_ROLE } from "../../core/libelles";
import { Mandat, TitreRecette } from "../../core/modeles";
import { TachesService } from "../../core/taches.service";
import { EnteteImpressionComponent } from "../../partage/entete-impression.component";
import { EtiquetteComponent } from "../../partage/etiquette.component";
type Etat = "chargement" | "ok" | "echec";
@Component({
 selector: "app-accueil",
 standalone: true,
 imports: [DatePipe, DecimalPipe, EtiquetteComponent, EnteteImpressionComponent],
 template: `
 <app-entete-impression titre="Tâches en attente" />
 <h1 class="page-titre">Bonjour, {{ auth.session()?.nom }}</h1>
 <p class="page-sous">
 {{ libelleRole }}. Session ouverte jusqu'à {{ auth.session()?.expiration | date: "HH:mm" }}.
 </p>
 @if (voirMandats) {
 <section class="bloc" aria-labelledby="t-mandats">
 <div class="entete-bloc">
 <h2 id="t-mandats">{{ role === "DG" ? "Mandats à signer" :
 "Mandats en attente de signature du Directeur général" }}</h2>
 <button type="button" class="btn btn-secondaire btn-petit no-print" (click)="imprimer()">Imprimer</button>
 </div>
 @if (etatMandats() === "chargement") { <p class="vide">Chargement en cours.</p> }
 @else if (etatMandats() === "echec") { <p class="message message-erreur">Impossible de charger cette
 liste.</p> }
 @else if (mandats().length === 0) { <p class="vide">Aucun mandat en attente.</p> }
 @else {
 <div class="defilement-x">
 <table class="tableau">
 <thead><tr><th>N°</th><th>Bénéficiaire</th><th>Date
 d'émission</th><th class="num">Montant (FCFA)</th><th>Statut</th></tr></thead>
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
 <h2 id="t-titres">{{ role === "SERVICE_FINANCIER" ? "Titres de recette à enregistrer" :
 "Titres de recette édités, en attente d'enregistrement" }}</h2>
 @if (etatTitres() === "chargement") { <p class="vide">Chargement en cours.</p> }
 @else if (etatTitres() === "echec") { <p class="message message-erreur">Impossible de charger cette
 liste.</p> }
 @else if (titres().length === 0) { <p class="vide">Aucun titre en attente.</p> }
 @else {
 <div class="defilement-x">
 <table class="tableau">
 <thead><tr><th>Référence</th><th>Débiteur</th><th>Date
 d'édition</th><th class="num">Montant initial (FCFA)</th><th>Statut</th></tr></thead>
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
 @if (!voirMandats && !voirTitres) {
 <p class="vide">Aucune tâche budgétaire pour ce profil.</p>
 }
 `,
 styles: [`.entete-bloc { display: flex; justify-content: space-between; align-items: center; gap: 1rem; }
 .entete-bloc h2 { margin: 0 0 .75rem; font-size: 1.15rem; }`],
})
export class AccueilComponent implements OnInit {
 auth = inject(AuthService);
 private taches = inject(TachesService);
 role = this.auth.role();
 libelleRole = this.role ? LIBELLE_ROLE[this.role] : "";
 voirMandats = this.role === "DG" || this.role === "SERVICE_FINANCIER";
 voirTitres = this.role === "SERVICE_FINANCIER" || this.role === "SERVICE_COMMERCIAL";
 mandats = signal<Mandat[]>([]);
 titres = signal<TitreRecette[]>([]);
 etatMandats = signal<Etat>("chargement");
 etatTitres = signal<Etat>("chargement");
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
 }
 imprimer() { window.print(); }
}