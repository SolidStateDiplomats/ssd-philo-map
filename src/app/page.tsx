import { SearchBox } from "@/components/SearchBox";
import { getCorpus } from "@/lib/corpus";
import { epoqueDe, epoqueVars } from "@/lib/epoque";
import { formatEvenement, formatLife, isDeveloped, joinFr, sortYear } from "@/lib/format";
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
  const styles = new Set(corpus.liens.map((link) => link.typologie));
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
          {corpus.fixture
            ? `Cette version montre une fixture : ${joinFr(developed.map((person) => person.nom))}, et les noms que leurs liens font apparaître.`
            : `${corpus.philosophes.length} philosophes publiés dans cet instantané.`}
          {" "}
          {corpus.liens.length} liens, {styles.size === 3 ? "des trois typologies" : `de ${styles.size} typologie${styles.size > 1 ? "s" : ""}`}.
        </p>
        <aside className="honest">
          <p>
            Ce site montre la lecture que Michel Onfray donne de chaque penseur dans ses cours, pas une histoire neutre de la philosophie.
            Les dates et les identifiants viennent de Wikidata et de Wikipédia. Les cours ne sont pas republiés : seulement de courtes citations.
            Les incertitudes sont signalées.
          </p>
        </aside>
        <SearchBox entries={entries} large />
      </header>
      <div className="paths">
        <Link className="path path-frise" href="/frise">
          <span>Frise</span>
          <small>Années Wikidata, barres d’incertitude, filtres par courant et par corpus.</small>
        </Link>
        <Link className="path path-graphe" href="/graphe">
          <span>Graphe</span>
          <small>Trois traits jamais fusionnés : plein, tireté, pointillés gris.</small>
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
            const epoque = epoqueDe(person.naissance?.annee ?? person.mort?.annee);
            return (
              <li key={person.id}>
                <Link className="card" href={`/philosophe/${person.id}`} style={epoqueVars(epoque)}>
                  <span className="card-era">{epoque.nom}</span>
                  <span className="card-rule" />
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
            {mentions.map((person) => {
              const epoque = epoqueDe(person.naissance?.annee ?? person.mort?.annee);
              return (
                <li key={person.id}>
                  <Link className="card" href={`/philosophe/${person.id}`} style={epoqueVars(epoque)}>
                    <span className="card-era">{epoque.nom}</span>
                    <strong>{person.nom}</strong>
                    <span className="meta">{person.nomNormalise !== person.nom ? person.nomNormalise : "Fiche courte"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
