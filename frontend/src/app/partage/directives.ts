import { AfterViewInit, Directive, ElementRef, inject, input } from "@angular/core";

// Bouton occupé : désactivé pendant l'opération, avec un indicateur. Empêche le double clic.
@Directive({
  selector: "button[appOccupe]",
  standalone: true,
  host: {
    "[disabled]": "appOccupe()",
    "[class.occupe]": "appOccupe()",
    "[attr.aria-busy]": "appOccupe()",
  },
})
export class OccupeDirective {
  appOccupe = input(false);
}

// Place le focus sur l'élément à l'ouverture (fenêtre de confirmation)
@Directive({ selector: "[appAutoFocus]", standalone: true })
export class AutoFocusDirective implements AfterViewInit {
  appAutoFocus = input<boolean | "">(true);
  private el = inject(ElementRef<HTMLElement>);

  ngAfterViewInit() {
    if (this.appAutoFocus() !== false) this.el.nativeElement.focus();
  }
}
