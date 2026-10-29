import { DatePipe } from "@angular/common";
import { Component, inject } from "@angular/core";
import { AuthService } from "../core/auth.service";
import { DocumentService } from "../core/document.service";
import { AutoFocusDirective } from "./directives";

@Component({
  selector: "app-apercu-document",
  standalone: true,
  imports: [DatePipe, AutoFocusDirective],
  template: `
    @if (service.ouvert(); as d) {
      <div class="apercu-voile" (keydown.escape)="service.fermer()">
        <div class="apercu" role="dialog" aria-modal="true" aria-labelledby="apercu-titre">
          <div class="apercu-actions">
            <button type="button" class="btn btn-principal" appAutoFocus (click)="service.imprimer()">Imprimer</button>
            <button type="button" class="btn btn-secondaire" (click)="service.fermer()">Fermer</button>
          </div>
          <article class="feuille-document">
            <header class="doc-entete">
              <strong>ASN Technology</strong>
              <span>Système intégré de gestion budgétaire</span>
            </header>
            <h2 id="apercu-titre" class="doc-titre">{{ d.titre }}</h2>
            @if (d.sousTitre) { <p class="doc-sous">{{ d.sousTitre }}</p> }

            @if ((d.champs ?? []).length > 0) {
              <table class="doc-champs">
                <tbody>
                  @for (c of d.champs ?? []; track c.libelle) {
                    <tr><th scope="row">{{ c.libelle }}</th><td>{{ c.valeur }}</td></tr>
                  }
                </tbody>
              </table>
            }

            @for (t of d.tableaux ?? []; track $index) {
              <table class="doc-tableau">
                @if (t.titre) { <caption>{{ t.titre }}</caption> }
                <thead>
                  <tr>
                    @for (e of t.entetes; track $index; let j = $index) {
                      <th [class.num]="(t.colonnesNumeriques ?? []).includes(j)">{{ e }}</th>
                    }
                  </tr>
                </thead>
                <tbody>
                  @for (ligne of t.lignes; track $index) {
                    <tr>
                      @for (cellule of ligne; track $index; let j = $index) {
                        <td [class.num]="(t.colonnesNumeriques ?? []).includes(j)">{{ cellule }}</td>
                      }
                    </tr>
                  }
                </tbody>
                @if (t.pied) {
                  <tfoot>
                    <tr>
                      @for (cellule of t.pied; track $index; let j = $index) {
                        <td [class.num]="(t.colonnesNumeriques ?? []).includes(j)">{{ cellule }}</td>
                      }
                    </tr>
                  </tfoot>
                }
              </table>
            }

            @if ((d.signatures ?? []).length > 0) {
              <div class="doc-signatures">
                @for (s of d.signatures ?? []; track s) { <div>{{ s }}</div> }
              </div>
            }
            <p class="doc-pied">
              Imprimé le {{ service.ouvertLe() | date: "dd/MM/yyyy 'à' HH:mm" }} par {{ auth.session()?.nom }}
            </p>
          </article>
        </div>
      </div>
    }
  `,
})
export class ApercuDocumentComponent {
  service = inject(DocumentService);
  auth = inject(AuthService);
}
