import { Component, inject, signal } from "@angular/core";
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from "@angular/forms";
import { ActivatedRoute, Router } from "@angular/router";
import { finalize } from "rxjs";
import { AuthService } from "../../core/auth.service";
import { ErreurApi } from "../../core/erreur-api";
import { NotificationService } from "../../core/notification.service";
import { OccupeDirective } from "../../partage/directives";
import { ChampMotDePasseComponent } from "../../partage/champ-mot-de-passe.component";

// Seuls ces textes peuvent être affichés depuis l'adresse (évite qu'un lien piégé affiche n'importe quoi)
const MESSAGES_AUTORISES = ["Votre session a expiré. Reconnectez-vous.", "Vous avez été déconnecté."];

@Component({
  selector: "app-connexion",
  standalone: true,
  imports: [ReactiveFormsModule, ChampMotDePasseComponent, OccupeDirective],
  template: `
    <div class="page-connexion">
      <section class="panneau" aria-label="Présentation du logiciel">
        <img class="logo" src="logo_asn.jpg" alt="Logo ASN Technology" width="150" height="94">
        <p class="panneau-marque">SIGB</p>
        <p class="panneau-titre">Système intégré de gestion budgétaire</p>
        <p class="panneau-texte">Prévision et exécution du budget : nomenclature, dépenses, recettes et états de situation.</p>
        <p class="panneau-pied">ASN Technology, Ouagadougou</p>
      </section>

      <main class="zone-formulaire" id="contenu">
        <form class="formulaire" [formGroup]="formulaire" (ngSubmit)="envoyer()" novalidate>
          <h1>Connexion</h1>
          @if (information()) { <p class="message" role="status">{{ information() }}</p> }
          @if (erreur()) { <p class="message message-erreur" role="alert">{{ erreur() }}</p> }

          <div class="mb-3">
            <label class="form-label" for="login">Identifiant</label>
            <input id="login" class="form-control" type="text" formControlName="login"
                   autocomplete="username" [class.is-invalid]="loginInvalide()">
            @if (loginInvalide()) { <p class="message-champ">Saisissez votre identifiant.</p> }
          </div>
          <div class="mb-4">
            <app-champ-mot-de-passe [controle]="formulaire.controls.motDePasse" identifiant="mot-de-passe" />
          </div>
          <button type="submit" class="btn btn-principal w-100" [appOccupe]="enCours()">Se connecter</button>
          <p class="aide-champ mt-3">Les comptes sont créés par l'administrateur. Si votre compte est verrouillé, contactez-le.</p>
        </form>
      </main>
    </div>
  `,
  styles: [`
    .page-connexion { display: grid; grid-template-columns: minmax(18rem, 5fr) 7fr; min-height: 100vh; }
    .panneau { background: var(--primaire); color: #fff; padding: 3rem 2.5rem; display: flex; flex-direction: column; }
    .panneau-marque { font-size: 3rem; font-weight: 700; letter-spacing: .04em; margin: 0 0 1rem; }
    .panneau-titre { font-size: 1.5rem; font-weight: 600; margin: 0 0 1rem; }
    .panneau-texte { max-width: 26rem; margin: 0; }
    .logo { display: block; width: 150px; height: auto; margin: 0 0 2rem; }
    .panneau-pied { margin: auto 0 0; padding-top: 2rem; }
    .zone-formulaire { display: flex; align-items: center; justify-content: center; padding: 2rem; }
    .formulaire { width: min(24rem, 100%); }
    h1 { font-size: 1.6rem; margin: 0 0 1.5rem; }
    @media (max-width: 767px) {
      .page-connexion { grid-template-columns: minmax(0, 1fr); }
      .panneau { padding: 1.5rem; }
      .panneau-marque { font-size: 2rem; margin-bottom: .25rem; }
      .logo { width: 90px; margin-bottom: 1rem; }
      .panneau-texte, .panneau-pied { display: none; }
    }
  `],
})
export class ConnexionComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private notification = inject(NotificationService);

  formulaire = new FormGroup({
    login: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
    motDePasse: new FormControl("", { nonNullable: true, validators: [Validators.required] }),
  });
  enCours = signal(false);
  erreur = signal("");
  information = signal("");

  constructor() {
    const message = this.route.snapshot.queryParamMap.get("message");
    if (message && MESSAGES_AUTORISES.includes(message)) this.information.set(message);
  }

  loginInvalide() {
    const c = this.formulaire.controls.login;
    return c.invalid && (c.touched || c.dirty);
  }

  envoyer() {
    if (this.enCours()) return;                 // protection contre le double envoi
    this.erreur.set("");
    if (this.formulaire.invalid) {
      this.formulaire.markAllAsTouched();
      this.erreur.set("Renseignez l'identifiant et le mot de passe.");
      return;
    }
    const { login, motDePasse } = this.formulaire.getRawValue();
    this.enCours.set(true);
    this.auth.connexion(login.trim(), motDePasse)
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: session => {
          this.notification.succes("Bienvenue, " + session.nom + ".");
          this.router.navigateByUrl(this.destination());
        },
        error: (e: ErreurApi) => this.erreur.set(this.messageConnexion(e)),
      });
  }

  // Retourne à la page demandée avant la connexion, sans accepter d'adresse externe
  private destination(): string {
    const retour = this.route.snapshot.queryParamMap.get("retour");
    return retour && retour.startsWith("/") && !retour.startsWith("//") ? retour : "/accueil";
  }

  private messageConnexion(e: ErreurApi): string {
    if (e.statut === 423) {
      return "Compte verrouillé après trois tentatives échouées. Contactez l'administrateur pour le déverrouiller.";
    }
    if (e.statut === 0 || e.statut >= 500) return e.message;
    return "Identifiant ou mot de passe incorrect.";
  }
}
