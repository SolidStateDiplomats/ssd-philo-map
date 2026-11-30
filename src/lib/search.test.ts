import assert from "node:assert/strict";
import test from "node:test";
import { fold, matchHint, searchPhilosophers } from "./search";

const entries = [
  {
    id: "la-mettrie",
    nom: "La Mettrie",
    nomNormalise: "Julien Offray de La Mettrie",
    variantes: ["L'Amétrie", "Offray", "Monsieur Machine"],
  },
  {
    id: "democrite",
    nom: "Démocrite",
    nomNormalise: "Démocrite",
    variantes: ["Democritus"],
  },
  {
    id: "leucippe",
    nom: "Leucippe",
    nomNormalise: "Leucippe",
    variantes: ["Le Cype"],
  },
];

test("retrouve La Mettrie par la graphie L'Amétrie, avec ou sans accents", () => {
  assert.equal(fold("L'Amétrie"), fold("L’Amétrie"));
  for (const query of ["L'Amétrie", "L’Amétrie", "lametrie", "Offray"]) {
    const hits = searchPhilosophers(entries, query);
    assert.deepEqual(hits.map((hit) => hit.id), ["la-mettrie"]);
  }
  assert.equal(matchHint(entries[0]!, "L'Amétrie"), "L'Amétrie");
  assert.equal(matchHint(entries[0]!, "La Mettrie"), null);
});

test("ignore les accents du nom canonique", () => {
  assert.deepEqual(searchPhilosophers(entries, "Democrite").map((hit) => hit.id), ["democrite"]);
  assert.deepEqual(searchPhilosophers(entries, "Le Cype").map((hit) => hit.id), ["leucippe"]);
  assert.equal(searchPhilosophers(entries, "   ").length, 0);
});
