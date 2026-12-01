import { SearchBox } from "@/components/SearchBox";
import { getCorpus } from "@/lib/corpus";
import { formatEvenement, formatLife, isDeveloped, sortYear } from "@/lib/format";
import { primarySchool } from "@/lib/schools";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Les philosophes lus par Michel Onfray",
};

export default function HomePage() {
  const corpus = getCorpus();
  const people = [...corpus.philosophes].sort((a, b) => sortYear(a) - sortYear(b) || a.nom.localeCompare(b.nom, "fr"));
  const developed = people.filter((person) => isDeveloped(person));
  const mentions = people.filter((person) => !isDeveloped(person));
  const entries = people.map((person) => ({
    id: person.id,
    nom: person.nom,
    nomNormalise: person.nomNormalise,
    variantes: person.variantes,
    meta: [formatEvenement(person.naissance), person.ecole[0]].filter(Boolean).join(" · ") || undefined,
  }));

  return (
    <div className="wrap">
      <header className="hero">
        <p className="eyebrow">Contre-histoire de la philosophie · Brève encyclopédie du monde</p>
        <h1>Les philosophes lus par Michel Onfray</h1>
        <p className="lede">
          {corpus.philosophes.length} philosophes, {corpus.idees.length} idées, {corpus.liens.length} liens.
          Deux cartes : les personnes dans le temps et l’espace, et les idées qu’elles portent, selon l’ordre chronologique du cours.
        </p>
        <aside className="honest">
          <p>
            Ce site présente la lecture de Michel Onfray, pas une histoire neutre de la philosophie.
            Les citations reprennent les cours. Les dates civiles, quand elles sont données, viennent de Wikidata ou de Wikipédia.
          </p>
        </aside>
        <SearchBox entries={entries} large />
      </header>
      <div className="paths">
        <Link className="path" href="/frise">
          <span>Frise</span>
          <small>Les philosophes dans le temps, par périodes.</small>
        </Link>
        <Link className="path" href="/carte">
          <span>Carte</span>
          <small>Les mêmes personnes, par région, lorsque la région est connue.</small>
        </Link>
        <Link className="path" href="/idees">
          <span>Idées</span>
          <small>{corpus.idees.length} idées, et la manière dont chacun les aborde.</small>
        </Link>
        <Link className="path" href="/graphe">
          <span>Influences</span>
          <small>Trois traits jamais fusionnés : plein, tireté, pointillés.</small>
        </Link>
      </div>
      {people.length === 0 ? (
        <p className="empty">
          Aucune fiche au statut « Validé ». Pour prévisualiser les données encore « À revoir », relancer le build avec PREVIEW_ALL=1.
        </p>
      ) : null}
      <section id="figures">
        <h2>Fiches</h2>
        <p className="meta">
          Aucun portrait n’est renseigné dans l’instantané. Les fiches affichent un médaillon d’initiales, pas une image du philosophe.
        </p>
        <ul className="cards">
          {developed.map((person) => {
            const school = primarySchool(person.ecole);
            return (
              <li key={person.id}>
                <Link className="card" href={`/philosophe/${person.id}`}>
                  <span className="card-rule" style={{ background: school.color }} />
                  <strong>{person.nom}</strong>
                  {person.nomNormalise !== person.nom ? <em>{person.nomNormalise}</em> : null}
                  <span>{formatLife(person)}</span>
                  <span className="meta">
                    {person.ecole.join(", ") || "courant non indiqué"} · {person.roleCorpus}
                    {person.nFichesLiees != null ? ` · ${person.nFichesLiees} fiches` : ""}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
      {mentions.length > 0 ? (
        <section>
          <h2>Noms cités par les liens</h2>
          <p className="meta">
            {corpus.fixture
              ? "Extrémités nécessaires au graphe. La fixture ne développe pas leur fiche."
              : "Noms présents surtout comme extrémités de liens. Leur fiche n’est pas développée dans cet instantané."}
          </p>
          <ul className="cards">
            {mentions.map((person) => (
              <li key={person.id}>
                <Link className="card" href={`/philosophe/${person.id}`}>
                  <strong>{person.nom}</strong>
                  <span className="meta">{person.nomNormalise !== person.nom ? person.nomNormalise : "Fiche courte"}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
