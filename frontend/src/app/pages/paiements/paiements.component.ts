import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize, forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import { documentPaiement } from "../../core/documents";
import { LIBELLE_MODE_PAIEMENT } from "../../core/libelles";
import { MandatService } from "../../core/mandat.service";
import { Mandat, ModePaiement, Paiement } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { PaiementService } from "../../core/paiement.service";
import { OccupeDirective } from "../../partage/directives";
type Etat = "chargement" | "ok" | "echec";
const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
@Component({
 selector: "app-paiements",
 standalone: true,
 imports: [DatePipe, DecimalPipe, ReactiveFormsModule, OccupeDirective],
 template: `
 <h1 class="page-titre">Paiements</h1>
 <p class="page-sous">Règlement des mandats signés, en une ou plusieurs fois. Le reste à payer est suivi pour chaque
 mandat.</p>
 @if (cible(); as m) {
 <section class="bloc panneau-paiement no-print" aria-labelledby="t-payer">
 <h2 id="t-payer">Payer le mandat n° {{ m.id }}</h2>
 <p>Bénéficiaire : <strong>{{ m.tiers?.raisonSocialeOuNom }}</strong>. Compte bancaire : {{ m.tiers?.compteBancaire }}.
 Montant du mandat : <strong>{{ m.montant | number: "1.0-0" }} FCFA</strong>. Déjà payé :
 <strong>{{ paye(m) | number: "1.0-0" }} FCFA</strong>. Reste à payer :
 <strong>{{ reste(m) | number: "1.0-0" }} FCFA</strong>.</p>
 <form [formGroup]="formulaire" (ngSubmit)="payer()" novalidate>
 <div class="row g-3">
 <div class="col-md-4">
 <label class="form-label" for="pai-montant">Montant payé (FCFA)</label>
 <input id="pai-montant" type="number" min="1" step="1" class="form-control" formControlName="montant"
 [class.is-invalid]="invalide('montant')">
 @if (invalide('montant')) { <p class="message-champ">{{ messageMontant() }}</p> }
 </div>
 <div class="col-md-3">
 <label class="form-label" for="pai-mode">Mode de paiement</label>
 <select id="pai-mode" class="form-select" formControlName="mode" [class.is-invalid]="invalide('mode')">
 <option [ngValue]="null">Choisir</option>
 @for (mode of modes; track mode) { <option [ngValue]="mode">{{ libelleMode[mode] }}</option> }
 </select>
 @if (invalide('mode')) { <p class="message-champ">Choisissez le mode de paiement.</p> }
 </div>
 <div class="col-md-5">
 <label class="form-label" for="pai-reference">Référence (numéro de chèque, de virement...)</label>
 <input id="pai-reference" class="form-control" formControlName="reference" maxlength="100" autocomplete="off">
 </div>
 </div>
 <p class="mt-3 mb-0">Reste à payer après ce paiement : <strong>{{ resteApres() | number: "1.0-0" }} FCFA</strong>.</p>
 <div class="d-flex gap-2 mt-3">
  <button type="submit" class="btn btn-principal" [appOccupe]="enCours()">Enregistrer le paiement</button>
 <button type="button" class="btn btn-secondaire" (click)="fermer()">Annuler</button>
 </div>
 </form>
 </section>
 }
 <section class="bloc" aria-labelledby="t-apayer">
 <h2 id="t-apayer">Mandats à payer</h2>
 @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
 @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données.</p> }
 @else if (aPayer().length === 0) { <p class="vide">Aucun mandat signé en attente de paiement.</p> }
 @else {
 <div class="defilement-x">
 <table class="tableau">
 <caption>Mandats signés dont le reste à payer est positif. Montants en FCFA.</caption>
 <thead>
 <tr><th>Mandat</th><th>Bénéficiaire</th><th>Ligne</th><th class="num">Montant</th><th class="num">Payé</th>
 <th class="num">Reste à payer</th>
 @if (estFinancier) { <th class="no-print">Action</th> }</tr>
 </thead>
 <tbody>
 @for (m of aPayer(); track m.id) {
 <tr>
 <td>n° {{ m.id }}</td>
 <td>{{ m.tiers?.raisonSocialeOuNom }}</td>
 <td>{{ m.ligneBudgetaire?.codeComplet }}</td>
 <td class="num">{{ m.montant | number: "1.0-0" }}</td>
 <td class="num">{{ paye(m) | number: "1.0-0" }}</td>
 <td class="num">{{ reste(m) | number: "1.0-0" }}</td>
 @if (estFinancier) {
 <td class="no-print">
 <button type="button" class="btn btn-principal btn-petit" (click)="ouvrir(m)">Payer</button>
 </td>
 }
 </tr>
 }
 </tbody>
 <tfoot>
 <tr><th colspan="5">Total restant à payer</th>
 <td class="num"><strong>{{ totalReste() | number: "1.0-0" }}</strong></td>
 @if (estFinancier) { <td class="no-print"></td> }</tr>
 </tfoot>
 </table>
 </div>
 }
 </section>
 <section class="bloc" aria-labelledby="t-paiements">
 <h2 id="t-paiements">Paiements enregistrés</h2>
 @if (etat() === "ok" && paiements().length === 0) { <p class="vide">Aucun paiement pour le moment.</p> }
 @else if (etat() === "ok") {
 <div class="defilement-x">
 <table class="tableau">
 <caption>Du plus récent au plus ancien</caption>
 <thead>
 <tr><th>N°</th><th>Date</th><th>Mandat</th><th>Bénéficiaire</th><th>Mode</th><th>Référence</th>
 <th class="num">Montant (FCFA)</th><th class="no-print">Document</th></tr>
 </thead>
 <tbody>
 @for (p of paiements(); track p.id) {
 <tr>
 <td>{{ p.id }}</td>
 <td>{{ p.datePaiement | date: "dd/MM/yyyy" }}</td>
 <td>n° {{ p.mandat.id }}</td>
 <td>{{ p.mandat.tiers?.raisonSocialeOuNom }}</td>
 <td>{{ libelleMode[p.modePaiement] }}</td>
 <td>{{ p.reference }}</td>
 <td class="num">{{ p.montant | number: "1.0-0" }}</td>
 <td class="no-print">
 <button type="button" class="btn btn-secondaire btn-petit" (click)="imprimer(p)">Imprimer</button>
 </td>
 </tr>
 }
 </tbody>
 <tfoot>
 <tr><th colspan="6">Total payé</th><td class="num"><strong>{{ totalPaye() | number: "1.0-0" }}</strong></td>
 <td class="no-print"></td></tr>
 </tfoot>
 </table>
 </div>
 }
 </section>
 `,
 styles: [`.panneau-paiement { border-color: var(--accent); }`],
})
export class PaiementsComponent implements OnInit {
 private auth = inject(AuthService);
 private mandatService = inject(MandatService);
 private paiementService = inject(PaiementService);
 private confirmation = inject(ConfirmationService);
 private notification = inject(NotificationService);
 private documents = inject(DocumentService);
 estFinancier = this.auth.role() === "SERVICE_FINANCIER";
 readonly modes: ModePaiement[] = ["VIREMENT", "CHEQUE", "ESPECES"];
 readonly libelleMode = LIBELLE_MODE_PAIEMENT;
 mandats = signal<Mandat[]>([]);
 paiements = signal<Paiement[]>([]);
 etat = signal<Etat>("chargement");
 cible = signal<Mandat | null>(null);
 enCours = signal(false);
 formulaire = new FormGroup({
 montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
 mode: new FormControl<ModePaiement | null>(null, [Validators.required]),
 reference: new FormControl("", { nonNullable: true }),
 });
 aPayer = computed(() => this.mandats().filter(m => m.statut === "SIGNE" && this.reste(m) > 0));
 totalReste = computed(() => this.aPayer().reduce((s, m) => s + this.reste(m), 0));
 totalPaye = computed(() => this.paiements().reduce((s, p) => s + Number(p.montant), 0));
 ngOnInit() { this.charger(); }
 // Montant déjà payé sur un mandat, et reste à payer
 paye(m: Mandat): number {
 return this.paiements().filter(p => p.mandat.id === m.id).reduce((s, p) => s + Number(p.montant), 0);
 }
 reste(m: Mandat): number { return Number(m.montant) - this.paye(m); }
 invalide(nom: "montant" | "mode") {
 const c = this.formulaire.controls[nom];
 return c.invalid && (c.touched || c.dirty);
 }
 messageMontant(): string {
 return this.formulaire.controls.montant.errors?.["max"]
 ? "Le paiement ne peut pas dépasser le reste à payer."
 : "Saisissez un montant entier supérieur à zéro.";
 }
 resteApres(): number {
 const m = this.cible();
 return m ? this.reste(m) - Number(this.formulaire.controls.montant.value ?? 0) : 0;
 }
 imprimer(p: Paiement) {
 this.documents.ouvrir(documentPaiement(p, this.paye(p.mandat)));
 }
 charger() {
 forkJoin({ mandats: this.mandatService.lister(), paiements: this.paiementService.lister() }).subscribe({
 next: r => { this.mandats.set(r.mandats); this.paiements.set(r.paiements); this.etat.set("ok"); },
 error: () => this.etat.set("echec"),
 });
 }
 ouvrir(m: Mandat) {
 const reste = this.reste(m);
 this.formulaire.controls.montant.setValidators([Validators.required, Validators.min(1), Validators.max(reste)]);
 this.formulaire.reset({ montant: reste, mode: null, reference: "" }); // on propose le reste complet
 this.cible.set(m);
 setTimeout(() => document.getElementById("pai-montant")?.focus(), 0);
 }
 fermer() { this.cible.set(null); }
 async payer() {
 const m = this.cible();
 if (!m || this.enCours()) return;
 if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
 const v = this.formulaire.getRawValue();
 const r = await this.confirmation.demander({
 titre: "Enregistrer ce paiement ?",
 message: formater(v.montant!) + " FCFA au profit de " + m.tiers?.raisonSocialeOuNom + ", mandat n° " + m.id
 + ", par " + this.libelleMode[v.mode!].toLowerCase() + ". Reste à payer : "
 + formater(this.resteApres()) + " FCFA. Un mandat payé ne peut plus être annulé.",
 libelleConfirmer: "Enregistrer le paiement",
 });
 if (!r.confirme) return;
 this.enCours.set(true);
 this.paiementService.payer({
 mandatId: m.id, montant: v.montant!, modePaiement: v.mode!, reference: v.reference.trim() || null,
 }).pipe(finalize(() => this.enCours.set(false))).subscribe({
 next: p => {
 this.notification.succes("Paiement n° " + p.id + " de " + formater(Number(p.montant)) + " FCFA enregistré.");
 this.fermer();
 this.charger();
 },
 error: () => undefined, // refus du serveur (mandat non signé, reste dépassé) déjà affiché
 });
 }
}