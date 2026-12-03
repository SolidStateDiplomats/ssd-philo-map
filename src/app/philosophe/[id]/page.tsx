import { Apparitions } from "@/components/Apparitions";
import { External } from "@/components/External";
import { ForceGraph } from "@/components/ForceGraph";
import { Portrait } from "@/components/Portrait";
import { findPhilosophe, getCorpus } from "@/lib/corpus";
import { formatAnnee, formatConsultation, formatLife, formatLieux, formatMinutage, formatSecondes } from "@/lib/format";
import { toGraph } from "@/lib/graph-model";
import { maniereLabel, publicNote, publicProse, roleLabel, valeurLabel } from "@/lib/labels";
import type { CitationLongue, Philosophe, Position } from "@/lib/types";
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
    description: (person.presentation || person.resume || `Fiche de ${person.nom}, selon la lecture d’Onfray.`).slice(0, 180),
  };
}

export default async function PhilosophePage({ params }: PageProps) {
  const { id } = await params;
  const person = findPhilosophe(id);
  if (!person) notFound();
  return person.refondu ? <Refondu person={person} /> : <Classique person={person} />;
}

function Refondu({ person }: { person: Philosophe }) {
  const corpus = getCorpus();
  const graph = toGraph(corpus.philosophes, corpus.liens, corpus.seances);
  const related = graph.links.filter((link) => link.de === person.id || link.vers === person.id);
  const ids = new Set<string>([person.id, ...related.flatMap((link) => [link.de, link.vers])]);
  const nodes = graph.nodes.filter((node) => ids.has(node.id));
  const positions = [...(person.positions ?? [])].sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0));
  const quotes = (person.citationIds ?? [])
    .map((id) => corpus.citations.find((citation) => citation.id === id))
    .filter((citation): citation is CitationLongue => Boolean(citation));
  const byPosition = new Map(
    corpus.philosophes.flatMap((item) => (item.positions ?? []).map((position) => [position.id, { person: item, position }])),
  );

  return (
    <article className="wrap">
      <header className="hero">
        <p className="eyebrow">Lecture d’Onfray</p>
        <h1>{person.nom}</h1>
        {person.nomNormalise !== person.nom ? <p className="lede">{person.nomNormalise}</p> : null}
        <p>
          {person.periode ?? ""}
          {person.regionPrincipale ? ` · ${person.regionPrincipale}` : ""}
        </p>
        {person.paysPrincipal ? <p>{person.paysPrincipal}</p> : null}
        <p>{formatLife(person)}</p>
        <Apparitions kind="philosophe" id={person.id} />
        {person.wikidataUrl || person.wikipediaUrl ? (
          <p>
            {person.wikidataUrl && person.wikidataQid ? <External href={person.wikidataUrl}>Wikidata {person.wikidataQid}</External> : null}
            {person.wikipediaUrl ? <> · <External href={person.wikipediaUrl}>Wikipédia</External></> : null}
            {person.source && person.dateConsultation ? ` · ${person.source}, consulté le ${formatConsultation(person.dateConsultation)}` : null}
          </p>
        ) : null}
      </header>
      <div className="portrait-col">
        <Portrait nom={person.nom} portrait={person.portrait} priority />
      </div>
      {person.residences && person.residences.length > 0 ? (
        <p>Résidences, dans l’ordre : {person.residences.join(" — ")}.</p>
      ) : null}
      <section>
        <h2>Présentation</h2>
        {person.presentation ? <p>{publicProse(person.presentation)}</p> : null}
        {person.projetPhilosophique ? <p>{publicProse(person.projetPhilosophique)}</p> : null}
      </section>
      <section>
        <h2>Contexte</h2>
        {person.contexte ? <p>{publicProse(person.contexte)}</p> : null}
      </section>
      <section>
        <h2>Idées et manière de les traiter</h2>
        <div className="cards">
          {positions.map((position) => (
            <PositionCard key={position.id} position={position} byPosition={byPosition} idees={corpus.idees} />
          ))}
        </div>
      </section>
      <section>
        <h2>Jugement d’Onfray</h2>
        {person.jugementOnfray ? <p>{publicProse(person.jugementOnfray)}</p> : null}
      </section>
      <section>
        <h2>Citations</h2>
        {quotes.map((citation) => (
          <figure className="quote" key={citation.id}>
            <blockquote>{citation.texte}</blockquote>
            <figcaption>
              {citation.contexte ? `${citation.contexte} ` : ""}
              {citation.seance?.titre ?? ""}
              {citation.seance?.volume != null ? ` · vol. ${citation.seance.volume}` : ""}
              {citation.seance?.numero != null ? ` · n° ${citation.seance.numero}` : ""}
              {citation.minutageDebut ? ` · ${citation.minutageDebut}${citation.minutageFin ? `–${citation.minutageFin}` : ""}` : ""}
            </figcaption>
          </figure>
        ))}
      </section>
      <section>
        <h2>Liens d’influence</h2>
        {related.length === 0 ? <p className="empty">Aucun lien depuis ou vers cette fiche.</p> : (
          <ForceGraph nodes={nodes} links={related} focusId={person.id} compact />
        )}
      </section>
      {person.rolesParSeance.length > 0 ? (
        <section>
          <h2>Séances</h2>
          <ul className="plain-list">
            {person.rolesParSeance.map((role) => (
              <li key={role.seanceId}>
                {role.role} · {role.corpus}
                {role.ordre != null ? ` · n° ${role.ordre}` : ""} · {role.titre}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}

function PositionCard({
  position,
  byPosition,
  idees,
}: {
  position: Position;
  byPosition: Map<string, { person: Philosophe; position: Position }>;
  idees: { id: string; slug: string; nom: string }[];
}) {
  const idee = idees.find((item) => item.id === position.ideeId);
  const repond = position.repondA ? byPosition.get(position.repondA) : undefined;
  return (
    <article className="card">
      <h3>{idee ? <a href={`/idees/${idee.slug}`}>{idee.nom}</a> : position.ideeId}</h3>
      <p>{publicProse(position.these)}</p>
      <p>{maniereLabel(position.maniere)}{position.manierePrecision ? ` — ${publicProse(position.manierePrecision)}` : ""}</p>
      <p>
        Rôle : {roleLabel(position.role)} · <span className={`valeur valeur-${position.valeur === "adhère" ? "adhere" : position.valeur}`}>{valeurLabel(position.valeur)}</span>
      </p>
      {position.regardOnfray ? <p>{publicProse(position.regardOnfray)}</p> : null}
      {repond ? (
        <p>
          Répond à <a href={`/philosophe/${repond.person.id}`}>{repond.person.nom}</a>
        </p>
      ) : null}
    </article>
  );
}

function Classique({ person }: { person: Philosophe }) {
  const corpus = getCorpus();
  const graph = toGraph(corpus.philosophes, corpus.liens, corpus.seances);
  const related = graph.links.filter((link) => link.de === person.id || link.vers === person.id);
  const ids = new Set<string>([person.id, ...related.flatMap((link) => [link.de, link.vers])]);
  const nodes = graph.nodes.filter((node) => ids.has(node.id));
  const lieux = formatLieux(person);
  return (
    <article className="wrap">
      <header className="hero">
        <p className="eyebrow">Lecture d’Onfray</p>
        <h1>{person.nom}</h1>
        {person.nomNormalise !== person.nom ? <p className="lede">{person.nomNormalise}</p> : null}
      </header>
      <div className="identity">
        <Portrait nom={person.nom} portrait={person.portrait} priority />
        <div>
          <p>{formatLife(person)}{lieux ? ` · ${lieux}` : ""}</p>
          <Apparitions kind="philosophe" id={person.id} />
          {person.ecole.length > 0 ? <p>{person.ecole.join(", ")}</p> : null}
          {person.variantes.length > 0 ? <p>Graphies : {person.variantes.join(", ")}.</p> : null}
          <p>Rôle dans le corpus : {person.roleCorpus}. Présence : {person.presenceCorpus.join(", ")}.</p>
          {person.wikidataUrl && person.wikidataQid ? <p><External href={person.wikidataUrl}>Wikidata {person.wikidataQid}</External></p> : null}
          {person.wikipediaUrl ? <p><External href={person.wikipediaUrl}>Wikipédia</External></p> : null}
        </div>
      </div>
      <section>
        <h2>Résumé selon les fiches</h2>
        {person.resume ? <p>{publicProse(person.resume)}</p> : null}
      </section>
      <section>
        <h2>Pensée selon Onfray</h2>
        {person.penseeSelonOnfray ? <p>{publicProse(person.penseeSelonOnfray)}</p> : null}
      </section>
      <section>
        <h2>Jugements d’Onfray</h2>
        {person.jugements ? <p>{publicProse(person.jugements)}</p> : null}
      </section>
      <section>
        <h2>Citations</h2>
        {person.citations.map((citation) => {
          const minutage = formatMinutage(citation.minutage);
          const secondes = formatSecondes(citation.secondes);
          const note = publicNote(citation.note);
          return (
            <figure className="quote" key={`${citation.seance}-${citation.texte.slice(0, 32)}`}>
              <blockquote>{citation.texte}</blockquote>
              <figcaption>
                {citation.corpus ? `${citation.corpus} · ` : ""}
                {citation.ordre != null ? `n° ${citation.ordre} · ` : ""}
                {citation.seance}
                {minutage ? ` · ${minutage}` : ""}
                {secondes ? ` (${secondes})` : ""}
                {note ? ` ${note}` : ""}
              </figcaption>
            </figure>
          );
        })}
      </section>
      <section>
        <h2>Séances</h2>
        <ul className="plain-list">
          {person.rolesParSeance.map((role) => (
            <li key={role.seanceId}>{role.role} · {role.corpus}{role.ordre != null ? ` · n° ${role.ordre}` : ""} · {role.titre}</li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Liens d’influence</h2>
        {related.length === 0 ? <p className="empty">Aucun lien depuis ou vers cette fiche.</p> : (
          <ForceGraph nodes={nodes} links={related} focusId={person.id} compact />
        )}
      </section>
    </article>
  );
}

export function anneeCourte(annee: number | null | undefined): string {
  if (annee == null) return "";
  return formatAnnee(annee);
}
