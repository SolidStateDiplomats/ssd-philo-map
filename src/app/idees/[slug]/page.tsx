import { Apparitions } from "@/components/Apparitions";
import { findIdee, getCorpus } from "@/lib/corpus";
import { formatAnnee } from "@/lib/format";
import { maniereLabel, roleLabel, valeurLabel } from "@/lib/labels";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getCorpus().idees.map((idee) => ({ slug: idee.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const idee = findIdee(slug);
  return { title: idee?.nom ?? "Idée", description: idee?.definition.slice(0, 180) };
}

export default async function IdeePage({ params }: PageProps) {
  const { slug } = await params;
  const corpus = getCorpus();
  const idee = findIdee(slug);
  if (!idee) notFound();
  const parId = new Map(corpus.idees.map((item) => [item.id, item]));
  const gens = (idee.philosopheIds ?? [])
    .map((id) => corpus.philosophes.find((person) => person.id === id))
    .filter((person) => Boolean(person))
    .sort((a, b) => (a!.rangChronologique ?? a!.naissance?.annee ?? 0) - (b!.rangChronologique ?? b!.naissance?.annee ?? 0));
  const quotes = corpus.citations.filter((citation) => (citation.ideeIds ?? []).includes(idee.id));

  return (
    <article className="wrap">
      <header className="hero">
        <p className="eyebrow">Selon Onfray</p>
        <h1>{idee.nom}</h1>
        {idee.domaines && idee.domaines.length > 0 ? <p>{idee.domaines.join(", ")}</p> : null}
        {idee.premiereApparition != null ? <p>Première apparition : {formatAnnee(idee.premiereApparition)}</p> : null}
        <Apparitions kind="idee" id={idee.id} />
      </header>
      <section>
        <h2>Définition selon Onfray</h2>
        <p>{idee.definition}</p>
      </section>
      {idee.evolution ? (
        <section>
          <h2>Évolution</h2>
          <p>{idee.evolution}</p>
        </section>
      ) : null}
      <section>
        <h2>Parenté</h2>
        <p>
          {idee.parentId && parId.get(idee.parentId) ? <>Parente : <a href={`/idees/${parId.get(idee.parentId)!.slug}`}>{parId.get(idee.parentId)!.nom}</a>. </> : null}
          {(idee.voisinesIds ?? []).length > 0 ? <>Voisines : {(idee.voisinesIds ?? []).map((id) => parId.get(id)).filter(Boolean).map((item, index) => <span key={item!.id}>{index > 0 ? ", " : ""}<a href={`/idees/${item!.slug}`}>{item!.nom}</a></span>)}. </> : null}
          {(idee.opposeesIds ?? []).length > 0 ? <>Opposées : {(idee.opposeesIds ?? []).map((id) => parId.get(id)).filter(Boolean).map((item, index) => <span key={item!.id}>{index > 0 ? ", " : ""}<a href={`/idees/${item!.slug}`}>{item!.nom}</a></span>)}.</> : null}
        </p>
      </section>
      <section>
        <h2>Qui la traite</h2>
        <ul className="plain-list">
          {gens.map((person) => {
            const position = person!.positions?.find((item) => item.ideeId === idee.id);
            return (
              <li key={person!.id}>
                <a href={`/philosophe/${person!.id}`}>{person!.nom}</a>
                {person!.naissance ? ` · ${formatAnnee(person!.naissance.annee, person!.naissance.precision)}` : ""}
                {position ? ` · ${maniereLabel(position.maniere)} · ${roleLabel(position.role)} · ${valeurLabel(position.valeur)}` : ""}
                {position?.these ? ` — ${position.these}` : ""}
              </li>
            );
          })}
        </ul>
      </section>
      {quotes.length > 0 ? (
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
      ) : null}
    </article>
  );
}
