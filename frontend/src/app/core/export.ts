// Exporte un tableau en CSV : s'ouvre directement dans Excel (séparateur point-virgule, accents conservés)
export function exporterCsv(nomFichier: string, entetes: string[], lignes: (string | number)[][]) {
  const proteger = (valeur: string | number) => '"' + String(valeur).replace(/"/g, '""') + '"';
  const contenu = [entetes, ...lignes].map(ligne => ligne.map(proteger).join(";")).join("\r\n");
  const blob = new Blob(["\uFEFF" + contenu], { type: "text/csv;charset=utf-8" });
  const adresse = URL.createObjectURL(blob);
  const lien = document.createElement("a");
  lien.href = adresse;
  lien.download = nomFichier + ".csv";
  lien.click();
  URL.revokeObjectURL(adresse);
}
