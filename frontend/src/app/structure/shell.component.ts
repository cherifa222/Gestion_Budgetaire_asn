import { Component, computed, inject, signal } from "@angular/core";
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { AuthService } from "../core/auth.service";
import { LIBELLE_ROLE } from "../core/libelles";
import { MENU } from "../core/menu";
import { ThemeService } from "../core/theme.service";
import { DERNIERE_MISE_A_JOUR } from "../core/version";

@Component({
  selector: "app-shell",
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <a class="lien-evitement" href="#contenu">Aller au contenu</a>
    <div class="application">
      <nav class="menu-lateral" [class.ouvert]="menuOuvert()" aria-label="Menu principal">
        <div class="marque">
          <img class="logo" src="logo_asn.jpg" alt="Logo ASN Technology" width="120" height="76">
          <strong>SIGB</strong><span>ASN Technology</span>
        </div>
        @for (groupe of groupes(); track groupe.titre) {
          <div class="groupe">
            <p class="groupe-titre">{{ groupe.titre }}</p>
            <ul>
              @for (e of groupe.entrees; track e.route) {
                <li>
                  <a [routerLink]="e.route" routerLinkActive="actif" ariaCurrentWhenActive="page"
                     (click)="menuOuvert.set(false)">{{ e.libelle }}</a>
                </li>
              }
            </ul>
          </div>
        }
      </nav>

      <div class="colonne">
        <header class="barre-haut">
          <button type="button" class="btn btn-secondaire btn-petit bouton-menu"
                  [attr.aria-expanded]="menuOuvert()" (click)="menuOuvert.set(!menuOuvert())">Menu</button>
          <div class="identite">
            <span class="nom">{{ auth.session()?.nom }}</span>
            <span class="role">{{ libelleRole() }}</span>
          </div>
          <div class="outils">
            <button type="button" class="btn btn-secondaire btn-petit" (click)="theme.basculer()">
              {{ theme.sombre() ? "Mode clair" : "Mode sombre" }}
            </button>
            <button type="button" class="btn btn-secondaire btn-petit" (click)="deconnecter()">Déconnexion</button>
          </div>
        </header>
        <main class="contenu" id="contenu" tabindex="-1"><router-outlet /></main>
        <footer class="pied">Dernière mise à jour : {{ miseAJour }}</footer>
      </div>
    </div>
  `,
  styles: [`
    .application { display: grid; grid-template-columns: var(--largeur-menu) minmax(0, 1fr); min-height: 100vh; }
    .menu-lateral { background: var(--primaire); color: #fff; position: sticky; top: 0; height: 100vh;
      overflow-y: auto; padding: 1.25rem 0; }
    .marque { padding: 0 1.25rem 1.25rem; display: flex; flex-direction: column; border-bottom: 1px solid #fff; }
    .marque strong { font-size: 1.6rem; letter-spacing: .04em; }
    .logo { display: block; width: 120px; height: auto; margin-bottom: .75rem; }
    .groupe { padding-top: 1.1rem; }
    .groupe-titre { margin: 0 0 .3rem; padding: 0 1.25rem; font-size: .75rem; font-weight: 700;
      text-transform: uppercase; letter-spacing: .08em; }
    ul { list-style: none; margin: 0; padding: 0; }
    a { display: block; padding: .5rem 1.25rem; color: #fff; text-decoration: none;
      transition: background-color .15s, color .15s; }
    a:hover { background: rgba(255, 255, 255, .15); }
    a:focus-visible { outline: 2px solid #fff; outline-offset: -3px; }
    a.actif { background: #fff; color: var(--primaire-fonce); font-weight: 600; }
    .colonne { display: flex; flex-direction: column; min-width: 0; }
    .barre-haut { position: sticky; top: 0; z-index: 100; display: flex; align-items: center;
      justify-content: space-between; gap: 1rem; background: var(--surface);
      border-bottom: 1px solid var(--bordure); padding: .6rem 1.5rem; }
    .identite { display: flex; flex-direction: column; line-height: 1.25; margin-right: auto; }
    .nom { font-weight: 700; }
    .role { color: var(--texte-doux); font-size: .9rem; }
    .outils { display: flex; gap: .5rem; }
    .contenu { flex: 1; padding: 1.5rem; width: 100%; max-width: 80rem; outline: none; }
    .pied { padding: 1rem 1.5rem; border-top: 1px solid var(--bordure); color: var(--texte-doux); font-size: .9rem; }
    .bouton-menu { display: none; }
    @media (max-width: 991px) {
      .application { grid-template-columns: minmax(0, 1fr); }
      .menu-lateral { position: fixed; left: 0; top: 0; width: var(--largeur-menu); z-index: 1000;
        transform: translateX(-100%); visibility: hidden; transition: transform .2s; }
      .menu-lateral.ouvert { transform: none; visibility: visible; }
      .bouton-menu { display: inline-block; }
      .identite { margin-right: 0; }
    }
  `],
})
export class ShellComponent {
  auth = inject(AuthService);
  theme = inject(ThemeService);
  private router = inject(Router);

  menuOuvert = signal(false);
  miseAJour = DERNIERE_MISE_A_JOUR;

  libelleRole = computed(() => {
    const r = this.auth.role();
    return r ? LIBELLE_ROLE[r] : "";
  });

  // On ne garde que les entrées autorisées pour le rôle connecté
  groupes = computed(() => {
    const role = this.auth.role();
    return MENU
      .map(g => ({ ...g, entrees: g.entrees.filter(e => !!role && e.roles.includes(role)) }))
      .filter(g => g.entrees.length > 0);
  });

  deconnecter() {
    this.auth.deconnexion("Vous avez été déconnecté.");
  }
}
