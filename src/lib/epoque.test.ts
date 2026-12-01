import assert from "node:assert/strict";
import test from "node:test";
import snapshot from "../../data/philo.json";
import { epoqueDe } from "./epoque";

test("les bornes séparent Grèce, Rome, Renaissance, Lumières, XIXe et XXe", () => {
  assert.equal(epoqueDe(-460).id, "grece");
  assert.equal(epoqueDe(-342).id, "grece");
  assert.equal(epoqueDe(-94).id, "rome");
  assert.equal(epoqueDe(354).id, "rome");
  assert.equal(epoqueDe(800).id, "moyen-age");
  assert.equal(epoqueDe(1533).id, "renaissance");
  assert.equal(epoqueDe(1596).id, "lumieres");
  assert.equal(epoqueDe(1788).id, "lumieres");
  assert.equal(epoqueDe(1844).id, "xixe");
  assert.equal(epoqueDe(1897).id, "xixe");
  assert.equal(epoqueDe(1905).id, "xxe");
  assert.equal(epoqueDe(null).id, "non-datee");
});

test("Démocrite, Descartes et Nietzsche n'ont pas la même époque", () => {
  const year = (id: string) => snapshot.philosophes.find((person) => person.id === id)?.naissance?.annee;
  const ids = [epoqueDe(year("democrite")).id, epoqueDe(year("descartes")).id, epoqueDe(year("nietzsche")).id];
  assert.deepEqual(ids, ["grece", "lumieres", "xixe"]);
});
