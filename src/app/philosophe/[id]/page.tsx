import { ConfidenceBadge, StatutBadge } from "@/components/Badges";
import { External } from "@/components/External";
import { ForceGraph } from "@/components/ForceGraph";
import { Portrait } from "@/components/Portrait";
import { findPhilosophe, getCorpus } from "@/lib/corpus";
import { epoqueDe, epoqueVars } from "@/lib/epoque";
import { formatConsultation, formatLife, formatLieux, formatMinutage, formatSecondes } from "@/lib/format";
import { toGraph } from "@/lib/graph-model";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return getCorpus().philosophes.map((person) => ({ id: person.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const person = findPhilosophe(id);
  if (!person) return { title: "Philosophe" };
  return {
    title: person.nom,
    description: person.resume || `Fiche de ${person.nom} dans la lecture d’Onfray.`,
  };
}

export default async function PhilosophePage({ params }: PageProps) {
  const { id } = await params;
  const corpus = getCorpus();
  const person = findPhilosophe(id);
  if (!person) notFound();
  const graph = toGraph(corpus.philosophes, corpus.liens, corpus.seances);
  const related = graph.links.filter((link) => link.de === person.id || link.vers === person.id);
  const ids = new Set<string>([person.id, ...related.flatMap((link) => [link.de, link.vers])]);
  const nodes = graph.nodes.filter((node) => ids.has(node.id));
  const epoque = epoqueDe(person.naissance?.annee ?? person.mort?.annee);
  const life = formatLife(person);
  const lieux = formatLieux(person);

  return (
    <article className="wrap fiche" style={epoqueVars(epoque)}>
      <header className="hero">
        <p className="eyebrow">{epoque.nom} · Lecture d’Onfray, pas une histoire neutre</p>
        <h1>{person.nom}</h1>
        {person.nomNormalise !== person.nom ? <p className="lede">{person.nomNormalise}</p> : null}
      </header>
      <div className="identity">
        <Portrait nom={person.nom} portrait={person.portrait} priority />
        <div>
          <p>
            {life}
            {lieux ? ` · ${lieux}` : ""}
          </p>
          <p className="meta">
            {person.naissance || person.mort
              ? `Précision naissance : ${person.naissance?.precision ?? "non renseignée"} · mort : ${person.mort?.precision ?? "non renseignée"}.`
              : "Pas de dates dans cet instantané."}
          </p>
          {person.ecole.length > 0 ? (
            <>
              <ul className="schools">
                {person.ecole.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="meta">Courant selon le classement du projet, pas une étiquette historique unique.</p>
            </>
          ) : (
            <p className="meta">Courant non renseigné.</p>
          )}
          {person.variantes.length > 0 ? <p>Graphies : {person.variantes.join(", ")}.</p> : null}
          <p>
            Rôle dans le corpus : {person.roleCorpus}. Présence : {person.presenceCorpus.join(", ")}.
            {person.nFichesLiees != null
              ? ` ${person.nFichesLiees} fiches liées dans Notion ; cette page en détaille ${person.rolesParSeance.length}.`
              : ""}
          </p>
          <div className="badges">
            <ConfidenceBadge value={person.confiance} scope="personnage" />
            {corpus.preview ? <StatutBadge value={person.statut} /> : null}
          </div>
          {person.wikidataUrl || person.wikipediaUrl || person.source ? (
            <p className="sources">
              {person.wikidataUrl && person.wikidataQid ? (
                <>
                  <External href={person.wikidataUrl}>Wikidata {person.wikidataQid}</External>
                  {" · "}
                </>
              ) : null}
              {person.wikipediaUrl ? (
                <>
                  <External href={person.wikipediaUrl}>Wikipédia</External>
                  {" · "}
                </>
              ) : null}
              {person.source ? (
                <span>
                  Source des dates et de l’identifiant : {person.source}
                  {person.dateConsultation ? `, consultée le ${formatConsultation(person.dateConsultation)}` : ""}.
                </span>
              ) : null}
            </p>
          ) : null}
          {person.notionUrl ? (
            <p>
              <External href={person.notionUrl}>Fiche Notion</External>
            </p>
          ) : null}
          {person.notesIncertitude ? <p className="note">{person.notesIncertitude}</p> : null}
        </div>
      </div>

      <div className="prose">
        <section aria-labelledby="resume">
          <h2 id="resume">Résumé selon les fiches</h2>
          {person.resume ? <p>{person.resume}</p> : <p className="empty">Pas de résumé dans cet instantané.</p>}
        </section>
        <section aria-labelledby="pensee">
          <h2 id="pensee">Pensée selon Onfray</h2>
          {person.penseeSelonOnfray ? <p>{person.penseeSelonOnfray}</p> : <p className="empty">Pas de développement dans cet instantané.</p>}
        </section>
        <section aria-labelledby="jugements">
          <h2 id="jugements">Jugements d’Onfray</h2>
          {person.jugements ? <p>{person.jugements}</p> : <p className="empty">Aucun jugement distinct n’est consigné dans cette fiche.</p>}
        </section>
        <section aria-labelledby="citations">
          <h2 id="citations">Citations</h2>
          {person.citations.length === 0 ? <p className="empty">Aucune citation dans cet instantané.</p> : null}
          {person.citations.map((citation) => {
            const minutage = formatMinutage(citation.minutage);
            const secondes = formatSecondes(citation.secondes);
            return (
              <figure className="quote" key={`${citation.seanceId ?? citation.seance}-${citation.texte.slice(0, 24)}`}>
                <blockquote>{citation.texte}</blockquote>
                <figcaption>
                  {citation.corpus ? `${citation.corpus} · ` : ""}
                  {citation.ordre != null ? `ordre ${citation.ordre} · ` : ""}
                  {citation.seance}
                  {citation.notionUrl ? (
                    <>
                      {" · "}
                      <External href={citation.notionUrl}>Notion</External>
                    </>
                  ) : null}
                  {minutage ? ` · ${minutage}` : ""}
                  {secondes ? ` (${secondes})` : ""}
                  {citation.typologie ? ` · ${citation.typologie}` : ""}
                  {minutage ? ". Pas de fichier audio sur ce site." : ""}
                  {citation.formeAsr ? <span className="meta"> Forme ASR : « {citation.formeAsr} ».</span> : null}
                  {citation.note ? <span className="meta"> {citation.note}</span> : null}
                </figcaption>
              </figure>
            );
          })}
        </section>
        <section aria-labelledby="seances">
          <h2 id="seances">Rôle par séance</h2>
          {person.rolesParSeance.length === 0 ? <p className="empty">Aucune séance détaillée dans cet instantané.</p> : null}
          <ul className="plain-list">
            {person.rolesParSeance.map((role) => (
              <li key={role.seanceId}>
                <strong>{role.role}</strong>
                {" · "}
                {role.corpus}
                {role.ordre != null ? ` · ordre ${role.ordre}` : ""}
                {" · "}
                {role.titre}
                {role.notionUrl ? (
                  <>
                    {" · "}
                    <External href={role.notionUrl}>Notion</External>
                  </>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="incertitudes">
          <h2 id="incertitudes">Incertitudes</h2>
          {person.incertitudes ? <p>{person.incertitudes}</p> : <p className="empty">Aucune incertitude consignée.</p>}
        </section>
        <section aria-labelledby="voisins">
          <h2 id="voisins">Liens</h2>
          <p className="meta">Mêmes codes que le graphe général : plein, tireté, pointillés gris.</p>
          {related.length === 0 ? (
            <p className="empty">Aucun lien publié depuis ou vers cette fiche.</p>
          ) : (
            <ForceGraph nodes={nodes} links={related} focusId={person.id} compact />
          )}
        </section>
      </div>
    </article>
  );
}
