import assert from "node:assert/strict";
import test from "node:test";
import snapshot from "../../data/philo.fixture.json";
import { selectPublished } from "./publish";
import { assertValidSnapshot } from "./schema";
import { searchPhilosophers } from "./search";

test("la fixture respecte le contrat et montre les trois styles", () => {
  assertValidSnapshot(snapshot);
  const preview = selectPublished(snapshot, true);
  for (const id of ["democrite", "epicure", "la-mettrie", "nietzsche"]) {
    assert.ok(preview.philosophes.some((person) => person.id === id));
  }
  const types = new Set(preview.liens.map((link) => link.typologie));
  assert.equal(types.size, 3);
  const pair = preview.liens.filter((link) => link.de === "democrite" && link.vers === "epicure");
  assert.equal(pair.length, 2);
  const same = preview.liens.filter((link) => link.de === "epicure" && link.vers === "la-mettrie");
  assert.equal(same.length, 2);
  assert.equal(selectPublished(snapshot, false).philosophes.length, 0);
  assert.equal(searchPhilosophers(preview.philosophes, "L'Amétrie")[0]?.id, "la-mettrie");
});
