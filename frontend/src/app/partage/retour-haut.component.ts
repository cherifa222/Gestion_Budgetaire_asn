import { Component, HostListener, signal } from "@angular/core";

@Component({
  selector: "app-retour-haut",
  standalone: true,
  template: `
    @if (visible()) {
      <button type="button" class="btn btn-principal retour-haut" (click)="monter()">Retour en haut</button>
    }
  `,
  styles: [`.retour-haut { position: fixed; right: 1rem; bottom: 1rem; z-index: 1500; }`],
})
export class RetourHautComponent {
  visible = signal(false);

  @HostListener("window:scroll")
  surDefilement() { this.visible.set(window.scrollY > 400); }

  monter() {
    const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduit ? "auto" : "smooth" });
  }
}
