import assert from "node:assert/strict";
import test from "node:test";
import { getCorpus } from "./corpus";
import { FIL_TOTAL, getScenes } from "./scenes";

test("les scènes publiées ne renvoient pas vers une fiche absente", () => {
  const doc = getScenes();
  assert.equal(doc.schemaVersion, "1.2.0");
  assert.equal(doc.scenes.length, 5);
  assert.ok(doc.scenes.some((scene) => scene.id === "scene-004" && scene.ordre === 4));
  const scene5 = doc.scenes.find((scene) => scene.id === "scene-005");
  assert.ok(scene5 && scene5.ordre === 5);
  assert.deepEqual(scene5.philosophesPhares, ["protagoras", "platon", "antiphon"]);
  assert.ok(doc.scenes.length < FIL_TOTAL);
  const gens = new Set(getCorpus().philosophes.map((person) => person.id));
  const idees = new Set(getCorpus().idees.map((idee) => idee.id));
  for (const scene of doc.scenes) {
    assert.equal(scene.image.alt.length > 0, true);
    for (const id of scene.philosophesPhares) assert.ok(gens.has(id));
    for (const person of scene.autresPhilosophes) {
      assert.equal(person.cliquable, Boolean(person.id));
      if (person.id) assert.ok(gens.has(person.id));
    }
    for (const idee of scene.idees) {
      assert.equal(idee.cliquable, Boolean(idee.id));
      if (idee.id) assert.ok(idees.has(idee.id));
    }
  }
  assert.ok(doc.index.philosophes.democrite.includes("scene-001"));
  assert.ok(doc.index.idees.atomisme.includes("scene-003"));
});
