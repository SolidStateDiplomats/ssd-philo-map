import type { Idee } from "./types";

export interface IdeeLien {
  id: string;
  de: string;
  vers: string;
  kind: "parente" | "voisine" | "opposée";
}

export function ideeLiens(idees: Idee[]): IdeeLien[] {
  const liens: IdeeLien[] = [];
  const seen = new Set<string>();
  for (const idee of idees) {
    if (idee.parentId) push(liens, seen, idee.id, idee.parentId, "parente");
    for (const id of idee.voisinesIds ?? []) push(liens, seen, idee.id, id, "voisine");
    for (const id of idee.opposeesIds ?? []) push(liens, seen, idee.id, id, "opposée");
  }
  return liens;
}

function push(liens: IdeeLien[], seen: Set<string>, a: string, b: string, kind: IdeeLien["kind"]) {
  const key = kind === "parente" ? `${kind}:${a}:${b}` : `${kind}:${[a, b].sort().join("|")}`;
  if (seen.has(key) || a === b) return;
  seen.add(key);
  liens.push({ id: key, de: a, vers: b, kind });
}
