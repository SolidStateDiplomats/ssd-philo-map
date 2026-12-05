import assert from "node:assert/strict";
import test from "node:test";
import snapshot from "../../data/philo.json";
import liens from "../../data/liens.json";
import { selectPublished } from "./publish";
import { assertValidSnapshot } from "./schema";
import type { Lien } from "./types";

test("l'instantané publié n'est pas une fixture", () => {
  assertValidSnapshot(snapshot);
  assert.equal(snapshot.fixture, false);
  assert.equal(snapshot.schemaVersion, "1.1.0");
  const published = selectPublished(snapshot, false, liens.liens as Lien[]);
  assert.equal(published.philosophes.length, 50);
  assert.equal(published.philosophes.filter((person) => person.refondu).length, 10);
  assert.equal(published.liens.length, 43);
  for (const id of ["leucippe", "pierre-hadot", "clement-d-alexandrie", "heraclite", "pythagore", "diogene-laerce", "parmenide", "aristippe-de-cyrene", "antiphon", "protagoras", "sextus-empiricus", "tertullien", "john-stuart-mill", "diogene-de-sinope", "epictete", "prodicos-de-ceos"]) {
    assert.ok(published.philosophes.some((person) => person.id === id));
  }
  assert.equal(published.liens.some((link) => link.de === "leucippe" && link.vers === "epicure"), false);
  assert.ok(published.liens.some((link) => link.de === "leucippe" && link.vers === "democrite"));
  assert.ok(published.philosophes.every((person) => person.statut === "Validé"));
  const types = new Set(published.liens.map((link) => link.typologie));
  assert.equal(types.size, 3);
  const democrite = published.philosophes.find((person) => person.id === "democrite");
  assert.equal(democrite?.naissance?.annee, -460);
  assert.equal(democrite?.refondu, true);
});
