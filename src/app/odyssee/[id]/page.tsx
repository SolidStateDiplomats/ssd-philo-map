import { Segments } from "@/components/odyssee/Segments";
import { FilVoyage } from "@/components/odyssee/FilVoyage";
import { MemoireScene } from "@/components/odyssee/MemoireScene";
import { PortesFlottantes } from "@/components/odyssee/PortesFlottantes";
import { Reveal } from "@/components/odyssee/Reveal";
import { SceneHero } from "@/components/odyssee/SceneHero";
import { getCorpus } from "@/lib/corpus";
import { findScene, paletteVars, scenePourPage, scenesPubliees, voixDe, type Scene } from "@/lib/scenes";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../odyssee.css";

interface PageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return scenesPubliees().map((scene) => ({ id: scene.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const scene = findScene(id);
  return {
    title: scene ? `Scène ${scene.numero} — ${scene.titre}` : "Scène",
    description: scene?.accroche.slice(0, 180),
  };
}

export default async function ScenePage({ params }: PageProps) {
  const { id } = await params;
  const scene = findScene(id);
  if (!scene) notFound();
  const fil = scenesPubliees();
  const index = fil.findIndex((item) => item.id === scene.id);
  const corpus = getCorpus();
  const parId = new Map(corpus.philosophes.map((person) => [person.id, person.nom]));
  const idees = new Map(corpus.idees.map((idee) => [idee.id, idee]));
  const portes = scene.blocs.find((bloc) => bloc.type === "portes");

  return (
    <article className="odyssee" data-voix={voixDe(scene.ordre)} data-mode={scene.palette.mode} style={paletteVars(scene)}>
      <MemoireScene id={scene.id} numero={scene.numero} titre={scene.titre} />
      <SceneHero scene={scenePourPage(scene)} />
      <div className="odyssee-corps">
        <div className="lecture">
          {scene.blocs.map((bloc, index) => {
            if (bloc.type === "portes") return null;
            if (bloc.type === "intertitre") {
              return (
                <Reveal key={index}>
                  <h2>{bloc.texte}</h2>
                </Reveal>
              );
            }
            if (bloc.type === "citation") {
              return (
                <Reveal key={index}>
                  <blockquote className="citation-onfray">
                    {bloc.paragraphes.map((paragraphe, numero) => (
                      <p key={numero}>{paragraphe}</p>
                    ))}
                  </blockquote>
                </Reveal>
              );
            }
            return (
              <Reveal key={index}>
                <p>
                  <Segments segments={bloc.segments} />
                </p>
              </Reveal>
            );
          })}
        </div>
        <section className="personnages" aria-label="Personnages de la scène">
          <h2>Personnages</h2>
          <ul>
            {scene.philosophesPhares.map((idPersonne) => {
              const nom = parId.get(idPersonne);
              if (!nom) return null;
              return <Personnage key={idPersonne} nom={nom} href={`/philosophe/${idPersonne}`} />;
            })}
            {scene.autresPhilosophes.filter((person) => person.phare).map((person) => (
              <Personnage key={person.libelle} nom={person.libelle} href={person.cliquable && person.id ? `/philosophe/${person.id}` : undefined} />
            ))}
          </ul>
        </section>
        <Reveal>
          <section className="question-finale">
            <h2>Et maintenant</h2>
            <p>
              <Segments segments={scene.questionSegments} />
            </p>
          </section>
        </Reveal>
        <section className="portes-fin" id="ecart">
          <h2>S’écarter du fil</h2>
          <ListePortes scene={scene} portes={portes} idees={idees} noms={parId} />
        </section>
      </div>
      <PortesFlottantes>
        <ListePortes scene={scene} portes={portes} idees={idees} noms={parId} />
      </PortesFlottantes>
      <FilVoyage scene={scene} precedent={fil[index - 1]} suivant={fil[index + 1]} />
    </article>
  );
}

function Personnage({ nom, href }: { nom: string; href?: string }) {
  const initiales = nom
    .split(/[\s'-]+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const corps = (
    <>
      <span className="embleme" aria-hidden="true">{initiales}</span>
      <span>{nom}</span>
    </>
  );
  return (
    <li>
      {href ? <Link className="personnage" href={href}>{corps}</Link> : <span className="personnage personnage-ferme">{corps}</span>}
    </li>
  );
}

function ListePortes({
  scene,
  portes,
  idees,
  noms,
}: {
  scene: Scene;
  portes: Extract<Scene["blocs"][number], { type: "portes" }> | undefined;
  idees: Map<string, { id: string; slug: string; nom: string }>;
  noms: Map<string, string>;
}) {
  return (
    <>
      {portes ? (
        <ul className="pistes">
          {portes.pistes.map((piste) => (
            <li key={piste.texte.slice(0, 40)}>
              <p>
                <Segments segments={piste.segments} />
              </p>
              <p className="piste-liens">
                {piste.ideeIds.map((id) => {
                  const idee = idees.get(id);
                  if (!idee) return null;
                  return (
                    <Link key={id} href={`/idees/${idee.slug}`}>
                      {idee.nom}
                    </Link>
                  );
                })}
                {piste.philosopheIds.map((id) => (
                  <Link key={id} href={`/philosophe/${id}`}>
                    {noms.get(id) ?? id}
                  </Link>
                ))}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="piste-liens">
        {scene.idees.map((idee) => {
          const fiche = idee.id ? idees.get(idee.id) : undefined;
          if (idee.cliquable && fiche) {
            return (
              <Link key={idee.libelle} href={`/idees/${fiche.slug}`}>
                {fiche.nom}
              </Link>
            );
          }
          return (
            <span key={idee.libelle} className="nom-ferme">
              {idee.libelle}
            </span>
          );
        })}
        <Link href="/frise">{scene.epoque.libelle}</Link>
        <Link href="/carte">{scene.region.lieu}</Link>
      </p>
    </>
  );
}
