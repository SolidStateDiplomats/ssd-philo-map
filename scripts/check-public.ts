import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const pageRoots = [".next/server/app", ".next/server/pages"];
const hits: string[] = [];
const notion = /notion/i;
const methodNotes = [/claim wikidata/i, /à vérifier/i, /a verifier/i, /minutage à aligner/i];

for (const root of pageRoots) walk(root, /\.(html|rsc|body|txt)$/, (text) => notion.test(text) || methodNotes.some((pattern) => pattern.test(text)), hits);
walk(".next/static", /\.js$/, (text) => notion.test(text), hits);

if (hits.length > 0) {
  console.error(hits.slice(0, 20).join("\n"));
  throw new Error(`Un texte interne apparaît dans ${hits.length} fichier(s) public(s).`);
}
console.log("Aucune occurrence publique de « notion » ni des notes de méthode dans le site construit.");

function walk(dir: string, filePattern: RegExp, forbidden: (text: string) => boolean, found: string[]) {
  let names: string[] = [];
  try {
    names = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of names) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walk(path, filePattern, forbidden, found);
      continue;
    }
    if (!filePattern.test(name)) continue;
    if (forbidden(readFileSync(path, "utf8"))) found.push(path);
  }
}
