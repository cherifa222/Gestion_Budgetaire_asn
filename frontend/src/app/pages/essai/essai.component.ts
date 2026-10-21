import { Component, inject, signal } from "@angular/core";
import { FormControl, Validators } from "@angular/forms";
import { ConfirmationService } from "../../core/confirmation.service";
import { NotificationService } from "../../core/notification.service";
import { ThemeService } from "../../core/theme.service";
import { ChampMotDePasseComponent } from "../../partage/champ-mot-de-passe.component";
import { EtiquetteComponent } from "../../partage/etiquette.component";
import { OccupeDirective } from "../../partage/directives";
@Component({
 selector: "app-essai",
 standalone: true,
 imports: [ChampMotDePasseComponent, EtiquetteComponent, OccupeDirective],
 template: `
 <main class="container py-4" id="contenu">
 <h1 class="page-titre">Page d'essai</h1>
 <p class="page-sous">Cette page sert à tester les mécanismes du jour 1. Elle sera supprimée.</p>
 <section class="bloc">
 <h2>Messages et confirmation</h2>
 <div class="d-flex gap-2 flex-wrap">
 <button type="button" class="btn btn-principal"
 (click)="notif.succes('Enregistrement réussi.')">Succès</button>
 <button type="button" class="btn btn-secondaire"
 (click)="notif.erreur('Le montant dépasse le crédit disponible.')">Erreur</button>
 <button type="button" class="btn btn-secondaire" (click)="confirmer()">Confirmation simple</button>
 <button type="button" class="btn btn-risque" (click)="rejeter()">Confirmation avec motif</button>
 <button type="button" class="btn btn-secondaire" (click)="theme.basculer()">
 {{ theme.sombre() ? "Mode clair" : "Mode sombre" }}
 </button>
 </div>
 </section>
 <section class="bloc">
 <h2>Bouton anti double clic</h2>
 <button type="button" class="btn btn-principal" [appOccupe]="occupe()" (click)="lancer()">Envoyer</button>
 <p class="aide-champ">Un clic lance une opération de 3 secondes. Un second clic ne doit rien faire.</p>
 <p>Opérations lancées : {{ compteur() }}</p>
 </section>
 <section class="bloc">
 <h2>Champ mot de passe et étiquettes</h2>
 <div class="row"><div class="col-md-5">
 <app-champ-mot-de-passe [controle]="mdp" identifiant="essai-mdp" />
 </div></div>
 <p class="mt-3 d-flex gap-2 flex-wrap">
 <app-etiquette statut="EN_PREPARATION" /><app-etiquette statut="SOUMIS" />
 <app-etiquette statut="VALIDE" /><app-etiquette statut="REJETE" />
 <app-etiquette statut="PARTIELLEMENT_RECOUVRE" />
 </p>
 </section>
 <section class="bloc" style="height: 90rem">
 <h2>Zone longue</h2>
 <p>Fais défiler la page : le bouton Retour en haut doit apparaître en bas à droite.</p>
 </section>
 </main>
 `,
})
export class EssaiComponent {
 notif = inject(NotificationService);
 confirmation = inject(ConfirmationService);
 theme = inject(ThemeService);
 mdp = new FormControl("", { nonNullable: true, validators: [Validators.required, Validators.minLength(8)] });
 occupe = signal(false);
 compteur = signal(0);
 async confirmer() {
 const r = await this.confirmation.demander({
 titre: "Soumettre le budget ?", message: "Le budget sera transmis au Directeur général.",
 libelleConfirmer: "Soumettre",
 });
 this.notif.info(r.confirme ? "Confirmé." : "Annulé.");
 }
 async rejeter() {
 const r = await this.confirmation.demander({
 titre: "Rejeter le budget ?", message: "Un motif est obligatoire.",
 libelleConfirmer: "Rejeter", risque: true, motifObligatoire: true, libelleMotif: "Motif du rejet",
 });
 if (r.confirme) this.notif.succes("Rejet enregistré. Motif : " + r.motif);
 }
 lancer() {
 if (this.occupe()) return;
 this.occupe.set(true);
 this.compteur.update(n => n + 1);
 setTimeout(() => { this.occupe.set(false); this.notif.succes("Opération terminée."); }, 3000);
 }
}
