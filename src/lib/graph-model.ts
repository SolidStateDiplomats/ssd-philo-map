import { epoqueDe } from "./epoque";
import { formatMinutage, formatSecondes } from "./format";
import { primarySchool } from "./schools";
import type { Confiance, Corpus, Lien, Philosophe, Seance, TypologieLien } from "./types";

export interface GraphNodeModel {
  id: string;
  nom: string;
  href: string;
  ecole: string;
  ecoles: string[];
  color: string;
  encre: string;
  epoque: string;
  annee: number | null;
  corpus: Corpus[];
}

export interface GraphLinkModel {
  id: string;
  de: string;
  vers: string;
  typologie: TypologieLien;
  sousType: string[];
  marqueur?: string;
  confiance: Confiance;
  citation?: string;
  seanceTitre?: string;
  seanceUrl?: string;
  corpus?: Corpus;
  ordre?: number;
  volume?: number;
  minutage?: string;
  secondes?: string;
  sourceDuFait: string;
  commentaire?: string;
  formeAsr?: string;
}

export function toGraph(philosophes: Philosophe[], liens: Lien[], seances: Seance[]): {
  nodes: GraphNodeModel[];
  links: GraphLinkModel[];
} {
  const seanceById = new Map(seances.map((seance) => [seance.id, seance]));
  const nodes: GraphNodeModel[] = philosophes.map((person) => {
    const school = primarySchool(person.ecole);
    const epoque = epoqueDe(person.naissance?.annee ?? person.mort?.annee);
    return {
      id: person.id,
      nom: person.nom,
      href: `/philosophe/${person.id}`,
      ecole: school.name,
      ecoles: person.ecole.length > 0 ? person.ecole : ["sans courant"],
      color: epoque.accent,
      encre: epoque.encre,
      epoque: epoque.nom,
      annee: person.naissance?.annee ?? person.mort?.annee ?? null,
      corpus: person.presenceCorpus,
    };
  });
  const links: GraphLinkModel[] = liens.map((link) => {
    const ref = link.seanceContreHistoire ?? link.seanceEncyclopedie;
    const seance = ref?.id ? seanceById.get(ref.id) : undefined;
    const corpus: Corpus | undefined = link.seanceEncyclopedie
      ? "Brève encyclopédie"
      : link.seanceContreHistoire
        ? "Contre-Histoire"
        : undefined;
    return {
      id: link.id,
      de: link.de,
      vers: link.vers,
      typologie: link.typologie,
      sousType: link.sousType,
      marqueur: link.marqueur,
      confiance: link.confiance,
      citation: link.citation,
      seanceTitre: ref?.titre,
      seanceUrl: ref?.notionUrl,
      corpus,
      ordre: ref?.ordre,
      volume: ref?.volume ?? seance?.volume,
      minutage: formatMinutage(link.minutage) ?? undefined,
      secondes: formatSecondes(link.secondes) ?? undefined,
      sourceDuFait: link.sourcePrecision ? `${link.sourceDuFait} (${link.sourcePrecision})` : link.sourceDuFait,
      commentaire: link.commentaire,
      formeAsr: link.formeAsr,
    };
  });
  return { nodes, links };
}
