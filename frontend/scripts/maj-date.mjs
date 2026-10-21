import { writeFileSync } from "node:fs";

const d = new Date();
const deux = (n) => String(n).padStart(2, "0");
const date = deux(d.getDate()) + "/" + deux(d.getMonth() + 1) + "/" + d.getFullYear();

writeFileSync(
  "src/app/core/version.ts",
  'export const DERNIERE_MISE_A_JOUR = "' + date + '";\n'
);