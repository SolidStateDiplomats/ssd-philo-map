import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const roots = [".next/server/app", ".next/server/pages"];
const hits: string[] = [];

for (const root of roots) {
  walk(root, hits);
}

if (hits.length > 0) {
  console.error(hits.slice(0, 20).join("\n"));
  throw new Error(`Le mot « notion » apparaît dans ${hits.length} fichier(s) construit(s).`);
}
console.log("Aucune occurrence publique de « notion » dans le HTML construit.");

function walk(dir: string, found: string[]) {
  let names: string[] = [];
  try {
    names = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of names) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walk(path, found);
      continue;
    }
    if (!/\.(html|rsc|body|txt)$/.test(name)) continue;
    const text = readFileSync(path, "utf8");
    if (/notion/i.test(text)) found.push(path);
  }
}
