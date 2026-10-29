import { Injectable, signal } from "@angular/core";

@Injectable({ providedIn: "root" })
export class ThemeService {
  private readonly CLE = "sigb.theme";
  // Le script de index.html a déjà posé l'attribut avant le démarrage d'Angular
  readonly sombre = signal(document.documentElement.getAttribute("data-bs-theme") === "dark");

  basculer() {
    const sombre = !this.sombre();
    this.sombre.set(sombre);
    const valeur = sombre ? "dark" : "light";
    document.documentElement.setAttribute("data-bs-theme", valeur);
    try { localStorage.setItem(this.CLE, valeur); } catch { /* stockage indisponible */ }
  }
}
