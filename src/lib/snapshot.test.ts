import assert from "node:assert/strict";
import test from "node:test";
import snapshot from "../../data/philo.json";
import { selectPublished } from "./publish";
import { assertValidSnapshot } from "./schema";

test("l'instantané Notion publié n'est pas une fixture", () => {
  assertValidSnapshot(snapshot);
  assert.equal(snapshot.fixture, false);
  const published = selectPublished(snapshot, false);
  assert.equal(published.philosophes.length, 33);
  assert.equal(published.liens.length, 34);
  assert.equal(published.seances.length, 166);
  assert.ok(published.philosophes.every((person) => person.statut === "Validé" && !person.portrait));
  assert.ok(published.liens.every((link) => link.statut === "Validé"));
  const types = new Set(published.liens.map((link) => link.typologie));
  assert.equal(types.size, 3);
  const democrite = published.philosophes.find((person) => person.id === "democrite");
  assert.equal(democrite?.naissance?.annee, -460);
  assert.equal(democrite?.mort?.annee, -370);
});
