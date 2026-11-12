import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Observable, finalize, forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import { documentMandat } from "../../core/documents";
import { GestionService } from "../../core/gestion.service";
import { MandatService } from "../../core/mandat.service";
import { PaiementService } from "../../core/paiement.service";
import { Mandat, Paiement, StatutMandat } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";
type FiltreStatut = "TOUS" | StatutMandat;

const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

// Minuscules et sans accents, pour comparer et chercher
function normaliser(texte: string | null | undefined): string {
  return (texte ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

@Component({
  selector: "app-mandats",
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, EtiquetteComponent, OccupeDirective],
  template: `
    <div class="d-flex justify-content-between align-items-start gap-3">
      <div>
        <h1 class="page-titre">Mandats</h1>
        <p class="page-sous">Mandats émis, signés ou annulés, et regroupement en bordereau.</p>
      </div>
    </div>

    @if (edition(); as ed) {
      <section class="bloc no-print" aria-labelledby="t-edition">
        <h2 id="t-edition">Modifier le mandat n° {{ ed.id }}</h2>
        <p class="aide-champ">Seul un mandat émis, pas encore signé, peut être modifié. Le montant vient de la liquidation et ne se change pas ici.</p>
        <form [formGroup]="formulaireEdition" (ngSubmit)="enregistrerEdition()" novalidate>
          <div class="row g-3">
            <div class="col-md-4">
              <label class="form-label" for="edit-date">Date d'émission</label>
              <input id="edit-date" type="date" class="form-control" formControlName="dateEmission" [max]="aujourdhui">
            </div>
            <div class="col-md-8">
              <label class="form-label" for="edit-objet">Objet du paiement (référence)</label>
              <input id="edit-objet" class="form-control" formControlName="objet" maxlength="255" autocomplete="off">
            </div>
          </div>
          <div class="d-flex gap-2 mt-3">
            <button type="submit" class="btn btn-principal" [appOccupe]="editionEnCours()">Enregistrer</button>
            <button type="button" class="btn btn-secondaire" (click)="fermerEdition()">Annuler</button>
          </div>
        </form>
      </section>
    }

    <section class="bloc">
      <div class="row g-3 mb-3 no-print">
        <div class="col-md-4">
          <label class="form-label" for="man-filtre">Statut</label>
          <select id="man-filtre" class="form-select" [value]="statutFiltre()" (change)="changerStatut($event)">
            <option value="TOUS">Tous</option>
            <option value="EMIS">Émis (à signer)</option>
            <option value="SIGNE">Signés</option>
            <option value="ANNULE">Annulés</option>
          </select>
        </div>
        <div class="col-md-8">
          <label class="form-label" for="man-recherche">Rechercher</label>
          <input id="man-recherche" type="search" class="form-control" placeholder="Numéro, bénéficiaire ou ligne"
                 [value]="recherche()" (input)="changerRecherche($event)">
        </div>
      </div>

      @if (estFinancier) {
        <p class="aide-champ no-print">Seuls les mandats signés qui ne sont pas encore dans un bordereau peuvent être cochés.</p>
        @if (selection().length > 0) {
          <div class="message no-print" role="status">
            {{ selection().length }} mandat(s) sélectionné(s), total <strong>{{ totalSelection() | number: "1.0-0" }} FCFA</strong>.
            <button type="button" class="btn btn-principal btn-petit ms-2" [appOccupe]="bordereauEnCours()"
                    (click)="creerBordereau()">Créer le bordereau</button>
            <button type="button" class="btn btn-secondaire btn-petit ms-2" (click)="viderSelection()">Tout désélectionner</button>
          </div>
        }
      }

      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les mandats.</p> }
      @else if (mandats().length === 0) { <p class="vide">Aucun mandat pour le moment.</p> }
      @else if (visibles().length === 0) { <p class="vide">Aucun mandat ne correspond à la recherche.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>{{ visibles().length }} mandat(s) affiché(s) sur {{ mandats().length }}</caption>
            <thead>
              <tr>
                @if (estFinancier) { <th class="no-print"><span class="visually-hidden">Sélection</span></th> }
                <th>N°</th><th>Date</th><th>Bénéficiaire</th><th>Ligne</th>
                <th class="num">Montant (FCFA)</th><th>Statut</th><th>Signataire</th><th>Bordereau</th><th>Objet</th><th class="num">Payé</th><th class="num">Reste à payer</th>
                <th class="no-print">Actions</th>
              </tr>
            </thead>
            <tbody>
              @for (m of visibles(); track m.id) {
                <tr>
                  @if (estFinancier) {
                    <td class="no-print">
                      @if (selectionnable(m)) {
                        <input type="checkbox" class="form-check-input" [checked]="selection().includes(m.id)"
                               (change)="basculerSelection(m.id)" [attr.aria-label]="'Sélectionner le mandat n° ' + m.id">
                      }
                    </td>
                  }
                  <td>{{ m.id }}</td>
                  <td>{{ m.dateEmission | date: "dd/MM/yyyy" }}</td>
                  <td>{{ m.tiers?.raisonSocialeOuNom }}</td>
                  <td>{{ m.ligneBudgetaire?.codeComplet }}</td>
                  <td class="num">{{ m.montant | number: "1.0-0" }}</td>
                  <td><app-etiquette [statut]="m.statut" /></td>
                  <td>{{ m.signataire?.nom }}</td>
                  <td>{{ m.bordereauMandat ? "n° " + m.bordereauMandat.id : "" }}</td>
                  <td>{{ m.objet }}</td>
                  <td class="num">@if (m.statut === "SIGNE") { {{ paye(m) | number: "1.0-0" }} }</td>
                  <td class="num">@if (m.statut === "SIGNE") { {{ reste(m) | number: "1.0-0" }} }</td>
                  <td class="no-print">
                    <div class="actions">
                      @if (estDG && m.statut === "EMIS") {
                        <button type="button" class="btn btn-principal btn-petit" [appOccupe]="actionEnCours() === m.id"
                                (click)="signer(m)">Signer</button>
                      }
                      @if (estFinancier && (m.statut === "EMIS" || m.statut === "SIGNE") && paye(m) === 0) {
                        <button type="button" class="btn btn-risque btn-petit" [appOccupe]="actionEnCours() === m.id"
                                (click)="annuler(m)">Annuler</button>
                      }
                      <button type="button" class="btn btn-secondaire btn-petit" (click)="imprimer(m)">Imprimer</button>
                      @if (estFinancier && m.statut === "EMIS") {
                        <button type="button" class="btn btn-secondaire btn-petit" (click)="ouvrirEdition(m)">Modifier</button>
                        @if (!m.bordereauMandat) {
                          <button type="button" class="btn btn-risque btn-petit" [appOccupe]="actionEnCours() === m.id"
                                  (click)="supprimer(m)">Supprimer</button>
                        }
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

export class MandatsComponent implements OnInit {
  private auth = inject(AuthService);
  private service = inject(MandatService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private gestion = inject(GestionService);
  private paiementService = inject(PaiementService);
  private documents = inject(DocumentService);

  estDG = this.auth.role() === "DG";
  estFinancier = this.auth.role() === "SERVICE_FINANCIER";

  mandats = signal<Mandat[]>([]);
  paiements = signal<Paiement[]>([]);
  etat = signal<Etat>("chargement");
  statutFiltre = signal<FiltreStatut>("TOUS");
  recherche = signal("");
  selection = signal<number[]>([]);
  actionEnCours = signal<number | null>(null);
  bordereauEnCours = signal(false);
  edition = signal<Mandat | null>(null);
  editionEnCours = signal(false);
  readonly aujourdhui = new Date().toISOString().substring(0, 10);

  formulaireEdition = new FormGroup({
    dateEmission: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
    objet: new FormControl("", { nonNullable: true, validators: [Validators.maxLength(255)] }),
  });

  visibles = computed(() => {
    const statut = this.statutFiltre();
    const mot = normaliser(this.recherche());
    return this.mandats().filter(m => {
      const statutOk = statut === "TOUS" || m.statut === statut;
      const texteOk = !mot || [String(m.id), m.tiers?.raisonSocialeOuNom, m.ligneBudgetaire?.codeComplet,
        m.ligneBudgetaire?.libelle].some(v => normaliser(v).includes(mot));
      return statutOk && texteOk;
    });
  });

  totalSelection = computed(() => this.mandats()
    .filter(m => this.selection().includes(m.id))
    .reduce((somme, m) => somme + Number(m.montant), 0));

  ngOnInit() { this.charger(); }

  // ----- Affichage -----
  imprimer(m: Mandat) { this.documents.ouvrir(documentMandat(m)); }

  // ----- Modification et suppression d'un mandat émis (pas encore signé) -----
  ouvrirEdition(m: Mandat) {
    this.formulaireEdition.reset({ dateEmission: m.dateEmission.substring(0, 10), objet: m.objet ?? "" });
    this.edition.set(m);
  }

  fermerEdition() { this.edition.set(null); }

  enregistrerEdition() {
    const m = this.edition();
    if (!m || this.editionEnCours()) return;
    if (this.formulaireEdition.invalid) { this.formulaireEdition.markAllAsTouched(); return; }
    const v = this.formulaireEdition.getRawValue();
    this.editionEnCours.set(true);
    this.gestion.modifierMandat(m.id, { objet: v.objet.trim() || null, dateEmission: v.dateEmission })
      .pipe(finalize(() => this.editionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.notification.succes("Mandat n° " + m.id + " modifié.");
          this.fermerEdition();
          this.charger();
        },
        error: () => undefined,
      });
  }

  async supprimer(m: Mandat) {
    const r = await this.confirmation.demander({
      titre: "Supprimer le mandat n° " + m.id + " ?",
      message: "Ce mandat émis, jamais signé, sera effacé. La liquidation reste en place "
             + "et un nouveau mandat pourra être émis. "
             + "Pour un mandat signé, utilisez plutôt l'annulation, qui conserve la trace.",
      libelleConfirmer: "Supprimer", risque: true,
    });
    if (r.confirme) this.executer(m.id, this.gestion.supprimerMandat(m.id), "Mandat n° " + m.id + " supprimé.");
  }
  changerStatut(e: Event) { this.statutFiltre.set((e.target as HTMLSelectElement).value as FiltreStatut); }
  changerRecherche(e: Event) { this.recherche.set((e.target as HTMLInputElement).value); }

  // Montant déjà payé sur un mandat, et reste à payer
  paye(m: Mandat): number {
    return this.paiements().filter(p => p.mandat.id === m.id).reduce((s, p) => s + Number(p.montant), 0);
  }
  reste(m: Mandat): number { return Number(m.montant) - this.paye(m); }

  // Un mandat ne rejoint un bordereau que s'il est signé et pas déjà regroupé
  selectionnable(m: Mandat): boolean {
    return this.estFinancier && m.statut === "SIGNE" && !m.bordereauMandat;
  }
  basculerSelection(id: number) {
    this.selection.update(liste => liste.includes(id) ? liste.filter(x => x !== id) : [...liste, id]);
  }
  viderSelection() { this.selection.set([]); }

  charger() {
    forkJoin({ mandats: this.service.lister(), paiements: this.paiementService.lister() }).subscribe({
      next: r => {
        this.mandats.set(r.mandats);
        this.paiements.set(r.paiements);
        this.selection.set([]);
        this.etat.set("ok");
      },
      error: () => this.etat.set("echec"),
    });
  }

  // ----- Décision du Directeur général -----
  async signer(m: Mandat) {
    const r = await this.confirmation.demander({
      titre: "Signer le mandat n° " + m.id + " ?",
      message: "Mandat de " + formater(Number(m.montant)) + " FCFA au profit de " + m.tiers?.raisonSocialeOuNom
             + ". Votre nom sera conservé comme signataire.",
      libelleConfirmer: "Signer",
    });
    if (r.confirme) this.executer(m.id, this.service.signer(m.id), "Mandat n° " + m.id + " signé.");
  }

  // ----- Actions du Service financier -----
  async annuler(m: Mandat) {
    const r = await this.confirmation.demander({
      titre: "Annuler le mandat n° " + m.id + " ?",
      message: "Le crédit de " + formater(Number(m.montant)) + " FCFA sera restitué à la ligne "
             + m.ligneBudgetaire?.codeComplet + " (RG10). Le mandat n'est pas supprimé : il reste dans l'historique avec son motif.",
      libelleConfirmer: "Annuler le mandat", risque: true, motifObligatoire: true, libelleMotif: "Motif de l'annulation",
    });
    if (r.confirme) {
      this.executer(m.id, this.service.annuler(m.id, r.motif),
        "Mandat n° " + m.id + " annulé. Le crédit a été restitué à la ligne.");
    }
  }

  async creerBordereau() {
    if (this.bordereauEnCours() || this.selection().length === 0) return;
    const nombre = this.selection().length;
    const r = await this.confirmation.demander({
      titre: "Créer un bordereau ?",
      message: nombre + " mandat(s) signé(s), pour un total de " + formater(this.totalSelection()) + " FCFA, seront regroupés dans un bordereau.",
      libelleConfirmer: "Créer le bordereau",
    });
    if (!r.confirme) return;

    this.bordereauEnCours.set(true);
    this.service.creerBordereau(this.selection())
      .pipe(finalize(() => this.bordereauEnCours.set(false)))
      .subscribe({
        next: b => {
          this.notification.succes("Bordereau n° " + b.id + " créé avec " + nombre + " mandat(s).");
          this.charger();
        },
        error: () => undefined,   // message du serveur déjà affiché
      });
  }

  private executer<T>(id: number, appel: Observable<T>, messageSucces: string) {
    if (this.actionEnCours() !== null) return;
    this.actionEnCours.set(id);
    appel.pipe(finalize(() => this.actionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes(messageSucces); this.charger(); },
      error: () => undefined,
    });
  }
}
