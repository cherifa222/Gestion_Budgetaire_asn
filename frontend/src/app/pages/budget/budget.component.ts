import { DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Observable, finalize } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ExerciceService } from "../../core/exercice.service";
import { LIBELLE_SENS } from "../../core/libelles";
import { Exercice, LigneBudgetaire, SensLigne, Titre } from "../../core/modeles";
import { LigneService } from "../../core/ligne.service";
import { CodeLibelle, NomenclatureService } from "../../core/nomenclature.service";
import { NotificationService } from "../../core/notification.service";
import { OccupeDirective } from "../../partage/directives";
import { EnteteImpressionComponent } from "../../partage/entete-impression.component";
import { EtiquetteComponent } from "../../partage/etiquette.component";
type Niveau = "titre" | "chapitre" | "article" | "paragraphe";
type Etat = "chargement" | "ok" | "echec";
interface Ajout { niveau: Niveau; parentId: number | null; description: string; }
interface OptionParagraphe { id: number; texte: string; }
// Pourcentage de consommation à partir duquel une ligne de dépense est signalée
const SEUIL_ALERTE = 80;
const NOM_NIVEAU: Record<Niveau, string> = {
 titre: "Titre", chapitre: "Chapitre", article: "Article", paragraphe: "Paragraphe",
};
function somme(lignes: LigneBudgetaire[], champ: "montantPrevisionnel" | "montantConsomme" | "montantDisponible") {
 return lignes.reduce((total, l) => total + Number(l[champ] ?? 0), 0);
}
@Component({
 selector: "app-budget",
 standalone: true,
 imports: [DecimalPipe, ReactiveFormsModule, EtiquetteComponent, EnteteImpressionComponent, OccupeDirective],
 template: `
 <app-entete-impression [titre]="titreImpression()" />
 <div class="d-flex justify-content-between align-items-start gap-3">
 <div>
 <h1 class="page-titre">Budget</h1>
 <p class="page-sous">Nomenclature budgétaire et lignes de l'exercice choisi.</p>
 </div>
 <button type="button" class="btn btn-secondaire no-print" (click)="imprimer()">Imprimer</button>
 </div>
 <section class="bloc no-print">
 <div class="row g-3">
    <div class="col-md-4">
 <label class="form-label" for="exercice">Exercice</label>
 <select id="exercice" class="form-select" [formControl]="exerciceId">
 @for (e of exercices(); track e.id) { <option [ngValue]="e.id">{{ e.annee }}</option> }
 </select>
 </div>
 <div class="col-md-8 d-flex align-items-end">
 @if (exerciceChoisi(); as ex) { <span>Statut de
 l'exercice : <app-etiquette [statut]="ex.statut" /></span> }
 </div>
 </div>
 </section>
 <section class="bloc" aria-labelledby="t-nomenclature">
 <div class="entete-bloc">
 <h2 id="t-nomenclature">Nomenclature</h2>
 @if (estFinancier) {
 <button type="button" class="btn btn-secondaire btn-petit no-print"
 (click)="ouvrirAjout('titre', null, 'racine de la nomenclature')">Ajouter un titre</button>
 }
 </div>
 @if (ajout(); as nouveau) {
 <form class="panneau-ajout no-print" [formGroup]="formAjout" (ngSubmit)="enregistrerAjout()" novalidate>
 <p class="mb-2"><strong>Nouveau {{ nouveau.niveau }}</strong> dans : {{ nouveau.description }}</p>
 <div class="row g-3">
 <div class="col-md-3">
 <label class="form-label" for="ajout-code">Code</label>
 <input id="ajout-code" class="form-control" formControlName="code" autocomplete="off"
 [class.is-invalid]="codeInvalide()">
 @if (codeInvalide()) { <p class="message-champ">Lettres et chiffres, 10 caractères au plus, sans
 point.</p> }
 </div>
 <div class="col-md-6">
 <label class="form-label" for="ajout-libelle">Libellé</label>
 <input id="ajout-libelle" class="form-control" formControlName="libelle" autocomplete="off"
 [class.is-invalid]="libelleAjoutInvalide()">
 @if (libelleAjoutInvalide()) { <p class="message-champ">Le libellé est obligatoire.</p> }
 </div>
 <div class="col-md-3 d-flex align-items-end gap-2">
 <button type="submit" class="btn btn-principal" [appOccupe]="ajoutEnCours()">Enregistrer</button>
 <button type="button" class="btn btn-secondaire" (click)="fermerAjout()">Annuler</button>
 </div>
 </div>
 </form>
 }
 @if (etatNomenclature() === "chargement") { <p class="vide">Chargement en cours.</p> }
 @else if (etatNomenclature() === "echec") { <p class="message message-erreur">Impossible de charger la
 nomenclature.</p> }
 @else if (titres().length === 0) { <p class="vide">La nomenclature est vide. Le Service financier peut
 ajouter un premier titre.</p> }
 @else {
 <div class="arbre">
 @for (t of titres(); track t.id) {
 <details open>
 <summary><span class="code">{{ t.code }}</span>{{ t.libelle }}</summary>
 <div class="corps">
 @if (estFinancier) {
 <button type="button" class="btn btn-secondaire btn-petit no-print"
 (click)="ouvrirAjout('chapitre', t.id, 'titre ' + t.code)">Ajouter un chapitre</button>
 }
 @for (c of t.chapitres; track c.id) {
 <details open>
 <summary><span class="code">{{ t.code }}.{{ c.code }}</span>{{ c.libelle }}</summary>
 <div class="corps">
 @if (estFinancier) {
 <button type="button" class="btn btn-secondaire btn-petit no-print"
 (click)="ouvrirAjout('article', c.id, 'chapitre ' + t.code + '.' + c.code)">Ajouter
 un article</button>
 }
 @for (art of c.articles; track art.id) {
 <details open>
 <summary><span class="code">{{ t.code }}.{{ c.code }}.{{ art.code }}</span>{{ art.libelle
 }}</summary>
 <div class="corps">
 @if (estFinancier) {
 <button type="button" class="btn btn-secondaire btn-petit no-print"
 (click)="ouvrirAjout('paragraphe', art.id,
 'article ' + t.code + '.' + c.code + '.' +
 art.code)">Ajouter un paragraphe</button>
 }
 @for (p of art.paragraphes; track p.id) {
 <p class="feuille"><span class="code">{{ t.code }}.{{ c.code }}.{{ art.code }}.{{
    p.code }}</span>{{ p.libelle }}</p>
 }
 </div>
 </details>
 }
 </div>
 </details>
 }
 </div>
 </details>
 }
 </div>
 }
 </section>
 <section class="bloc" aria-labelledby="t-lignes">
 <h2 id="t-lignes">Lignes budgétaires</h2>
 @if (peutAjouterLignes()) {
 <form class="panneau-ajout no-print" [formGroup]="formLigne" (ngSubmit)="creerLigne()" novalidate>
 <h3 class="sous-titre">Nouvelle ligne</h3>
 @if (optionsParagraphes().length === 0) {
 <p class="aide-champ">Créez d'abord un paragraphe dans la nomenclature : une ligne s'y rattache.</p>
 }
 <div class="row g-3">
 <div class="col-md-6">
 <label class="form-label" for="ligne-paragraphe">Paragraphe de rattachement</label>
 <select id="ligne-paragraphe" class="form-select" formControlName="paragrapheId"
 [class.is-invalid]="ligneInvalide('paragrapheId')">
 <option [ngValue]="null">Choisir un paragraphe</option>
 @for (o of optionsParagraphes(); track o.id) { <option [ngValue]="o.id">{{ o.texte }}</option> }
 </select>
 @if (ligneInvalide('paragrapheId')) { <p class="message-champ">Choisissez un paragraphe.</p> }
 </div>
 <div class="col-md-6">
 <label class="form-label" for="ligne-libelle">Libellé de la ligne</label>
 <input id="ligne-libelle" class="form-control" formControlName="libelle" autocomplete="off"
 [class.is-invalid]="ligneInvalide('libelle')">
 @if (ligneInvalide('libelle')) { <p class="message-champ">Le libellé est obligatoire.</p> }
 </div>
 <div class="col-md-3">
 <label class="form-label" for="ligne-sens">Sens</label>
 <select id="ligne-sens" class="form-select" formControlName="sens"
 [class.is-invalid]="ligneInvalide('sens')">
 <option [ngValue]="null">Choisir</option>
 <option [ngValue]="'DEPENSE'">Dépense</option>
 <option [ngValue]="'RECETTE'">Recette</option>
 </select>
 @if (ligneInvalide('sens')) { <p class="message-champ">Choisissez dépense ou recette.</p> }
 </div>
 <div class="col-md-4">
 <label class="form-label" for="ligne-montant">Montant prévisionnel (FCFA)</label>
 <input id="ligne-montant" type="number" min="1" step="1" class="form-control"
 formControlName="montant"
 [class.is-invalid]="ligneInvalide('montant')">
 @if (ligneInvalide('montant')) { <p class="message-champ">Saisissez un montant entier supérieur à
 zéro.</p> }
 </div>
 <div class="col-md-3 d-flex align-items-end">
 <button type="submit" class="btn btn-principal" [appOccupe]="ligneEnCours()">Ajouter la ligne</button>
 </div>
 </div>
 </form>
 } @else if (estFinancier && exerciceChoisi()) {
 <p class="message message-alerte no-print">Les lignes ne peuvent être ajoutées que pendant la préparation
 du budget ou après un rejet.</p>
 }
 @if (etatLignes() === "aucun") { <p class="vide">Aucun exercice sélectionné.</p> }
 @else if (etatLignes() === "chargement") { <p class="vide">Chargement en cours.</p> }
 @else if (etatLignes() === "echec") { <p class="message message-erreur">Impossible de charger les lignes.</p>
 }
 @else if (lignes().length === 0) { <p class="vide">Cet exercice n'a pas encore de ligne budgétaire.</p> }
 @else {
 <div class="defilement-x">
 <table class="tableau">
 <caption>Lignes de l'exercice {{ exerciceChoisi()?.annee }}. Montants en FCFA.</caption>
 <thead>
 <tr><th>Code</th><th>Libellé</th><th>Sens</th><th class="num">Prévisionnel</th>
 <th class="num">Consommé</th><th class="num">Disponible</th><th>Consommation</th></tr>
 </thead>
 <tbody>
 @for (l of lignes(); track l.id) {
 <tr>
    <td>{{ l.codeComplet }}</td>
 <td>{{ l.libelle }}</td>
 <td>{{ libelleSens[l.sens] }}</td>
 <td class="num">{{ l.montantPrevisionnel | number: "1.0-0" }}</td>
 <td class="num">{{ l.montantConsomme | number: "1.0-0" }}</td>
 <td class="num">{{ l.montantDisponible | number: "1.0-0" }}</td>
 <td>
 @if (l.sens === "DEPENSE") {
 <span class="jauge" aria-hidden="true">
 <span [style.width.%]="plafonner(taux(l))"
 [class.alerte]="taux(l) >= seuil && taux(l) < 100"
 [class.depasse]="taux(l) >= 100"></span>
 </span>{{ taux(l) }} %
 @if (taux(l) >= 100) { <strong>Crédit épuisé</strong> }
 @else if (taux(l) >= seuil) { <strong>Seuil atteint</strong> }
 }
 </td>
 </tr>
 }
 </tbody>
 <tfoot>
 @for (t of totaux(); track t.sens) {
 <tr>
 <th colspan="3">Total des {{ t.sens === "DEPENSE" ? "dépenses" : "recettes" }} ({{ t.nombre
 }})</th>
 <td class="num"><strong>{{ t.previsionnel | number: "1.0-0" }}</strong></td>
 <td class="num"><strong>{{ t.consomme | number: "1.0-0" }}</strong></td>
 <td class="num"><strong>{{ t.disponible | number: "1.0-0" }}</strong></td>
 <td></td>
 </tr>
 }
 </tfoot>
 </table>
 </div>
 <p class="aide-champ">Pour les lignes de recette, le suivi ne passe pas par la consommation : il se fait
 avec les titres de recette.</p>
 }
 </section>
 `,
 styles: [`
 .entete-bloc { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom:
 .75rem; }
 .entete-bloc h2 { margin: 0; font-size: 1.15rem; }
 .sous-titre { font-size: 1rem; font-weight: 700; margin: 0 0 .75rem; }
 .panneau-ajout { border: 1px solid var(--accent); background: var(--surface); padding: 1rem; margin-bottom:
 1rem; }
 .arbre details { margin: .25rem 0; }
 .arbre summary { cursor: pointer; padding: .3rem .5rem; background: var(--surface-2); border: 1px solid
 var(--bordure); }
 .arbre .corps { margin-left: 1.25rem; padding: .4rem 0 .2rem .75rem; border-left: 2px solid var(--bordure); }
 .arbre .corps > button { margin-bottom: .4rem; }
 .code { font-weight: 700; font-variant-numeric: tabular-nums; margin-right: .6rem; }
 .feuille { margin: .2rem 0; padding: .2rem .5rem; }
 .jauge { display: inline-block; width: 6rem; height: .6rem; background: var(--surface-2);
 border: 1px solid var(--bordure); vertical-align: middle; margin-right: .5rem; }
 .jauge > span { display: block; height: 100%; background: var(--accent); }
 .jauge > span.alerte { background: var(--alerte); }
 .jauge > span.depasse { background: var(--danger); }
 @media print { .arbre summary { background: #fff; border-color: #888; } }
 `],
})
export class BudgetComponent implements OnInit {
 private auth = inject(AuthService);
 private exerciceService = inject(ExerciceService);
 private nomenclature = inject(NomenclatureService);
 private ligneService = inject(LigneService);
 private notification = inject(NotificationService);
 estFinancier = this.auth.role() === "SERVICE_FINANCIER";
 readonly libelleSens = LIBELLE_SENS;
 readonly seuil = SEUIL_ALERTE;
 exercices = signal<Exercice[]>([]);
 exerciceChoisi = signal<Exercice | null>(null);
 titres = signal<Titre[]>([]);
 lignes = signal<LigneBudgetaire[]>([]);
 etatNomenclature = signal<Etat>("chargement");
 etatLignes = signal<Etat | "aucun">("aucun");
 ajout = signal<Ajout | null>(null);
 ajoutEnCours = signal(false);
 ligneEnCours = signal(false);
 exerciceId = new FormControl<number | null>(null);
 formAjout = new FormGroup({
 code: new FormControl("", { nonNullable: true,
 validators: [Validators.required, Validators.pattern(/^[A-Za-z0-9]{1,10}$/)] }),
 libelle: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
 });
 formLigne = new FormGroup({
 paragrapheId: new FormControl<number | null>(null, [Validators.required]),
 libelle: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
 sens: new FormControl<SensLigne | null>(null, [Validators.required]),
 montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
 });
 titreImpression = computed(() => "Budget de l'exercice " + (this.exerciceChoisi()?.annee ?? ""));
 // Une ligne ne s'ajoute que pendant la préparation ou après un rejet (RG27)
 peutAjouterLignes = computed(() => {
 const e = this.exerciceChoisi();
 return this.estFinancier && !!e && (e.statut === "EN_PREPARATION" || e.statut === "REJETE");
 });
 // Liste à plat des paragraphes, avec leur code complet, pour le menu déroulant
 optionsParagraphes = computed<OptionParagraphe[]>(() => {
 const options: OptionParagraphe[] = [];
 for (const t of this.titres()) {
 for (const c of t.chapitres) {
 for (const a of c.articles) {
 for (const p of a.paragraphes) {
 options.push({ id: p.id, texte: [t.code, c.code, a.code, p.code].join(".") + " " + p.libelle });
 }
 }
 }
 }
 return options;
 });
 // Totaux séparés : on n'additionne jamais une dépense et une recette
 totaux = computed(() => (["DEPENSE", "RECETTE"] as SensLigne[])
 .map(sens => {
 const l = this.lignes().filter(x => x.sens === sens);
 return {
 sens, nombre: l.length,
 previsionnel: somme(l, "montantPrevisionnel"),
 consomme: somme(l, "montantConsomme"),
 disponible: somme(l, "montantDisponible"),
 };
 })
 .filter(t => t.nombre > 0));
 constructor() {
 this.exerciceId.valueChanges.pipe(takeUntilDestroyed()).subscribe(id => this.choisirExercice(id));
 }
 ngOnInit() {
 this.chargerNomenclature();
 this.exerciceService.lister().subscribe({
 next: liste => {
 this.exercices.set(liste);
 if (liste.length > 0) this.exerciceId.setValue(liste[0].id); // le plus récent
 else this.etatLignes.set("aucun");
 },
 error: () => this.etatLignes.set("echec"),
 });
 }
 // ----- Affichage -----
 taux(l: LigneBudgetaire): number {
 return l.montantPrevisionnel > 0 ? Math.round((l.montantConsomme / l.montantPrevisionnel) * 100) : 0;
 }
 plafonner(valeur: number): number { return Math.min(100, valeur); }
 imprimer() { window.print(); }
 codeInvalide() {
 const c = this.formAjout.controls.code;
 return c.invalid && (c.touched || c.dirty);
 }
 libelleAjoutInvalide() {
    const c = this.formAjout.controls.libelle;
 return c.invalid && (c.touched || c.dirty);
 }
 ligneInvalide(nom: "paragrapheId" | "libelle" | "sens" | "montant") {
 const c = this.formLigne.controls[nom];
 return c.invalid && (c.touched || c.dirty);
 }
 // ----- Chargements -----
 chargerNomenclature() {
 this.nomenclature.arbre().subscribe({
 next: liste => { this.titres.set(liste); this.etatNomenclature.set("ok"); },
 error: () => this.etatNomenclature.set("echec"),
 });
 }
 chargerLignes(exerciceId: number) {
 this.etatLignes.set("chargement");
 this.ligneService.lister(exerciceId).subscribe({
 next: liste => { this.lignes.set(liste); this.etatLignes.set("ok"); },
 error: () => this.etatLignes.set("echec"),
 });
 }
 private choisirExercice(id: number | null) {
 const e = this.exercices().find(x => x.id === id) ?? null;
 this.exerciceChoisi.set(e);
 this.formLigne.reset();
 if (!e) {
 this.lignes.set([]);
 this.etatLignes.set("aucun");
 return;
 }
 this.chargerLignes(e.id);
 }
 // ----- Nomenclature : ajout d'un titre, chapitre, article ou paragraphe -----
 ouvrirAjout(niveau: Niveau, parentId: number | null, description: string) {
 this.formAjout.reset({ code: "", libelle: "" });
 this.ajout.set({ niveau, parentId, description });
 }
 fermerAjout() {
 this.ajout.set(null);
 this.formAjout.reset({ code: "", libelle: "" });
 }
 enregistrerAjout() {
 const a = this.ajout();
 if (!a || this.ajoutEnCours()) return;
 if (this.formAjout.invalid) { this.formAjout.markAllAsTouched(); return; }
 const v = this.formAjout.getRawValue();
 const d: CodeLibelle = { code: v.code.trim(), libelle: v.libelle.trim() };
 let appel: Observable<unknown>;
 switch (a.niveau) {
 case "titre": appel = this.nomenclature.creerTitre(d); break;
 case "chapitre": appel = this.nomenclature.creerChapitre(a.parentId!, d); break;
 case "article": appel = this.nomenclature.creerArticle(a.parentId!, d); break;
 default: appel = this.nomenclature.creerParagraphe(a.parentId!, d);
 }
 this.ajoutEnCours.set(true);
 appel.pipe(finalize(() => this.ajoutEnCours.set(false))).subscribe({
 next: () => {
 this.notification.succes(NOM_NIVEAU[a.niveau] + " " + d.code + " créé.");
 this.fermerAjout();
 this.chargerNomenclature();
 },
 error: () => undefined, // message déjà affiché par l'intercepteur
 });
 }
 // ----- Lignes budgétaires -----
 creerLigne() {
 const e = this.exerciceChoisi();
 if (!e || this.ligneEnCours()) return;
 if (this.formLigne.invalid) { this.formLigne.markAllAsTouched(); return; }
 const v = this.formLigne.getRawValue();
 this.ligneEnCours.set(true);
 this.ligneService
 .creer(v.paragrapheId!, e.id, { libelle: v.libelle.trim(), montantPrevisionnel: v.montant!, sens: v.sens! })
 .pipe(finalize(() => this.ligneEnCours.set(false)))
 .subscribe({
    next: ligne => {
 this.notification.succes("Ligne " + ligne.codeComplet + " ajoutée.");
 this.formLigne.reset();
 this.chargerLignes(e.id);
 },
 error: () => undefined,
 });
 }
}