import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { finalize } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService } from "../../core/confirmation.service";
import { DocumentService } from "../../core/document.service";
import { documentTiers } from "../../core/documents";
import { GestionService } from "../../core/gestion.service";
import { LIBELLE_ROLE_TIERS } from "../../core/libelles";
import { RoleTiers, Tiers } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { DonneesTiers, TiersService } from "../../core/tiers.service";
import { OccupeDirective } from "../../partage/directives";

type Etat = "chargement" | "ok" | "echec";
type FiltreRole = "TOUS" | "CREANCIER" | "DEBITEUR";

// Minuscules et sans accents, pour comparer et chercher
function normaliser(texte: string | null | undefined): string {
  return (texte ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

@Component({
  selector: "app-tiers",
  standalone: true,
  imports: [ReactiveFormsModule, OccupeDirective],
  template: `
    <div class="d-flex justify-content-between align-items-start gap-3">
      <div>
        <h1 class="page-titre">Répertoire des tiers</h1>
        <p class="page-sous">Fournisseurs à payer (créanciers) et clients à facturer (débiteurs).</p>
      </div>
      <div class="d-flex gap-2 no-print">
        @if (estFinancier) { <button type="button" class="btn btn-principal" (click)="ouvrirCreation()">Nouveau tiers</button> }
      </div>
    </div>

    @if (formulaireOuvert()) {
      <section class="bloc no-print" aria-labelledby="t-form">
        <h2 id="t-form">{{ edition() ? "Modifier le tiers" : "Nouveau tiers" }}</h2>
        <form [formGroup]="formulaire" (ngSubmit)="enregistrer()" novalidate>
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label" for="nom-tiers">Raison sociale ou nom</label>
              <input id="nom-tiers" class="form-control" formControlName="nom" autocomplete="off" [class.is-invalid]="invalide('nom')">
              @if (invalide('nom')) { <p class="message-champ">Le nom est obligatoire.</p> }
            </div>
            <div class="col-md-6">
              <label class="form-label" for="role-tiers">Rôle</label>
              <select id="role-tiers" class="form-select" formControlName="role" [class.is-invalid]="invalide('role')">
                <option [ngValue]="null">Choisir un rôle</option>
                @for (r of roles; track r) { <option [ngValue]="r">{{ libelleRole[r] }}</option> }
              </select>
              @if (invalide('role')) { <p class="message-champ">Choisissez un rôle.</p> }
            </div>
            <div class="col-md-4">
              <label class="form-label" for="contact-tiers">Contact (téléphone)</label>
              <input id="contact-tiers" class="form-control" formControlName="contact" autocomplete="off" [class.is-invalid]="invalide('contact')">
              @if (invalide('contact')) { <p class="message-champ">Chiffres, espaces et signes + ( ) . - ; 8 à 20 caractères.</p> }
            </div>
            <div class="col-md-4">
              <label class="form-label" for="adresse-tiers">Adresse</label>
              <input id="adresse-tiers" class="form-control" formControlName="adresse" autocomplete="off">
            </div>
            <div class="col-md-4">
              <label class="form-label" for="compte-tiers">Compte bancaire</label>
              <input id="compte-tiers" class="form-control" formControlName="compteBancaire" autocomplete="off" [class.is-invalid]="invalide('compteBancaire')">
              @if (invalide('compteBancaire')) { <p class="message-champ">Lettres, chiffres et espaces ; 8 à 34 caractères.</p> }
            </div>
          </div>
          <div class="d-flex gap-2 mt-3">
            <button type="submit" class="btn btn-principal" [appOccupe]="enregistrementEnCours()">Enregistrer</button>
            <button type="button" class="btn btn-secondaire" (click)="fermer()">Annuler</button>
          </div>
        </form>
      </section>
    }

    <section class="bloc">
      <div class="row g-3 mb-3 no-print">
        <div class="col-md-4">
          <label class="form-label" for="filtre-role">Afficher</label>
          <select id="filtre-role" class="form-select" [value]="filtreRole()" (change)="changerFiltre($event)">
            <option value="TOUS">Tous les tiers</option>
            <option value="CREANCIER">Les créanciers (y compris ceux qui sont aussi débiteurs)</option>
            <option value="DEBITEUR">Les débiteurs (y compris ceux qui sont aussi créanciers)</option>
          </select>
        </div>
        <div class="col-md-8">
          <label class="form-label" for="recherche">Rechercher</label>
          <input id="recherche" type="search" class="form-control" placeholder="Nom, contact, adresse ou compte"
                 [value]="recherche()" (input)="changerRecherche($event)">
        </div>
      </div>

      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger le répertoire.</p> }
      @else if (tiers().length === 0) { <p class="vide">Le répertoire est vide.</p> }
      @else if (visibles().length === 0) { <p class="vide">Aucun tiers ne correspond à la recherche.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>{{ visibles().length }} tiers affiché(s) sur {{ tiers().length }}</caption>
            <thead>
              <tr><th>Nom</th><th>Rôle</th><th>Contact</th><th>Adresse</th><th>Compte bancaire</th>
                  <th class="no-print">Actions</th></tr>
            </thead>
            <tbody>
              @for (t of visibles(); track t.id) {
                <tr>
                  <td>{{ t.raisonSocialeOuNom }}</td>
                  <td>{{ libelleRole[t.role] }}</td>
                  <td>{{ t.contact }}</td>
                  <td>{{ t.adresse }}</td>
                  <td>{{ t.compteBancaire }}</td>
                  <td class="no-print">
                    <div class="actions">
                      <button type="button" class="btn btn-secondaire btn-petit" (click)="imprimer(t)">Imprimer</button>
                      @if (estFinancier) {
                        <button type="button" class="btn btn-secondaire btn-petit" (click)="ouvrirModification(t)">Modifier</button>
                        <button type="button" class="btn btn-risque btn-petit" [appOccupe]="suppressionEnCours() === t.id"
                                (click)="supprimer(t)">Supprimer</button>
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

export class TiersComponent implements OnInit {
  private auth = inject(AuthService);
  private service = inject(TiersService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private gestion = inject(GestionService);
  private documents = inject(DocumentService);

  estFinancier = this.auth.role() === "SERVICE_FINANCIER";
  readonly roles: RoleTiers[] = ["CREANCIER", "DEBITEUR", "LES_DEUX"];
  readonly libelleRole = LIBELLE_ROLE_TIERS;

  tiers = signal<Tiers[]>([]);
  etat = signal<Etat>("chargement");
  filtreRole = signal<FiltreRole>("TOUS");
  recherche = signal("");
  formulaireOuvert = signal(false);
  edition = signal<Tiers | null>(null);
  enregistrementEnCours = signal(false);
  suppressionEnCours = signal<number | null>(null);

  formulaire = new FormGroup({
    nom: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
    role: new FormControl<RoleTiers | null>(null, [Validators.required]),
    contact: new FormControl("", { nonNullable: true,
      validators: [Validators.pattern(/^[0-9 +().-]{8,20}$/)] }),
    adresse: new FormControl("", { nonNullable: true }),
    compteBancaire: new FormControl("", { nonNullable: true,
      validators: [Validators.pattern(/^[A-Za-z0-9 ]{8,34}$/)] }),
  });

  // Liste affichée : filtre par rôle (RG16 : "les deux" apparaît des deux côtés), puis recherche
  visibles = computed(() => {
    const filtre = this.filtreRole();
    const mot = normaliser(this.recherche());
    return this.tiers().filter(t => {
      const roleOk = filtre === "TOUS" || t.role === "LES_DEUX" || t.role === filtre;
      const texteOk = !mot || [t.raisonSocialeOuNom, t.contact, t.adresse, t.compteBancaire]
        .some(valeur => normaliser(valeur).includes(mot));
      return roleOk && texteOk;
    });
  });

  ngOnInit() { this.charger(); }

  imprimer(t: Tiers) { this.documents.ouvrir(documentTiers(t)); }

  async supprimer(t: Tiers) {
    if (this.suppressionEnCours() !== null) return;
    const r = await this.confirmation.demander({
      titre: "Supprimer le tiers " + t.raisonSocialeOuNom + " ?",
      message: "Le tiers sera définitivement supprimé. Le serveur refuse si des engagements, mandats "
             + "ou titres de recette lui sont rattachés : modifiez-le alors au lieu de le supprimer.",
      libelleConfirmer: "Supprimer", risque: true,
    });
    if (!r.confirme) return;
    this.suppressionEnCours.set(t.id);
    this.gestion.supprimerTiers(t.id).pipe(finalize(() => this.suppressionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes("Tiers " + t.raisonSocialeOuNom + " supprimé."); this.charger(); },
      error: () => undefined,
    });
  }

  changerFiltre(evenement: Event) {
    this.filtreRole.set((evenement.target as HTMLSelectElement).value as FiltreRole);
  }
  changerRecherche(evenement: Event) {
    this.recherche.set((evenement.target as HTMLInputElement).value);
  }

  invalide(nom: "nom" | "role" | "contact" | "compteBancaire") {
    const c = this.formulaire.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }

  charger() {
    this.service.lister().subscribe({
      next: liste => { this.tiers.set(liste); this.etat.set("ok"); },
      error: () => this.etat.set("echec"),
    });
  }

  // ----- Formulaire de création et de modification -----
  ouvrirCreation() {
    this.edition.set(null);
    this.formulaire.reset({ nom: "", role: null, contact: "", adresse: "", compteBancaire: "" });
    this.formulaireOuvert.set(true);
    this.donnerLeFocus();
  }

  ouvrirModification(t: Tiers) {
    this.edition.set(t);
    this.formulaire.reset({
      nom: t.raisonSocialeOuNom, role: t.role, contact: t.contact ?? "",
      adresse: t.adresse ?? "", compteBancaire: t.compteBancaire ?? "",
    });
    this.formulaireOuvert.set(true);
    this.donnerLeFocus();
  }

  fermer() {
    this.formulaireOuvert.set(false);
    this.edition.set(null);
  }

  private donnerLeFocus() {
    setTimeout(() => document.getElementById("nom-tiers")?.focus(), 0);
  }

  private doublon(nom: string, exclureId?: number): boolean {
    const cible = normaliser(nom);
    return this.tiers().some(t => t.id !== exclureId && normaliser(t.raisonSocialeOuNom) === cible);
  }

  async enregistrer() {
    if (this.enregistrementEnCours()) return;
    if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
    const v = this.formulaire.getRawValue();
    const donnees: DonneesTiers = {
      raisonSocialeOuNom: v.nom.trim(),
      role: v.role!,
      contact: v.contact.trim() || null,
      adresse: v.adresse.trim() || null,
      compteBancaire: v.compteBancaire.trim() || null,
    };
    const enEdition = this.edition();

    // Alerte de doublon : même nom déjà présent dans le répertoire
    if (this.doublon(donnees.raisonSocialeOuNom, enEdition?.id)) {
      const r = await this.confirmation.demander({
        titre: "Un tiers du même nom existe déjà",
        message: "Le répertoire contient déjà un tiers nommé « " + donnees.raisonSocialeOuNom
               + " ». Voulez-vous enregistrer celui-ci quand même ?",
        libelleConfirmer: "Enregistrer quand même",
      });
      if (!r.confirme) return;
    }

    this.enregistrementEnCours.set(true);
    const appel = enEdition ? this.service.modifier(enEdition.id, donnees) : this.service.creer(donnees);
    appel.pipe(finalize(() => this.enregistrementEnCours.set(false))).subscribe({
      next: t => {
        this.notification.succes("Tiers " + t.raisonSocialeOuNom + (enEdition ? " modifié." : " créé."));
        this.fermer();
        this.charger();
      },
      error: () => undefined,   // message déjà affiché par l'intercepteur
    });
  }
}
