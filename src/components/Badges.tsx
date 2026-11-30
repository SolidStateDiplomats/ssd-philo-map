import type { Confiance, Statut } from "@/lib/types";

export function ConfidenceBadge({ value, scope }: { value: Confiance; scope: "personnage" | "lien" }) {
  return <span className={`badge badge-${value}`}>Confiance {scope} : {value}</span>;
}

export function StatutBadge({ value }: { value: Statut }) {
  return <span className="badge badge-statut">Statut : {value}</span>;
}
