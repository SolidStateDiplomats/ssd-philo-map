import { Timeline, type TimelinePerson } from "@/components/Timeline";
import { getCorpus } from "@/lib/corpus";
import { formatLieux, formatLife, precisionLabel } from "@/lib/format";
import { primarySchool } from "@/lib/schools";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Frise",
  description: "Frise des philosophes selon les années Wikidata, avec barres d’incertitude.",
};

export default function FrisePage() {
  const corpus = getCorpus();
  const people: TimelinePerson[] = corpus.philosophes.map((person) => {
    const school = primarySchool(person.ecole);
    return {
      id: person.id,
      nom: person.nom,
      href: `/philosophe/${person.id}`,
      color: school.color,
      ecoles: person.ecole,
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
      periode: person.periode ?? null,
      region: person.regionPrincipale ?? null,
      precision: precisionLabel(person.naissance?.precision, person.mort?.precision),
    };
  });
  return (
    <div className="wrap-wide">
      <header className="hero">
        <p className="eyebrow">Dates Wikidata, pas les dates dites en cours</p>
        <h1>Frise</h1>
        <p className="lede">
          Les bandes suivent l’ordre du cours : de l’Antiquité grecque au XXe siècle. La région n’est indiquée que lorsqu’elle est connue.
          Le filtre de corpus sépare la Contre-histoire et la Brève encyclopédie.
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
