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
          Chaque point situe une région ou une ville de façon indicative, pas une adresse.
          Le parcours d’un philosophe n’apparaît que si l’on choisit son lieu ou son nom.
          Ce site présente la lecture de Michel Onfray, pas une histoire neutre.
        </p>
      </header>
      <CarteExplorer personnes={personnes} />
    </div>
  );
}
