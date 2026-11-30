import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "À propos",
  description: "Méthode du site : lecture d’Onfray, dates Wikidata, confiance et validation.",
};

export default function AboutPage() {
  return (
    <div className="wrap prose">
      <header className="hero">
        <p className="eyebrow">Méthode</p>
        <h1>À propos</h1>
      </header>
      <section>
        <h2>Ce que montre le site</h2>
        <p>
          Le récit est celui de Michel Onfray dans la <em>Contre-histoire de la philosophie</em> et la <em>Brève encyclopédie du monde</em>.
          Ce n’est pas une histoire neutre de la philosophie, ni une biographie recopiée de Wikipédia.
          Les résumés, la pensée et les jugements ne disent que ce que les fiches de séances permettent de dire.
        </p>
      </section>
      <section>
        <h2>D’où viennent les dates</h2>
        <p>
          Naissances, morts, lieux, QID Wikidata et URL Wikipédia viennent de Wikidata ou de Wikipédia, avec la date de consultation.
          Onfray parle de mémoire : une année dite en cours n’est jamais recopiée dans l’en-tête.
          L’année est un entier historique, négatif avant J.-C. (−460 signifie 460 av. J.-C.).
          Si la précision n’est pas le jour, la frise dessine une barre d’incertitude.
        </p>
      </section>
      <section>
        <h2>Trois liens, jamais fusionnés</h2>
        <ul className="plain-list">
          <li><strong>Onfray explicite</strong>, trait plein : il énonce un lien dirigé (procède de, disciple, lecteurs de, a beaucoup servi…).</li>
          <li><strong>Onfray implicite (suggéré)</strong>, trait tireté : juxtaposition, « déjà », « en germe », possibilité, contre-modèle. Ce n’est pas un fait d’archive.</li>
          <li><strong>Historique externe</strong>, pointillés gris : fait établi hors cours, avec une source qui n’est pas la seule transcription.</li>
        </ul>
        <p>Deux arêtes A → B peuvent coexister. La flèche suit le sens De → Vers de la base des liens.</p>
      </section>
      <section>
        <h2>Transcription</h2>
        <p>
          Les cours ne sont pas republiés. Les citations sont courtes, reprises des fiches, et gardent la séance, l’ordre, le lien Notion et le minutage.
          Une graphie ASR divergente est signalée (« L’Amétrie », « Le Cype »). Il n’y a pas de lecteur audio : l’horloge du MP3 est seulement affichée.
        </p>
      </section>
      <section>
        <h2>Confiance</h2>
        <p>
          Haute, moyenne ou basse. La confiance d’un personnage (homonymes, graphies, fiche orpheline) n’est pas celle d’un lien.
          Un lien implicite plafonne en général à moyenne, sauf faisceau de marqueurs.
        </p>
      </section>
      <section>
        <h2>Validation</h2>
        <p>
          Un philosophe n’est publié que si son statut est « Validé ». Un lien n’est publié que si son propre statut est « Validé » et si les deux extrémités le sont.
          L’instantané commité ne contient que ces fiches : pas de bandeau « données d’exemple ».
          <code>PREVIEW_ALL=1</code> affiche aussi d’éventuelles entrées non validées, avec la bannière « Aperçu : données non validées ».
          <code>npm run dev:fixture</code> charge <code>data/philo.fixture.json</code>, encore « À revoir », et montre alors le bandeau d’exemple. <code>PREVIEW_ALL=0</code> force le filtre même sur cette fixture.
        </p>
      </section>
      <section>
        <h2>D’où vient le fichier</h2>
        <p>
          Notion est la source de vérité. Le site ne l’interroge pas. L’instantané <code>data/philo.json</code> est régénéré par <code>scripts/snapshot/generate_philo_snapshot.py</code> (voir <code>scripts/snapshot/NOTES.md</code>), jamais édité à la main.
          Le contrat est décrit dans <code>data/README.md</code>, <code>data/philo.schema.json</code> et <code>src/lib/types.ts</code>.
          Aucune fiche validée n’a de portrait : le site montre un médaillon d’initiales, pas une image.
        </p>
      </section>
    </div>
  );
}
