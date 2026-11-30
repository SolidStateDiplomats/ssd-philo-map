import fixture from "../data/philo.fixture.json";
import snapshot from "../data/philo.json";
import { assertValidSnapshot } from "../src/lib/schema";

for (const [name, data] of [
  ["data/philo.json", snapshot],
  ["data/philo.fixture.json", fixture],
] as const) {
  assertValidSnapshot(data);
  const types = new Set(data.liens.map((link) => link.typologie));
  if (types.size < 3) {
    throw new Error(`${name} doit contenir les trois typologies de liens.`);
  }
  console.log(
    `${name} valide (${data.philosophes.length} philosophes, ${data.liens.length} liens, ${data.seances.length} séances, fixture=${String(data.fixture)}).`,
  );
}
if (snapshot.fixture !== false) {
  throw new Error("data/philo.json est l'instantané Notion : fixture doit être false.");
}
