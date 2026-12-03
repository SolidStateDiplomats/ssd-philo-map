import assert from "node:assert/strict";
import test from "node:test";
import snapshot from "../../data/philo.fixture.json";
import { selectPublished } from "./publish";
import { searchPhilosophers } from "./search";
import type { PhiloSnapshot } from "./types";

test("la fixture legacy 1.0.0 montre encore les trois styles", () => {
  assert.equal(snapshot.schemaVersion, "1.0.0");
  const legacy = snapshot as unknown as PhiloSnapshot;
  const preview = selectPublished(legacy, true);
  for (const id of ["democrite", "epicure", "la-mettrie", "nietzsche"]) {
    assert.ok(preview.philosophes.some((person) => person.id === id));
  }
  const types = new Set(preview.liens.map((link) => link.typologie));
  assert.equal(types.size, 3);
  const pair = preview.liens.filter((link) => link.de === "democrite" && link.vers === "epicure");
  assert.equal(pair.length, 2);
  const same = preview.liens.filter((link) => link.de === "epicure" && link.vers === "la-mettrie");
  assert.equal(same.length, 2);
  assert.equal(selectPublished(legacy, false).philosophes.length, 0);
  assert.equal(searchPhilosophers(preview.philosophes, "L'Amétrie")[0]?.id, "la-mettrie");
});
