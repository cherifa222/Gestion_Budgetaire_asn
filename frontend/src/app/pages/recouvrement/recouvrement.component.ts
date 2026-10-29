import { DatePipe, DecimalPipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize, forkJoin } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import { documentRecu } from "../../core/documents";
import { LIBELLE_MODE_PAIEMENT } from "../../core/libelles";
import { Encaissement, ModePaiement, TitreRecette } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { RecetteService } from "../../core/recette.service";
import { OccupeDirective } from "../../partage/directives";
import { EtiquetteComponent } from "../../partage/etiquette.component";

type Etat = "chargement" | "ok" | "echec";
type TypeAction = "encaisser" | "reduire";
interface ActionOuverte { type: TypeAction; titre: TitreRecette; }

const formater = (n: number) => new Intl.NumberFormat("fr-FR").format(n);

@Component({
  selector: "app-recouvrement",
  standalone: true,
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule, EtiquetteComponent, OccupeDirective],
  template: `
    <h1 class="page-titre">Recouvrement</h1>
    <p class="page-sous">Encaissements, réductions et annulations de titres de recette enregistrés.</p>

    @if (action(); as a) {
      <section class="bloc panneau-action no-print" aria-labelledby="t-action">
        @if (a.type === "encaisser") {
          <h2 id="t-action">Encaisser sur le titre {{ a.titre.numTitre }}</h2>
          <p>Débiteur : <strong>{{ a.titre.tiers?.raisonSocialeOuNom }}</strong>. Solde restant dû :
             <strong>{{ a.titre.soldeRestant | number: "1.0-0" }} FCFA</strong>.</p>
          <form [formGroup]="formEncaissement" (ngSubmit)="encaisser()" novalidate>
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label" for="enc-montant">Montant encaissé (FCFA)</label>
                <input id="enc-montant" type="number" min="1" step="1" class="form-control" formControlName="montant"
                       [class.is-invalid]="invalideEnc('montant')">
                @if (invalideEnc('montant')) { <p class="message-champ">{{ messageMontant(formEncaissement.controls.montant.errors) }}</p> }
              </div>
              <div class="col-md-3">
                <label class="form-label" for="enc-mode">Mode de paiement</label>
                <select id="enc-mode" class="form-select" formControlName="mode" [class.is-invalid]="invalideEnc('mode')">
                  <option [ngValue]="null">Choisir</option>
                  @for (m of modes; track m) { <option [ngValue]="m">{{ libelleMode[m] }}</option> }
                </select>
                @if (invalideEnc('mode')) { <p class="message-champ">Choisissez le mode de paiement.</p> }
              </div>
              <div class="col-md-5">
                <label class="form-label" for="enc-libelle">Libellé (facultatif)</label>
                <input id="enc-libelle" class="form-control" formControlName="libelle" autocomplete="off">
              </div>
            </div>
            <p class="mt-3 mb-0">Reste à recouvrer après cet encaissement : <strong>{{ resteApres() | number: "1.0-0" }} FCFA</strong>.</p>
            <div class="d-flex gap-2 mt-3">
              <button type="submit" class="btn btn-principal" [appOccupe]="enCours()">Enregistrer l'encaissement</button>
              <button type="button" class="btn btn-secondaire" (click)="fermer()">Annuler</button>
            </div>
          </form>
        } @else {
          <h2 id="t-action">Réduire le titre {{ a.titre.numTitre }}</h2>
          <p>Débiteur : <strong>{{ a.titre.tiers?.raisonSocialeOuNom }}</strong>. Solde restant dû :
             <strong>{{ a.titre.soldeRestant | number: "1.0-0" }} FCFA</strong>. La réduction diminue le montant exigible.</p>
          <form [formGroup]="formReduction" (ngSubmit)="reduire()" novalidate>
            <div class="row g-3">
              <div class="col-md-4">
                <label class="form-label" for="red-montant">Montant de la réduction (FCFA)</label>
                <input id="red-montant" type="number" min="1" step="1" class="form-control" formControlName="montant"
                       [class.is-invalid]="invalideRed('montant')">
                @if (invalideRed('montant')) { <p class="message-champ">{{ messageMontant(formReduction.controls.montant.errors) }}</p> }
              </div>
              <div class="col-md-8">
                <label class="form-label" for="red-motif">Motif</label>
                <input id="red-motif" class="form-control" formControlName="motif" autocomplete="off"
                       [class.is-invalid]="invalideRed('motif')">
                @if (invalideRed('motif')) { <p class="message-champ">Le motif est obligatoire (3 caractères au moins).</p> }
              </div>
            </div>
            <div class="d-flex gap-2 mt-3">
              <button type="submit" class="btn btn-risque" [appOccupe]="enCours()">Accorder la réduction</button>
              <button type="button" class="btn btn-secondaire" (click)="fermer()">Annuler</button>
            </div>
          </form>
        }
      </section>
    }

    <section class="bloc" aria-labelledby="t-recouvrer">
      <h2 id="t-recouvrer">Titres à recouvrer</h2>
      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les données.</p> }
      @else if (aRecouvrer().length === 0) { <p class="vide">Aucun titre à recouvrer. Les titres édités doivent d'abord être enregistrés.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>Titres enregistrés dont le solde est positif. Montants en FCFA.</caption>
            <thead>
              <tr><th>Référence</th><th>Débiteur</th><th>Ligne</th><th class="num">Exigible</th><th class="num">Recouvré</th>
                  <th class="num">Solde restant</th><th>Statut</th>
                  @if (estFinancier) { <th class="no-print">Actions</th> }</tr>
            </thead>
            <tbody>
              @for (t of aRecouvrer(); track t.id) {
                <tr>
                  <td>{{ t.numTitre }}</td>
                  <td>{{ t.tiers?.raisonSocialeOuNom }}</td>
                  <td>{{ t.ligneBudgetaire?.codeComplet }}</td>
                  <td class="num">{{ t.montantInitial | number: "1.0-0" }}</td>
                  <td class="num">{{ t.montantRegle | number: "1.0-0" }}</td>
                  <td class="num">{{ t.soldeRestant | number: "1.0-0" }}</td>
                  <td><app-etiquette [statut]="t.statut" /></td>
                  @if (estFinancier) {
                    <td class="no-print">
                      <div class="actions">
                        <button type="button" class="btn btn-principal btn-petit" (click)="ouvrir('encaisser', t)">Encaisser</button>
                        <button type="button" class="btn btn-secondaire btn-petit" (click)="ouvrir('reduire', t)">Réduire</button>
                        @if (Number(t.montantRegle) === 0) {
                          <button type="button" class="btn btn-risque btn-petit" [appOccupe]="annulationEnCours() === t.id"
                                  (click)="annuler(t)">Annuler</button>
                        }
                      </div>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>

    <section class="bloc" aria-labelledby="t-encaissements">
      <h2 id="t-encaissements">Encaissements enregistrés</h2>
      @if (etat() === "ok" && encaissements().length === 0) { <p class="vide">Aucun encaissement pour le moment.</p> }
      @else if (etat() === "ok") {
        <div class="defilement-x">
          <table class="tableau">
            <caption>Du plus récent au plus ancien</caption>
            <thead>
              <tr><th>N°</th><th>Date</th><th>Titre</th><th>Débiteur</th><th>Mode</th><th>Libellé</th>
                  <th class="num">Montant (FCFA)</th><th class="no-print">Document</th></tr>
            </thead>
            <tbody>
              @for (e of encaissements(); track e.id) {
                <tr>
                  <td>{{ e.id }}</td>
                  <td>{{ e.date | date: "dd/MM/yyyy" }}</td>
                  <td>{{ e.titreRecette.numTitre }}</td>
                  <td>{{ e.titreRecette.tiers?.raisonSocialeOuNom }}</td>
                  <td>{{ libelleMode[e.modePaiement] }}</td>
                  <td>{{ e.libelle }}</td>
                  <td class="num">{{ e.montant | number: "1.0-0" }}</td>
                  <td class="no-print">
                    <button type="button" class="btn btn-secondaire btn-petit" (click)="imprimerRecu(e)">Imprimer le reçu</button>
                  </td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr><th colspan="6">Total encaissé</th><td class="num"><strong>{{ totalEncaisse() | number: "1.0-0" }}</strong></td>
                  <td class="no-print"></td></tr>
            </tfoot>
          </table>
        </div>
      }
    </section>
  `,
  styles: [`.panneau-action { border-color: var(--accent); }`],
})
export class RecouvrementComponent implements OnInit {
  private auth = inject(AuthService);
  private service = inject(RecetteService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private documents = inject(DocumentService);

  readonly Number = Number;
  estFinancier = this.auth.role() === "SERVICE_FINANCIER";
  readonly modes: ModePaiement[] = ["VIREMENT", "CHEQUE", "ESPECES"];
  readonly libelleMode = LIBELLE_MODE_PAIEMENT;

  titres = signal<TitreRecette[]>([]);
  encaissements = signal<Encaissement[]>([]);
  etat = signal<Etat>("chargement");
  action = signal<ActionOuverte | null>(null);
  enCours = signal(false);
  annulationEnCours = signal<number | null>(null);

  formEncaissement = new FormGroup({
    montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    mode: new FormControl<ModePaiement | null>(null, [Validators.required]),
    libelle: new FormControl("", { nonNullable: true }),
  });

  formReduction = new FormGroup({
    montant: new FormControl<number | null>(null, [Validators.required, Validators.min(1)]),
    motif: new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
  });

  // Un titre se recouvre s'il est enregistré et qu'il reste un solde (RG12)
  aRecouvrer = computed(() => this.titres().filter(t =>
    ["ENREGISTRE", "PARTIELLEMENT_RECOUVRE", "REDUIT"].includes(t.statut) && Number(t.soldeRestant) > 0));
  totalEncaisse = computed(() => this.encaissements().reduce((s, e) => s + Number(e.montant), 0));

  ngOnInit() { this.charger(); }

  invalideEnc(nom: "montant" | "mode") {
    const c = this.formEncaissement.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }
  invalideRed(nom: "montant" | "motif") {
    const c = this.formReduction.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }
  messageMontant(erreurs: { [cle: string]: unknown } | null): string {
    return erreurs?.["max"]
      ? "Le montant ne peut pas dépasser le solde restant dû."
      : "Saisissez un montant entier supérieur à zéro.";
  }
  resteApres(): number {
    const a = this.action();
    return a ? Number(a.titre.soldeRestant) - Number(this.formEncaissement.controls.montant.value ?? 0) : 0;
  }

  imprimerRecu(e: Encaissement) { this.documents.ouvrir(documentRecu(e)); }

  charger() {
    forkJoin({ titres: this.service.listerTitres(), encaissements: this.service.listerEncaissements() })
      .subscribe({
        next: r => { this.titres.set(r.titres); this.encaissements.set(r.encaissements); this.etat.set("ok"); },
        error: () => this.etat.set("echec"),
      });
  }

  // ----- Panneaux d'encaissement et de réduction -----
  ouvrir(type: TypeAction, titre: TitreRecette) {
    const solde = Number(titre.soldeRestant);
    const montant = type === "encaisser" ? this.formEncaissement.controls.montant : this.formReduction.controls.montant;
    montant.setValidators([Validators.required, Validators.min(1), Validators.max(solde)]);
    if (type === "encaisser") {
      this.formEncaissement.reset({ montant: solde, mode: null, libelle: "" });   // on propose le solde complet
    } else {
      this.formReduction.reset({ montant: null, motif: "" });
    }
    this.action.set({ type, titre });
    setTimeout(() => document.getElementById(type === "encaisser" ? "enc-montant" : "red-montant")?.focus(), 0);
  }

  fermer() { this.action.set(null); }

  async encaisser() {
    const a = this.action();
    if (!a || this.enCours()) return;
    if (this.formEncaissement.invalid) { this.formEncaissement.markAllAsTouched(); return; }
    const v = this.formEncaissement.getRawValue();
    const r = await this.confirmation.demander({
      titre: "Enregistrer cet encaissement ?",
      message: formater(v.montant!) + " FCFA sur le titre " + a.titre.numTitre + " ("
             + a.titre.tiers?.raisonSocialeOuNom + "), par " + this.libelleMode[v.mode!].toLowerCase()
             + ". Reste à recouvrer : " + formater(this.resteApres()) + " FCFA.",
      libelleConfirmer: "Enregistrer",
    });
    if (!r.confirme) return;

    this.enCours.set(true);
    this.service.encaisser({
      titreId: a.titre.id, montant: v.montant!, modePaiement: v.mode!, libelle: v.libelle.trim() || null,
    }).pipe(finalize(() => this.enCours.set(false))).subscribe({
      next: e => {
        this.notification.succes("Encaissement n° " + e.id + " de " + formater(Number(e.montant)) + " FCFA enregistré.");
        this.fermer();
        this.charger();
      },
      error: () => undefined,   // refus du serveur (RG12) déjà affiché
    });
  }

  async reduire() {
    const a = this.action();
    if (!a || this.enCours()) return;
    if (this.formReduction.invalid) { this.formReduction.markAllAsTouched(); return; }
    const v = this.formReduction.getRawValue();
    const r = await this.confirmation.demander({
      titre: "Accorder cette réduction ?",
      message: "Le montant exigible du titre " + a.titre.numTitre + " baissera de " + formater(v.montant!) + " FCFA.",
      libelleConfirmer: "Accorder la réduction", risque: true,
    });
    if (!r.confirme) return;

    this.enCours.set(true);
    this.service.reduire(a.titre.id, v.montant!, v.motif.trim())
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => {
          this.notification.succes("Réduction de " + formater(v.montant!) + " FCFA accordée sur " + a.titre.numTitre + ".");
          this.fermer();
          this.charger();
        },
        error: () => undefined,   // refus du serveur (RG13) déjà affiché
      });
  }

  async annuler(t: TitreRecette) {
    if (this.annulationEnCours() !== null) return;
    const r = await this.confirmation.demander({
      titre: "Annuler le titre " + t.numTitre + " ?",
      message: "Le titre ne sera pas supprimé : il reste dans l'historique avec le statut Annulé. "
             + "L'annulation est refusée si le titre a déjà été en partie recouvré (utilisez alors une réduction).",
      libelleConfirmer: "Annuler le titre", risque: true, motifObligatoire: true, libelleMotif: "Motif de l'annulation",
    });
    if (!r.confirme) return;
    this.annulationEnCours.set(t.id);
    this.service.annuler(t.id, r.motif).pipe(finalize(() => this.annulationEnCours.set(null))).subscribe({
      next: () => { this.notification.succes("Titre " + t.numTitre + " annulé."); this.charger(); },
      error: () => undefined,
    });
  }
}
