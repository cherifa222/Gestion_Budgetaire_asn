import { Component, computed, input, signal } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";

@Component({
  selector: "app-champ-mot-de-passe",
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <label class="form-label" [attr.for]="identifiant()">{{ etiquette() }}</label>
    <div class="input-group">
      <input class="form-control" [id]="identifiant()" [type]="visible() ? 'text' : 'password'"
             [formControl]="controle()" [attr.autocomplete]="autocompletion()"
             [class.is-invalid]="invalide()"
             [attr.aria-describedby]="invalide() ? identifiant() + '-erreur' : null">
      <button type="button" class="btn btn-secondaire" (click)="visible.set(!visible())"
              [attr.aria-pressed]="visible()"
              [attr.aria-label]="visible() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
        <svg width="18" height="18" viewBox="0 0 16 16" fill="none" stroke="currentColor"
             stroke-width="1.5" aria-hidden="true">
          <path d="M1 8c2-3.5 4.5-5 7-5s5 1.5 7 5c-2 3.5-4.5 5-7 5S3 11.5 1 8z"/>
          <circle cx="8" cy="8" r="2.2"/>
          @if (visible()) { <path d="M2 14L14 2"/> }
        </svg>
      </button>
    </div>
    @if (invalide()) {
      <p class="message-champ" [id]="identifiant() + '-erreur'">{{ messageErreur() }}</p>
    }
  `,
})
export class ChampMotDePasseComponent {
  controle = input.required<FormControl<string>>();
  identifiant = input("mot-de-passe");
  etiquette = input("Mot de passe");
  autocompletion = input("current-password");
  visible = signal(false);

  invalide = computed(() => {
    const c = this.controle();
    return c.invalid && (c.touched || c.dirty);
  });

  messageErreur() {
    const e = this.controle().errors;
    if (e?.["required"]) return "Ce champ est obligatoire.";
    if (e?.["minlength"]) return "Au moins " + e["minlength"].requiredLength + " caractères.";
    return "Valeur invalide.";
  }
}
