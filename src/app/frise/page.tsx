import { Timeline, type TimelinePerson } from "@/components/Timeline";
import { getCorpus } from "@/lib/corpus";
import { epoqueDe } from "@/lib/epoque";
import { formatLieux, formatLife, precisionLabel } from "@/lib/format";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Frise",
  description: "Frise des philosophes selon les années Wikidata, avec barres d’incertitude.",
};

export default function FrisePage() {
  const corpus = getCorpus();
  const people: TimelinePerson[] = corpus.philosophes.map((person) => {
    const epoque = epoqueDe(person.naissance?.annee ?? person.mort?.annee);
    return {
      id: person.id,
      nom: person.nom,
      href: `/philosophe/${person.id}`,
      color: epoque.accent,
      ecoles: person.ecole,
      epoque: epoque.nom,
      birth: person.naissance?.annee ?? null,
      birthPrecision: person.naissance?.precision,
      death: person.mort?.annee ?? null,
      deathPrecision: person.mort?.precision,
      vie: formatLife(person),
      lieux: formatLieux(person),
      role: person.roleCorpus,
      corpus: person.presenceCorpus,
      seances: person.rolesParSeance.length,
      fiches: person.nFichesLiees,
      confiance: person.confiance,
      precision: precisionLabel(person.naissance?.precision, person.mort?.precision),
    };
  });
  return (
    <div className="wrap-wide">
      <header className="hero">
        <p className="eyebrow">Dates Wikidata, pas les dates dites en cours</p>
        <h1>Frise</h1>
        <p className="lede">
          Les bandes sont des époques, de la Grèce à l’époque contemporaine. Chaque trait est une vie, teinté de son époque.
          La barre pâle s’allonge quand la précision n’est pas le jour.
          Le filtre de corpus sépare la Contre-histoire (2002–2015) et la Brève encyclopédie (2016–2018).
        </p>
      </header>
      {people.length === 0 ? (
        <p className="empty">Aucune fiche publiée. Les données présentes ne sont pas au statut « Validé ».</p>
      ) : (
        <Timeline people={people} />
      )}
    </div>
  );
}
