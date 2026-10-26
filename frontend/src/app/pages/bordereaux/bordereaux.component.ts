import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { forkJoin } from "rxjs";
import { MandatService } from "../../core/mandat.service";
import { AnnulationMandat, BordereauMandat, Mandat } from "../../core/modeles";
import { EnteteImpressionComponent } from "../../partage/entete-impression.component";
type Etat = "chargement" | "ok" | "echec";
type Mode = "liste" | "document" | "annulations";
@Component({
 selector: "app-bordereaux",
 standalone: true,
 imports: [DatePipe, DecimalPipe, EnteteImpressionComponent],
 host: {
 "[class.imp-document]": "mode() === 'document'",
 "[class.imp-annulations]": "mode() === 'annulations'",
 },
 template: `
 <app-entete-impression [titre]="titreImpression()" />
 <div class="d-flex justify-content-between align-items-start gap-3 no-print">
 <div>
 <h1 class="page-titre">Bordereaux et annulations</h1>
 <p class="page-sous">Regroupements de mandats signés et mandats annulés, prêts à imprimer.</p>
 </div>
 <button type="button" class="btn btn-secondaire" (click)="imprimer('liste')">Imprimer la liste</button>
 </div>
 @if (documentOuvert(); as doc) {
 <section class="bloc zone-document" aria-labelledby="t-doc">
 <h2 id="t-doc">Bordereau de mandats n° {{ doc.id }}</h2>
 <p>Émis le {{ doc.dateEmission | date: "dd/MM/yyyy" }}. {{ mandatsDe(doc.id).length }} mandat(s).</p>
 <div class="defilement-x">
 <table class="tableau">
 <thead><tr><th>Mandat n°</th><th>Bénéficiaire</th><th>Ligne</th><th>Signé par</th>
 <th class="num">Montant (FCFA)</th></tr></thead>
 <tbody>
 @for (m of mandatsDe(doc.id); track m.id) {
 <tr>
 <td>{{ m.id }}</td>
 <td>{{ m.tiers?.raisonSocialeOuNom }}</td>
 <td>{{ m.ligneBudgetaire?.codeComplet }}</td>
 <td>{{ m.signataire?.nom }}</td>
 <td class="num">{{ m.montant | number: "1.0-0" }}</td>
 </tr>
 }
 </tbody>
 <tfoot><tr><th colspan="4">Total du bordereau</th>
 <td class="num"><strong>{{ total(doc.id) | number: "1.0-0" }}</strong></td></tr></tfoot>
 </table>
 </div>
 <div class="signatures"><div>Le Service financier</div><div>Le Directeur général</div></div>
 <div class="d-flex gap-2 mt-4 no-print">
 <button type="button" class="btn btn-principal" (click)="imprimer('document')">Imprimer ce
 bordereau</button>
 <button type="button" class="btn btn-secondaire" (click)="fermer()">Fermer</button>
 </div>
 </section>
 }
 <section class="bloc zone-liste" aria-labelledby="t-liste">
 <h2 id="t-liste">Bordereaux de mandats</h2>
 @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
 @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données.</p> }
 @else if (bordereaux().length === 0) { <p class="vide">Aucun bordereau pour le moment. Ils se créent depuis
 la page Mandats.</p> }
 @else {
 <div class="defilement-x">
    <table class="tableau">
 <thead><tr><th>N°</th><th>Date</th><th class="num">Mandats</th><th class="num">Total (FCFA)</th>
 <th class="no-print">Action</th></tr></thead>
 <tbody>
 @for (b of bordereaux(); track b.id) {
 <tr>
 <td>{{ b.id }}</td>
 <td>{{ b.dateEmission | date: "dd/MM/yyyy" }}</td>
 <td class="num">{{ mandatsDe(b.id).length }}</td>
 <td class="num">{{ total(b.id) | number: "1.0-0" }}</td>
 <td class="no-print">
 <button type="button" class="btn btn-secondaire btn-petit"
 (click)="ouvrir(b.id)">Ouvrir</button>
 </td>
 </tr>
 }
 </tbody>
 </table>
 </div>
 }
 </section>
 <section class="bloc zone-annulations" aria-labelledby="t-annul">
 <div class="entete-bloc">
 <h2 id="t-annul">Annulations de mandats</h2>
 <button type="button" class="btn btn-secondaire btn-petit no-print"
 (click)="imprimer('annulations')">Imprimer le bordereau d'annulation</button>
 </div>
 @if (etat() === "ok" && annulations().length === 0) { <p class="vide">Aucun mandat annulé.</p> }
 @else if (etat() === "ok") {
 <div class="defilement-x">
 <table class="tableau">
 <thead><tr><th>Date</th><th>N°</th><th>Mandat n°</th><th>Bénéficiaire</th>
 <th class="num">Crédit restitué (FCFA)</th><th>Motif</th></tr></thead>
 <tbody>
 @for (a of annulations(); track a.id) {
 <tr>
 <td>{{ a.date | date: "dd/MM/yyyy" }}</td>
 <td>{{ a.id }}</td>
 <td>{{ a.mandat.id }}</td>
 <td>{{ a.mandat.tiers?.raisonSocialeOuNom }}</td>
 <td class="num">{{ a.mandat.montant | number: "1.0-0" }}</td>
 <td>{{ a.motif }}</td>
 </tr>
 }
 </tbody>
 <tfoot><tr><th colspan="4">Total restitué</th>
 <td class="num"><strong>{{ totalAnnulations() | number: "1.0-0"
 }}</strong></td><td></td></tr></tfoot>
 </table>
 </div>
 <div class="signatures"><div>Le Service financier</div><div>Le Directeur général</div></div>
 }
 </section>
 `,
 styles: [`
 .entete-bloc { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom:
 .75rem; }
 .entete-bloc h2 { margin: 0; font-size: 1.15rem; }
 .signatures { display: flex; justify-content: space-between; gap: 2rem; margin-top: 3rem; }
 .signatures div { width: 40%; border-top: 1px solid var(--texte); padding-top: .4rem; text-align: center; }
 @media print {
 .zone-document { display: none; }
 :host(.imp-document) .zone-document { display: block; }
 :host(.imp-document) .zone-liste, :host(.imp-document) .zone-annulations { display: none !important; }
 :host(.imp-annulations) .zone-liste, :host(.imp-annulations) .zone-document { display: none !important; }
 }
 `],
})
export class BordereauxComponent implements OnInit {
 private service = inject(MandatService);
 bordereaux = signal<BordereauMandat[]>([]);
 mandats = signal<Mandat[]>([]);
 annulations = signal<AnnulationMandat[]>([]);
 etat = signal<Etat>("chargement");
 ouvert = signal<number | null>(null);
 mode = signal<Mode>("liste");
 documentOuvert = computed(() => this.bordereaux().find(b => b.id === this.ouvert()) ?? null);
 totalAnnulations = computed(() => this.annulations()
 .reduce((somme, a) => somme + Number(a.mandat.montant), 0));
 titreImpression = computed(() => {
 switch (this.mode()) {
 case "document": return "Bordereau de mandats n° " + this.ouvert();
 case "annulations": return "Bordereau d'annulation de mandats";
 default: return "Bordereaux de mandats et annulations";
 }
 });
 ngOnInit() {
 forkJoin({
 bordereaux: this.service.listerBordereaux(),
 mandats: this.service.lister(),
 annulations: this.service.listerAnnulations(),
 }).subscribe({
 next: r => {
 this.bordereaux.set(r.bordereaux);
 this.mandats.set(r.mandats);
 this.annulations.set(r.annulations);
 this.etat.set("ok");
 },
 error: () => this.etat.set("echec"),
 });
 }
 // Mandats rattachés à un bordereau, et leur total
 mandatsDe(bordereauId: number): Mandat[] {
 return this.mandats().filter(m => m.bordereauMandat?.id === bordereauId);
 }
 total(bordereauId: number): number {
 return this.mandatsDe(bordereauId).reduce((somme, m) => somme + Number(m.montant), 0);
 }
 ouvrir(id: number) {
 this.ouvert.set(id);
 setTimeout(() => document.getElementById("t-doc")?.scrollIntoView(), 0);
 }
 fermer() { this.ouvert.set(null); }
 // Choisit ce qui s'imprime : la liste, un bordereau seul, ou le bordereau d'annulation
 imprimer(mode: Mode) {
 this.mode.set(mode);
 setTimeout(() => {
 window.print();
 this.mode.set("liste");
 }, 100);
 }
}
