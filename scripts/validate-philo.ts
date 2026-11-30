import snapshot from "../data/philo.json";
import { assertValidSnapshot } from "../src/lib/schema";

assertValidSnapshot(snapshot);
const data = snapshot;
const types = new Set(data.liens.map((link) => link.typologie));
if (data.fixture === true && types.size < 3) {
  throw new Error("La fixture doit contenir les trois typologies de liens.");
}
console.log(
  `data/philo.json valide (${data.philosophes.length} philosophes, ${data.liens.length} liens, ${data.seances.length} séances).`,
);
