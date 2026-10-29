import { Component, computed, input } from "@angular/core";
import { STATUTS } from "../core/libelles";

@Component({
  selector: "app-etiquette",
  standalone: true,
  template: `<span [class]="'etiquette etiquette-' + affichage().classe">{{ affichage().libelle }}</span>`,
})
export class EtiquetteComponent {
  statut = input.required<string>();
  affichage = computed(() => STATUTS[this.statut()] ?? { libelle: this.statut(), classe: "neutre" });
}
