import type { Maniere, RoleIdee, ValeurOnfray } from "./types";

const MANIERES: Record<string, string> = {
  argument: "par l’argument",
  "polémique": "par la polémique",
  observation: "par l’observation",
  critique: "par la critique",
  "expérience": "par l’expérience",
};

const ROLES: Record<string, string> = {
  initiateur: "initiateur",
  continuateur: "continuateur",
  adversaire: "adversaire",
  critique: "critique",
};

export function maniereLabel(value: Maniere | null | undefined): string {
  if (!value) return "";
  return MANIERES[value] ?? value;
}

export function roleLabel(value: RoleIdee | null | undefined): string {
  if (!value) return "";
  return ROLES[value] ?? value;
}

export function valeurLabel(value: ValeurOnfray | null | undefined): string {
  if (value === "adhère") return "adhère";
  if (value === "nuance") return "nuance";
  if (value === "critique") return "critique";
  return value ?? "";
}

/** Retire les apartés de méthode sans toucher au reste du texte. */
export function publicProse(value: string | null | undefined): string {
  if (!value) return "";
  return value
    .replace(/\s*[;,]?\s*minutage à aligner(?:\s*\([^)]*\))?/gi, "")
    .replace(/\s*[;,]?\s*claim wikidata concurrente\s*:[^.)\]]*/gi, "")
    .replace(/\bà vérifier\b/gi, "")
    .replace(/\ba verifier\b/gi, "")
    .replace(/\(\s*[,;]\s*/g, "(")
    .replace(/\s*[,;]\s*\)/g, ")")
    .replace(/\(\s*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;])/g, "$1")
    .trim();
}

/** N’affiche pas une note qui ne parle que de la méthode. */
export function publicNote(note: string | null | undefined): string | null {
  const text = publicProse(note);
  if (!text) return null;
  if (/aligner|à vérifier|a verifier|incert|confiance|wikidata concurrente|fiches sont valid/i.test(text)) return null;
  return text;
}

export function publicPlace(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/claim|wikidata concurrente|à vérifier|a verifier/i.test(value)) return null;
  return value;
}
