// Erreur renvoyée par les services : porte le code HTTP et un message lisible en français.
export class ErreurApi extends Error {
  constructor(public readonly statut: number, message: string) {
    super(message);
    this.name = "ErreurApi";
  }
}
