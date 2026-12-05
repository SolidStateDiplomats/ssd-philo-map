import type { CSSProperties } from "react";
import scenesFile from "../../data/scenes.json";

/** Longueur du fil de la Contre-histoire : une scène par séance. Seules les scènes présentes dans scenes.json sont publiées. */
export const FIL_TOTAL = 294;

export type Segment =
  | { type: "texte"; texte: string }
  | { type: "italique"; texte: string }
  | { type: "philosophe"; texte: string; libelle: string; id: string | null; cliquable: boolean };

export interface PlanImage {
  role: "fond" | "milieu" | "premierPlan";
  fichier: string;
  largeur: number;
  hauteur: number;
  transparent: boolean;
  vitesse?: number;
  prompt: string;
}

export interface FichierImage {
  fichier: string;
  largeur: number;
  hauteur: number;
  prompt?: string;
  methode?: string;
}

export interface Scene {
  id: string;
  numero: number;
  ordre: number;
  titre: string;
  accroche: string;
  accrocheSegments: Segment[];
  blocs: Bloc[];
  question: string;
  questionSegments: Segment[];
  volume: number;
  seance: { id: string; volume: number; numero: number; titre: string } | null;
  philosophesPhares: string[];
  autresPhilosophes: { libelle: string; id: string | null; cliquable: boolean; phare: boolean }[];
  idees: { libelle: string; id: string | null; cliquable: boolean }[];
  epoque: { libelle: string; anneeDebut: number; anneeFin: number };
  region: { nom: string; pays: string; lieu: string; lat: number; lon: number };
  ambiance: string;
  palette: {
    mode: "clair" | "sombre";
    fond: string;
    fondSecondaire: string;
    texte: string;
    texteDiscret: string;
    accent: string;
    accent2: string;
    ciel: [string, string];
    contrastes: {
      texteSurFond: number;
      texteSurFondSecondaire: number;
      texteDiscretSurFond: number;
      accentSurFond: number;
      accent2SurFond: number;
    };
  };
  image: {
    statut: "genere" | "a_generer";
    prompt: string;
    alt: string;
    legende?: string;
    large?: FichierImage;
    plans?: PlanImage[];
    profondeur?: FichierImage;
  };
  derive: { epoque: boolean; region: boolean; ambiance: boolean; palette: boolean; image: boolean };
}

export type Bloc =
  | { type: "intertitre"; texte: string; role: "corps" | "voix" | "reste" }
  | { type: "paragraphe"; texte: string; segments: Segment[] }
  | { type: "citation"; paragraphes: string[] }
  | {
      type: "portes";
      pistes: { texte: string; segments: Segment[]; philosopheIds: string[]; ideeIds: string[] }[];
    };

export interface ScenesDoc {
  schemaVersion: string;
  generatedFrom: string;
  generatedAt: string;
  fixture?: boolean;
  scenes: Scene[];
  index: { philosophes: Record<string, string[]>; idees: Record<string, string[]> };
}

export function getScenes(): ScenesDoc {
  return scenesFile as unknown as ScenesDoc;
}

export function findScene(id: string): Scene | undefined {
  return getScenes().scenes.find((scene) => scene.id === id);
}

/** N’envoie pas au navigateur une légende qui ne doit pas être affichée. */
export function scenePourPage(scene: Scene): Scene {
  const image = { ...scene.image };
  delete image.legende;
  return { ...scene, image };
}

export function scenesPubliees(): Scene[] {
  return [...getScenes().scenes].sort((a, b) => a.ordre - b.ordre || a.numero - b.numero);
}

export function scenesLiees(kind: "philosophe" | "idee", id: string): Scene[] {
  const doc = getScenes();
  const ids = (kind === "philosophe" ? doc.index.philosophes : doc.index.idees)[id] ?? [];
  const byId = new Map(doc.scenes.map((scene) => [scene.id, scene]));
  return ids.map((sceneId) => byId.get(sceneId)).filter((scene): scene is Scene => Boolean(scene));
}

export function srcPublic(fichier: string): string {
  return `/${fichier}`;
}

export function voixDe(ordre: number): 0 | 1 | 2 {
  const index = (ordre - 1) % 3;
  return (index < 0 ? 0 : index) as 0 | 1 | 2;
}

export function paletteVars(scene: Scene): CSSProperties {
  return {
    "--fond": scene.palette.fond,
    "--fond-2": scene.palette.fondSecondaire,
    "--texte": scene.palette.texte,
    "--texte-discret": scene.palette.texteDiscret,
    "--accent": scene.palette.accent,
    "--accent-2": scene.palette.accent2,
    "--ciel-a": scene.palette.ciel[0],
    "--ciel-b": scene.palette.ciel[1],
  } as CSSProperties;
}
