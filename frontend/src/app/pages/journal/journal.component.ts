import { DatePipe } from "@angular/common";
import { Component, OnInit, computed, inject, signal } from "@angular/core";
import { DocumentService } from "../../core/document.service";
import { exporterCsv } from "../../core/export";
import { JournalService } from "../../core/journal.service";
import { LIBELLE_ACTION, LIBELLE_ROLE } from "../../core/libelles";
import { JournalOperation, Role } from "../../core/modeles";

type Etat = "chargement" | "ok" | "echec";

// Minuscules et sans accents, pour comparer et chercher
function normaliser(texte: string | null | undefined): string {
  return (texte ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
}

const dateHeureFr = (iso: string) => {
  const [jour, heure] = iso.split("T");
  const [a, m, j] = jour.split("-");
  return j + "/" + m + "/" + a + " " + (heure ?? "").substring(0, 8);
};

@Component({
  selector: "app-journal",
  standalone: true,
  imports: [DatePipe],
  template: `
    <h1 class="page-titre">Journal des opérations</h1>
    <p class="page-sous">Qui a fait quoi, quand et pour quel motif. Seules les opérations réussies qui créent, modifient ou suppriment des données sont enregistrées.</p>

    <section class="bloc">
      <div class="row g-3 mb-3 no-print">
        <div class="col-md-3">
          <label class="form-label" for="j-debut">Du</label>
          <input id="j-debut" type="date" class="form-control" [value]="debut()" (change)="debut.set(lire($event))">
        </div>
        <div class="col-md-3">
          <label class="form-label" for="j-fin">Au</label>
          <input id="j-fin" type="date" class="form-control" [value]="fin()" (change)="fin.set(lire($event))">
        </div>
        <div class="col-md-3">
          <label class="form-label" for="j-utilisateur">Utilisateur</label>
          <select id="j-utilisateur" class="form-select" [value]="utilisateur()" (change)="utilisateur.set(lire($event))">
            <option value="">Tous</option>
            @for (u of utilisateurs(); track u) { <option [value]="u">{{ u }}</option> }
          </select>
        </div>
        <div class="col-md-3">
          <label class="form-label" for="j-recherche">Rechercher</label>
          <input id="j-recherche" type="search" class="form-control" placeholder="Opération ou motif"
                 [value]="recherche()" (input)="recherche.set(lire($event))">
        </div>
      </div>
      <div class="d-flex gap-2 mb-3 no-print">
        <button type="button" class="btn btn-secondaire btn-petit" [disabled]="visibles().length === 0" (click)="imprimer()">Imprimer</button>
        <button type="button" class="btn btn-secondaire btn-petit" [disabled]="visibles().length === 0" (click)="exporter()">Exporter vers Excel (CSV)</button>
        <button type="button" class="btn btn-secondaire btn-petit" (click)="reinitialiser()">Effacer les filtres</button>
      </div>

      @if (etat() === "chargement") { <p class="vide">Chargement en cours.</p> }
      @else if (etat() === "echec") { <p class="message message-erreur">Impossible de charger le journal.</p> }
      @else if (operations().length === 0) { <p class="vide">Aucune opération enregistrée pour le moment.</p> }
      @else if (visibles().length === 0) { <p class="vide">Aucune opération ne correspond aux filtres.</p> }
      @else {
        <div class="defilement-x">
          <table class="tableau">
            <caption>{{ visibles().length }} opération(s) affichée(s) sur {{ operations().length }} (les 1000 plus récentes)</caption>
            <thead><tr><th>Date et heure</th><th>Utilisateur</th><th>Rôle</th><th>Opération</th><th>Élément</th><th>Motif</th></tr></thead>
            <tbody>
              @for (o of visibles(); track o.id) {
                <tr>
                  <td>{{ o.dateHeure | date: "dd/MM/yyyy HH:mm:ss" }}</td>
                  <td>{{ o.login }}</td>
                  <td>{{ roleLibelle(o.role) }}</td>
                  <td>{{ libelleAction(o) }}</td>
                  <td>{{ o.cibleId ? "n° " + o.cibleId : "" }}</td>
                  <td>{{ o.motif }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class JournalComponent implements OnInit {
  private service = inject(JournalService);
  private documents = inject(DocumentService);

  operations = signal<JournalOperation[]>([]);
  etat = signal<Etat>("chargement");
  debut = signal("");
  fin = signal("");
  utilisateur = signal("");
  recherche = signal("");

  utilisateurs = computed(() => [...new Set(this.operations().map(o => o.login))].sort());

  visibles = computed(() => {
    const mot = normaliser(this.recherche());
    return this.operations().filter(o => {
      const jour = o.dateHeure.substring(0, 10);
      return (!this.debut() || jour >= this.debut())
        && (!this.fin() || jour <= this.fin())
        && (!this.utilisateur() || o.login === this.utilisateur())
        && (!mot || normaliser(this.libelleAction(o)).includes(mot) || normaliser(o.motif).includes(mot));
    });
  });

  ngOnInit() {
    this.service.lister().subscribe({
      next: liste => { this.operations.set(liste); this.etat.set("ok"); },
      error: () => this.etat.set("echec"),
    });
  }

  lire(e: Event): string { return (e.target as HTMLInputElement | HTMLSelectElement).value; }

  libelleAction(o: JournalOperation): string {
    return LIBELLE_ACTION[o.action] ?? LIBELLE_ACTION["AUTRE"] + " (" + (o.methode ?? "") + " " + (o.chemin ?? "") + ")";
  }

  // Le rôle est enregistré avec le préfixe ROLE_ : on le retire pour retrouver le libellé
  roleLibelle(role: string | null | undefined): string {
    const code = (role ?? "").replace("ROLE_", "") as Role;
    return LIBELLE_ROLE[code] ?? (role ?? "");
  }

  reinitialiser() {
    this.debut.set("");
    this.fin.set("");
    this.utilisateur.set("");
    this.recherche.set("");
  }

  private lignes(): string[][] {
    return this.visibles().map(o => [dateHeureFr(o.dateHeure), o.login, this.roleLibelle(o.role),
      this.libelleAction(o), o.cibleId ? "n° " + o.cibleId : "", o.motif ?? ""]);
  }

  imprimer() {
    this.documents.ouvrir({
      titre: "Journal des opérations",
      sousTitre: this.visibles().length + " opération(s)"
        + (this.debut() || this.fin() ? ", période du " + (this.debut() || "début") + " au " + (this.fin() || "jour") : "") + ".",
      tableaux: [{
        entetes: ["Date et heure", "Utilisateur", "Rôle", "Opération", "Élément", "Motif"],
        lignes: this.lignes(),
      }],
    });
  }

  exporter() {
    exporterCsv("journal-des-operations", ["Date et heure", "Utilisateur", "Rôle", "Opération", "Élément", "Motif"],
      this.lignes());
  }
}
