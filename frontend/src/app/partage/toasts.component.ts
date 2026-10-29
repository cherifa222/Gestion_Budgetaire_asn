import { Component, inject } from "@angular/core";
import { NotificationService } from "../core/notification.service";

@Component({
  selector: "app-toasts",
  standalone: true,
  template: `
    <div class="toasts" aria-live="polite">
      @for (m of service.messages(); track m.id) {
        <div [class]="'message-flash t-' + m.type" [attr.role]="m.type === 'erreur' ? 'alert' : 'status'">
          <span>{{ m.texte }}</span>
          <button type="button" class="fermer" (click)="service.fermer(m.id)">Fermer</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .toasts { position: fixed; right: 1rem; bottom: 4.5rem; z-index: 2000; display: flex;
      flex-direction: column; gap: .5rem; width: min(26rem, calc(100% - 2rem)); }
    .message-flash { background: var(--surface); color: var(--texte); border: 1px solid var(--bordure);
      border-left: 5px solid var(--accent); padding: .7rem .9rem; display: flex;
      justify-content: space-between; gap: 1rem; align-items: flex-start; }
    .t-succes { border-left-color: var(--succes); }
    .t-erreur { border-left-color: var(--danger); }
    .fermer { background: none; border: 0; padding: 0; color: var(--accent); font-weight: 600;
      text-decoration: underline; cursor: pointer; white-space: nowrap; }
  `],
})
export class ToastsComponent {
  service = inject(NotificationService);
}
