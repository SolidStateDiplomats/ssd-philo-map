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

/** N’affiche pas les notes de méthode (minutage non calé, points à revoir). */
export function publicNote(note: string | null | undefined): string | null {
  if (!note) return null;
  if (/aligner|à vérifier|a verifier|incert|wikidata concurrente/i.test(note)) return null;
  return note;
}

export function publicPlace(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/claim|wikidata concurrente|à vérifier|a verifier/i.test(value)) return null;
  return value;
}
