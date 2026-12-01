import type { Confiance, DateEvenement, IntervalleSecondes, IntervalleTemps, Philosophe, PrecisionDate } from "./types";

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
];

export function formatAnnee(annee: number, precision?: PrecisionDate): string {
  const core = annee < 0 ? `${Math.abs(annee)} av. J.-C.` : String(annee);
  if (precision === "décennie" || precision === "siècle" || precision === "incertaine") {
    return `v. ${core}`;
  }
  return core;
}

export function formatEvenement(date: DateEvenement | undefined): string | null {
  if (!date) return null;
  return date.libelle ?? formatAnnee(date.annee, date.precision);
}

export function formatLife(person: Pick<Philosophe, "naissance" | "mort">): string {
  const birth = formatEvenement(person.naissance);
  const death = formatEvenement(person.mort);
  if (birth && death) return `${birth} — ${death}`;
  return birth ?? death ?? "Dates non renseignées";
}

export function formatLieux(person: Pick<Philosophe, "lieuNaissance" | "lieuMort">): string | null {
  const birth = publicLieu(person.lieuNaissance);
  const death = publicLieu(person.lieuMort);
  if (birth && death) return `${birth} — ${death}`;
  return birth ?? death ?? null;
}

function publicLieu(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/claim|concurrente|à vérifier|a verifier/i.test(value)) return null;
  return value;
}

export function formatConsultation(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return iso;
  const month = MONTHS[Number(match[2]) - 1];
  if (!month) return iso;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

export function formatMinutage(interval: IntervalleTemps | undefined): string | null {
  if (!interval?.debut && !interval?.fin) return null;
  if (interval.debut && interval.fin) return `${interval.debut}–${interval.fin}`;
  return interval.debut ?? interval.fin ?? null;
}

export function formatSecondes(interval: IntervalleSecondes | undefined): string | null {
  if (!interval || (interval.debut == null && interval.fin == null)) return null;
  const fmt = (value: number) => (Number.isInteger(value) ? String(value) : value.toFixed(1));
  if (interval.debut != null && interval.fin != null) return `${fmt(interval.debut)}–${fmt(interval.fin)} s`;
  if (interval.debut != null) return `${fmt(interval.debut)} s`;
  return `${fmt(interval.fin as number)} s`;
}

export function formatAxisYear(year: number): string {
  if (year < 0) return `${Math.abs(year)} av.`;
  if (year === 0) return "1";
  return String(year);
}

export function joinFr(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
}

export function confianceLabel(value: Confiance, scope: "personnage" | "lien"): string {
  return `Confiance ${scope} : ${value}`;
}

export function sortYear(person: Pick<Philosophe, "naissance" | "mort">): number {
  return person.naissance?.annee ?? person.mort?.annee ?? 100000;
}

export function isDeveloped(person: Pick<Philosophe, "wikidataQid" | "citations" | "penseeSelonOnfray">): boolean {
  return Boolean(person.wikidataQid) || person.citations.length > 0 || person.penseeSelonOnfray.trim().length > 0;
}

export function precisionLabel(birth?: PrecisionDate, death?: PrecisionDate): string {
  const parts = [birth ? `naissance : ${birth}` : null, death ? `mort : ${death}` : null].filter(Boolean);
  return parts.length > 0 ? `Précision ${parts.join(" · ")}` : "Précision non renseignée";
}

export function uncertaintyRadius(precision: PrecisionDate | undefined): number {
  switch (precision) {
    case "jour":
      return 0;
    case "mois":
      return 1 / 12;
    case "année":
      return 0.5;
    case "décennie":
      return 5;
    case "siècle":
      return 50;
    case "incertaine":
      return 80;
    default:
      return 0;
  }
}
