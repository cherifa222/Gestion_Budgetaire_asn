import { Injectable, computed, signal } from "@angular/core";

@Injectable({ providedIn: "root" })
export class ChargementService {
  private requetes = signal(0);
  readonly actif = computed(() => this.requetes() > 0);

  debut() { this.requetes.update(n => n + 1); }
  fin() { this.requetes.update(n => Math.max(0, n - 1)); }
}
