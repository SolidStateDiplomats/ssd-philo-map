import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import schema from "../data/scenes.schema.json";
import scenes from "../data/scenes.json";
import idees from "../data/idees.json";
import philo from "../data/philo.json";

const LIMITE = 300 * 1024;
const ajv = new Ajv2020({ allErrors: true, strict: false, unicodeRegExp: false });
addFormats(ajv);
const validate = ajv.compile(schema);
const erreurs: string[] = [];

if (!validate(scenes)) {
  for (const error of validate.errors ?? []) {
    erreurs.push(`${error.instancePath || "/"} ${error.message ?? "invalide"}`);
  }
}

const brut = JSON.stringify(scenes).replace(/"generatedAt"\s*:\s*"[^"]+"/, "");
if (/notion/i.test(brut)) erreurs.push("le mot « notion » apparaît dans data/scenes.json");
if (/https?:\/\//i.test(brut)) erreurs.push("une URL apparaît dans data/scenes.json");
if (/minutage|\b\d{1,2}:\d{2}:\d{2}\b/i.test(brut)) erreurs.push("un minutage apparaît dans data/scenes.json");

const idsPhilo = new Set((philo as { philosophes: { id: string }[] }).philosophes.map((person) => person.id));
const idsIdee = new Set((idees as { idees: { id: string }[] }).idees.map((idee) => idee.id));

type Segment = { type?: string; id?: string | null; cliquable?: boolean };
type Scene = {
  id: string;
  palette: { fond: string; fondSecondaire: string; texte: string; texteDiscret: string; accent: string; accent2: string };
  philosophesPhares: string[];
  autresPhilosophes: { id: string | null; cliquable: boolean }[];
  idees: { id: string | null; cliquable: boolean }[];
  blocs: { type: string; segments?: Segment[]; pistes?: { philosopheIds: string[]; ideeIds: string[]; segments: Segment[] }[] }[];
  accrocheSegments: Segment[];
  questionSegments: Segment[];
  image: { large?: { fichier: string }; plans?: { fichier: string }[]; profondeur?: { fichier: string } };
};

function exigerId(id: string | null | undefined, ou: string, ensemble: Set<string>, genre: string) {
  if (!id) return;
  if (!ensemble.has(id)) erreurs.push(`${ou} : ${genre} « ${id} » absent des fiches publiées`);
}

function segments(liste: Segment[] | undefined, ou: string) {
  for (const segment of liste ?? []) {
    if (segment.type !== "philosophe") continue;
    if (Boolean(segment.cliquable) !== Boolean(segment.id)) {
      erreurs.push(`${ou} : une balise cliquable doit avoir un id, une balise fermée n'en a pas`);
    }
    exigerId(segment.id, ou, idsPhilo, "philosophe");
  }
}

for (const scene of (scenes as { scenes: Scene[] }).scenes) {
  const ou = scene.id;
  for (const id of scene.philosophesPhares) exigerId(id, ou, idsPhilo, "philosophe");
  for (const person of scene.autresPhilosophes) {
    if (person.cliquable !== Boolean(person.id)) erreurs.push(`${ou} : cliquable incohérent pour un philosophe`);
    exigerId(person.id, ou, idsPhilo, "philosophe");
  }
  for (const idee of scene.idees) {
    if (idee.cliquable !== Boolean(idee.id)) erreurs.push(`${ou} : cliquable incohérent pour une idée`);
    exigerId(idee.id, ou, idsIdee, "idée");
  }
  segments(scene.accrocheSegments, ou);
  segments(scene.questionSegments, ou);
  for (const bloc of scene.blocs) {
    segments(bloc.segments, ou);
    for (const piste of bloc.pistes ?? []) {
      segments(piste.segments, ou);
      for (const id of piste.philosopheIds) exigerId(id, ou, idsPhilo, "philosophe");
      for (const id of piste.ideeIds) exigerId(id, ou, idsIdee, "idée");
    }
  }
  const ratioTexte = contraste(scene.palette.texte, scene.palette.fond);
  const ratioSecondaire = contraste(scene.palette.texte, scene.palette.fondSecondaire);
  const ratioDiscret = contraste(scene.palette.texteDiscret, scene.palette.fond);
  const ratioAccent = contraste(scene.palette.accent, scene.palette.fond);
  const ratioAccent2 = contraste(scene.palette.accent2, scene.palette.fond);
  if (ratioTexte < 4.5) erreurs.push(`${ou} : texte/fond ${ratioTexte.toFixed(2)} < 4,5`);
  if (ratioSecondaire < 4.5) erreurs.push(`${ou} : texte/fond secondaire ${ratioSecondaire.toFixed(2)} < 4,5`);
  if (ratioDiscret < 4.5) erreurs.push(`${ou} : texte discret/fond ${ratioDiscret.toFixed(2)} < 4,5`);
  if (ratioAccent < 3) erreurs.push(`${ou} : accent/fond ${ratioAccent.toFixed(2)} < 3`);
  if (ratioAccent2 < 3) erreurs.push(`${ou} : accent2/fond ${ratioAccent2.toFixed(2)} < 3`);
  const fichiers = [
    scene.image.large?.fichier,
    scene.image.profondeur?.fichier,
    ...(scene.image.plans ?? []).map((plan) => plan.fichier),
  ].filter((fichier): fichier is string => Boolean(fichier));
  for (const fichier of fichiers) {
    const path = join("public", fichier);
    let size = 0;
    try {
      size = statSync(path).size;
    } catch {
      erreurs.push(`${ou} : image manquante ${path}`);
      continue;
    }
    if (size >= LIMITE) erreurs.push(`${ou} : ${fichier} pèse ${size} octets, limite ${LIMITE}`);
  }
}

walkImages("public/scenes");

if (erreurs.length > 0) {
  console.error(erreurs.slice(0, 30).join("\n"));
  throw new Error(`${erreurs.length} contrôle(s) de scènes en échec.`);
}
console.log(`Scènes valides (${(scenes as { scenes: unknown[] }).scenes.length}), images sous 300 Ko, contrastes de texte ≥ 4,5.`);

function walkImages(dir: string) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walkImages(path);
      continue;
    }
    if (!name.endsWith(".webp")) continue;
    const size = statSync(path).size;
    if (size >= LIMITE) erreurs.push(`${path} pèse ${size} octets, limite ${LIMITE}`);
  }
}

function canal(hex: string, index: number): number {
  const value = parseInt(hex.slice(index, index + 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function luminance(hex: string): number {
  return 0.2126 * canal(hex, 1) + 0.7152 * canal(hex, 3) + 0.0722 * canal(hex, 5);
}

function contraste(a: string, b: string): number {
  const clair = Math.max(luminance(a), luminance(b));
  const sombre = Math.min(luminance(a), luminance(b));
  return (clair + 0.05) / (sombre + 0.05);
}
