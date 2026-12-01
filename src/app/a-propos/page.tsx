import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "À propos",
  description: "Ce site présente la lecture de Michel Onfray, à partir de fiches validées et de citations verbatim.",
};

export default function AboutPage() {
  return (
    <div className="wrap prose">
      <header className="hero">
        <p className="eyebrow">Méthode</p>
        <h1>À propos</h1>
      </header>
      <section>
        <h2>La lecture d’Onfray</h2>
        <p>
          Le site présente la lecture que Michel Onfray donne des philosophes dans la Contre-histoire de la philosophie
          et la Brève encyclopédie du monde. Ce n’est pas une histoire neutre de la philosophie.
        </p>
      </section>
      <section>
        <h2>D’où viennent les textes</h2>
        <p>
          Les données viennent de fiches structurées, validées pour le projet.
          Les citations sont reprises verbatim des transcriptions des cours : séance, volume et numéro,
          et le minutage lorsqu’il est connu. Les dates civiles et les liens vers Wikipédia ou Wikidata,
          quand ils figurent, viennent de ces sources.
        </p>
      </section>
      <section>
        <h2>Deux cartes</h2>
        <p>
          L’une place les philosophes dans le temps, puis dans l’espace quand une région est connue.
          L’autre suit les idées : qui les porte, en initiateur, continuateur, adversaire ou critique,
          et comment Onfray les lit.
        </p>
      </section>
      <section>
        <h2>Les liens d’influence</h2>
        <ul className="plain-list">
          <li>Onfray explicite : trait plein.</li>
          <li>Onfray implicite (suggéré) : trait tireté.</li>
          <li>Historique externe : pointillés.</li>
        </ul>
        <p>Ces trois sortes de liens restent distinctes.</p>
      </section>
    </div>
  );
}
