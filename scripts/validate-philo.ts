import citations from "../data/citations.json";
import idees from "../data/idees.json";
import liens from "../data/liens.json";
import snapshot from "../data/philo.json";
import { assertValidCitations, assertValidIdees, assertValidLiens, assertValidSnapshot } from "../src/lib/schema";

assertValidSnapshot(snapshot);
assertValidIdees(idees);
assertValidCitations(citations);
assertValidLiens(liens);

const files = { "data/philo.json": snapshot, "data/idees.json": idees, "data/citations.json": citations, "data/liens.json": liens };
for (const [name, data] of Object.entries(files)) {
  const hits = collectNotion(data);
  if (hits.length > 0) {
    throw new Error(`${name} contient « notion » :\n${hits.slice(0, 8).join("\n")}`);
  }
}

const ids = new Set(snapshot.philosophes.map((person) => person.id));
const seanceIds = new Set(snapshot.seances.map((seance) => seance.id));
const ideeIds = new Set(idees.idees.map((idee) => idee.id));
const citationIds = new Set(citations.citations.map((citation) => citation.id));
const positionIds = new Set<string>();
for (const person of snapshot.philosophes) {
  for (const position of person.positions ?? []) positionIds.add(position.id);
}

const errors: string[] = [];
for (const link of liens.liens) {
  if (!ids.has(link.de) || !ids.has(link.vers)) errors.push(`Lien ${link.id} : extrémité inconnue.`);
  const ref = link.seanceContreHistoire ?? link.seanceEncyclopedie;
  if (ref?.id && !seanceIds.has(ref.id)) errors.push(`Lien ${link.id} : séance ${ref.id} absente.`);
}
for (const person of snapshot.philosophes) {
  for (const position of person.positions ?? []) {
    if (!ideeIds.has(position.ideeId)) errors.push(`${position.id} : idée ${position.ideeId} absente.`);
    if (position.repondA && !positionIds.has(position.repondA)) {
      errors.push(`${position.id} : répond à ${position.repondA}, position absente.`);
    }
    for (const id of position.citationIds ?? []) {
      if (!citationIds.has(id)) errors.push(`${position.id} : citation ${id} absente.`);
    }
  }
  for (const id of person.citationIds ?? []) {
    if (!citationIds.has(id)) errors.push(`${person.id} : citation ${id} absente.`);
  }
  for (const role of person.rolesParSeance) {
    if (!seanceIds.has(role.seanceId)) errors.push(`${person.id} : séance ${role.seanceId} absente.`);
  }
}
for (const idee of idees.idees) {
  if (idee.parentId && !ideeIds.has(idee.parentId)) errors.push(`${idee.id} : parente absente.`);
  for (const id of [...(idee.voisinesIds ?? []), ...(idee.opposeesIds ?? [])]) {
    if (!ideeIds.has(id)) errors.push(`${idee.id} : idée liée ${id} absente.`);
  }
  for (const id of idee.philosopheIds ?? []) {
    if (!ids.has(id)) errors.push(`${idee.id} : philosophe ${id} absent.`);
  }
}
if (errors.length > 0) {
  throw new Error(`Liens internes\n${errors.map((error) => `- ${error}`).join("\n")}`);
}

const types = new Set(liens.liens.map((link) => link.typologie));
if (types.size < 3) throw new Error("Les trois typologies de liens doivent être présentes.");
if (snapshot.fixture !== false) throw new Error("data/philo.json ne doit pas être une fixture.");

console.log(
  `Instantané 1.1.0 valide (${snapshot.philosophes.length} philosophes, ${liens.liens.length} liens, ${idees.idees.length} idées, ${citations.citations.length} citations, ${snapshot.seances.length} séances).`,
);

function collectNotion(value: unknown, path = ""): string[] {
  if (typeof value === "string") {
    return /notion/i.test(value) ? [`${path}: ${value.slice(0, 140)}`] : [];
  }
  if (Array.isArray(value)) return value.flatMap((item, index) => collectNotion(item, `${path}[${index}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => collectNotion(item, path ? `${path}.${key}` : key));
  }
  return [];
}
