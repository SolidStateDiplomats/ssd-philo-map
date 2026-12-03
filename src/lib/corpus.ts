import citationsFile from "../../data/citations.json";
import ideesFile from "../../data/idees.json";
import liensFile from "../../data/liens.json";
import liveSnapshot from "../../data/philo.json";
import { previewFromEnv, selectPublished } from "./publish";
import { assertValidCitations, assertValidIdees, assertValidLiens, assertValidSnapshot } from "./schema";
import type { CitationLongue, Idee, Lien, PhiloSnapshot, Philosophe, Seance } from "./types";

export interface Corpus {
  snapshot: PhiloSnapshot;
  preview: boolean;
  fixture: boolean;
  philosophes: Philosophe[];
  liens: Lien[];
  seances: Seance[];
  idees: Idee[];
  citations: CitationLongue[];
}

let cache: Corpus | null = null;

export function getCorpus(): Corpus {
  if (cache) return cache;
  const data = liveSnapshot as unknown;
  const idees = ideesFile as unknown;
  const citations = citationsFile as unknown;
  const liens = liensFile as unknown;
  assertValidSnapshot(data);
  assertValidIdees(idees);
  assertValidCitations(citations);
  assertValidLiens(liens);
  const preview = previewFromEnv(data.fixture);
  const published = selectPublished(data, preview, liens.liens);
  cache = {
    snapshot: data,
    preview,
    fixture: data.fixture === true,
    idees: idees.idees,
    citations: citations.citations,
    ...published,
  };
  return cache;
}

export function findPhilosophe(id: string): Philosophe | undefined {
  return getCorpus().philosophes.find((person) => person.id === id);
}

export function findIdee(slug: string): Idee | undefined {
  return getCorpus().idees.find((idee) => idee.slug === slug || idee.id === slug);
}
