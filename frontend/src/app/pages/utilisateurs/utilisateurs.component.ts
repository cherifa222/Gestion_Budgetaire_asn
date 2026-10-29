import { Component, OnInit, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { Observable, finalize } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ConfirmationService, OptionsConfirmation } from "../../core/confirmation.service";
import { LIBELLE_ROLE } from "../../core/libelles";
import { Role, Utilisateur } from "../../core/modeles";
import { NotificationService } from "../../core/notification.service";
import { GestionService } from "../../core/gestion.service";
import { UtilisateurService } from "../../core/utilisateur.service";
import { ChampMotDePasseComponent } from "../../partage/champ-mot-de-passe.component";
import { OccupeDirective } from "../../partage/directives";

@Component({
  selector: "app-utilisateurs",
  standalone: true,
  imports: [ReactiveFormsModule, ChampMotDePasseComponent, OccupeDirective],
  template: `
    <h1 class="page-titre">Gestion des utilisateurs</h1>
    <p class="page-sous">Création des comptes, verrouillage, déverrouillage et mots de passe.</p>

    <section class="bloc" aria-labelledby="t-creer">
      <h2 id="t-creer">Nouveau compte</h2>
      <form [formGroup]="formulaire" (ngSubmit)="creer()" novalidate>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="nom">Nom complet</label>
            <input id="nom" class="form-control" formControlName="nom" [class.is-invalid]="invalide('nom')">
            @if (invalide('nom')) { <p class="message-champ">Le nom est obligatoire.</p> }
          </div>
          <div class="col-md-6">
            <label class="form-label" for="identifiant">Identifiant de connexion</label>
            <input id="identifiant" class="form-control" formControlName="login" autocomplete="off"
                   [class.is-invalid]="invalide('login')">
            @if (invalide('login')) {
              <p class="message-champ">Lettres minuscules, chiffres, point, tiret ou souligné, 3 caractères au moins.</p>
            }
          </div>
          <div class="col-md-6">
            <app-champ-mot-de-passe [controle]="formulaire.controls.motDePasse" identifiant="nouveau-mdp"
                                    etiquette="Mot de passe provisoire" autocompletion="new-password" />
            <p class="aide-champ">8 caractères au moins.</p>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="role">Rôle</label>
            <select id="role" class="form-select" formControlName="role" [class.is-invalid]="invalide('role')">
              <option [ngValue]="null">Choisir un rôle</option>
              @for (r of roles; track r) { <option [ngValue]="r">{{ libelleRole[r] }}</option> }
            </select>
            @if (invalide('role')) { <p class="message-champ">Choisissez un rôle.</p> }
          </div>
        </div>
        <button type="submit" class="btn btn-principal mt-3" [appOccupe]="creationEnCours()">Créer le compte</button>
      </form>
    </section>

    @if (cible(); as c) {
      <section class="bloc" aria-labelledby="t-mdp">
        <h2 id="t-mdp">Nouveau mot de passe pour {{ c.nom }}</h2>
        <div class="row"><div class="col-md-6">
          <app-champ-mot-de-passe [controle]="mdpReset" identifiant="mdp-reset"
                                  etiquette="Nouveau mot de passe" autocompletion="new-password" />
        </div></div>
        <div class="d-flex gap-2 mt-3">
          <button type="button" class="btn btn-principal" [appOccupe]="actionEnCours() === c.id"
                  (click)="enregistrerMotDePasse()">Enregistrer</button>
          <button type="button" class="btn btn-secondaire" (click)="fermerReinitialisation()">Annuler</button>
        </div>
      </section>
    }

    <section class="bloc">
      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger les comptes.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>Comptes existants ({{ utilisateurs().length }})</caption>
            <thead><tr><th>Nom</th><th>Identifiant</th><th>Rôle</th><th>État</th><th>Actions</th></tr></thead>
            <tbody>
              @for (u of utilisateurs(); track u.id) {
                <tr>
                  <td>{{ u.nom }}</td>
                  <td>{{ u.login }}</td>
                  <td>{{ libelleRole[u.role] }}</td>
                  <td>
                    @if (u.compteVerrouille) { <span class="etiquette etiquette-danger">Verrouillé</span> }
                    @else { <span class="etiquette etiquette-succes">Actif</span> }
                  </td>
                  <td>
                    <div class="actions">
                      @if (u.compteVerrouille) {
                        <button type="button" class="btn btn-principal btn-petit"
                                [appOccupe]="actionEnCours() === u.id" (click)="deverrouiller(u)">Déverrouiller</button>
                      } @else if (u.login !== loginCourant) {
                        <button type="button" class="btn btn-secondaire btn-petit"
                                [appOccupe]="actionEnCours() === u.id" (click)="verrouiller(u)">Verrouiller</button>
                      }
                      <button type="button" class="btn btn-secondaire btn-petit"
                              (click)="ouvrirReinitialisation(u)">Nouveau mot de passe</button>
                      @if (u.login !== loginCourant) {
                        <button type="button" class="btn btn-risque btn-petit"
                                [appOccupe]="actionEnCours() === u.id" (click)="supprimer(u)">Supprimer</button>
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

export class UtilisateursComponent implements OnInit {
  private service = inject(UtilisateurService);
  private auth = inject(AuthService);
  private confirmation = inject(ConfirmationService);
  private notification = inject(NotificationService);
  private gestion = inject(GestionService);

  readonly roles: Role[] = ["DG", "SERVICE_FINANCIER", "SERVICE_COMMERCIAL", "ADMIN"];
  readonly libelleRole = LIBELLE_ROLE;
  readonly loginCourant = this.auth.session()?.login;

  utilisateurs = signal<Utilisateur[]>([]);
  etat = signal<"chargement" | "ok" | "echec">("chargement");
  actionEnCours = signal<number | null>(null);
  creationEnCours = signal(false);
  cible = signal<Utilisateur | null>(null);

  formulaire = new FormGroup({
    nom: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
    login: new FormControl("", { nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^[a-z0-9._-]{3,}$/)] }),
    motDePasse: new FormControl("", { nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)] }),
    role: new FormControl<Role | null>(null, [Validators.required]),
  });
  mdpReset = new FormControl("", { nonNullable: true,
    validators: [Validators.required, Validators.minLength(8)] });

  ngOnInit() { this.charger(); }

  invalide(nom: "nom" | "login" | "role") {
    const c = this.formulaire.controls[nom];
    return c.invalid && (c.touched || c.dirty);
  }

  charger() {
    this.service.lister().subscribe({
      next: liste => { this.utilisateurs.set(liste); this.etat.set("ok"); },
      error: () => this.etat.set("echec"),
    });
  }

  creer() {
    if (this.creationEnCours()) return;
    if (this.formulaire.invalid) { this.formulaire.markAllAsTouched(); return; }
    const v = this.formulaire.getRawValue();
    this.creationEnCours.set(true);
    this.service.creer({ nom: v.nom.trim(), login: v.login, motDePasse: v.motDePasse, role: v.role! })
      .pipe(finalize(() => this.creationEnCours.set(false)))
      .subscribe({
        next: u => {
          this.notification.succes("Compte créé pour " + u.nom + ".");
          this.formulaire.reset({ nom: "", login: "", motDePasse: "", role: null });
          this.charger();
        },
        error: () => undefined,
      });
  }

  verrouiller(u: Utilisateur) {
    this.agir(u, {
      titre: "Verrouiller le compte de " + u.nom + " ?",
      message: "Cette personne ne pourra plus se connecter tant que le compte ne sera pas déverrouillé.",
      libelleConfirmer: "Verrouiller", risque: true,
    }, () => this.service.verrouiller(u.id), "Compte de " + u.nom + " verrouillé.");
  }

  deverrouiller(u: Utilisateur) {
    this.agir(u, {
      titre: "Déverrouiller le compte de " + u.nom + " ?",
      message: "Le compteur de tentatives échouées sera remis à zéro.",
      libelleConfirmer: "Déverrouiller",
    }, () => this.service.deverrouiller(u.id), "Compte de " + u.nom + " déverrouillé.");
  }

  ouvrirReinitialisation(u: Utilisateur) {
    this.mdpReset.reset("");
    this.cible.set(u);
  }

  fermerReinitialisation() {
    this.cible.set(null);
    this.mdpReset.reset("");
  }

  enregistrerMotDePasse() {
    const u = this.cible();
    if (!u || this.actionEnCours() !== null) return;
    if (this.mdpReset.invalid) { this.mdpReset.markAsTouched(); return; }
    const motDePasse = this.mdpReset.value;
    this.agir(u, {
      titre: "Changer le mot de passe de " + u.nom + " ?",
      message: "Le compte sera aussi déverrouillé. Communiquez le nouveau mot de passe de façon sûre.",
      libelleConfirmer: "Enregistrer",
    }, () => this.service.reinitialiserMotDePasse(u.id, motDePasse),
       "Mot de passe de " + u.nom + " réinitialisé.", () => this.fermerReinitialisation());
  }

  supprimer(u: Utilisateur) {
    this.agir(u, {
      titre: "Supprimer le compte de " + u.nom + " ?",
      message: "Le compte sera définitivement supprimé. Si cette personne a déjà des opérations enregistrées "
             + "à son nom, le serveur refusera : verrouillez alors son compte.",
      libelleConfirmer: "Supprimer", risque: true,
    }, () => this.gestion.supprimerUtilisateur(u.id), "Compte de " + u.nom + " supprimé.");
  }

  // Confirmation, puis appel, puis message et rechargement de la liste
  private async agir(u: Utilisateur, options: OptionsConfirmation, appel: () => Observable<unknown>,
                     succes: string, apres?: () => void) {
    if (this.actionEnCours() !== null) return;
    const r = await this.confirmation.demander(options);
    if (!r.confirme) return;
    this.actionEnCours.set(u.id);
    appel().pipe(finalize(() => this.actionEnCours.set(null))).subscribe({
      next: () => { this.notification.succes(succes); apres?.(); this.charger(); },
      error: () => undefined,
    });
  }
}
