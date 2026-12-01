import { CarteExplorer } from "@/components/CarteExplorer";
import { getCorpus } from "@/lib/corpus";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Carte",
  description: "Les philosophes placés par région, avec des repères indicatifs.",
};

export default function CartePage() {
  const personnes = getCorpus().philosophes
    .filter((person) => person.refondu)
    .map((person) => ({
      id: person.id,
      nom: person.nom,
      periode: person.periode ?? null,
      region: person.regionPrincipale ?? null,
      residences: person.residences ?? [],
    }));

  return (
    <div className="wrap-wide">
      <header className="hero">
        <p className="eyebrow">Personnes dans l’espace</p>
        <h1>Carte</h1>
        <p className="lede">
          Les dix fiches pourvues d’une région sont placées par un repère indicatif.
          Le snapshot ne contient pas de coordonnées : le point situe une aire, pas une adresse.
          Les résidences, quand elles sont plusieurs, forment un chemin dans l’ordre donné.
        </p>
      </header>
      <CarteExplorer personnes={personnes} />
    </div>
  );
}
