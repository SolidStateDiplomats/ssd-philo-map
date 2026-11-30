import liveSnapshot from "../../data/philo.json";
import fixtureSnapshot from "../../data/philo.fixture.json";
import { previewFromEnv, selectPublished } from "./publish";
import { assertValidSnapshot } from "./schema";
import type { Lien, PhiloSnapshot, Philosophe, Seance } from "./types";

export interface Corpus {
  snapshot: PhiloSnapshot;
  preview: boolean;
  fixture: boolean;
  philosophes: Philosophe[];
  liens: Lien[];
  seances: Seance[];
}

let cache: Corpus | null = null;

function sourceSnapshot(): unknown {
  return process.env.PHILO_FIXTURE === "1" ? fixtureSnapshot : liveSnapshot;
}

export function getCorpus(): Corpus {
  if (cache) return cache;
  const data = sourceSnapshot();
  assertValidSnapshot(data);
  const preview = previewFromEnv(data.fixture);
  const published = selectPublished(data, preview);
  cache = {
    snapshot: data,
    preview,
    fixture: data.fixture === true,
    ...published,
  };
  return cache;
}

export function findPhilosophe(id: string): Philosophe | undefined {
  return getCorpus().philosophes.find((person) => person.id === id);
}
