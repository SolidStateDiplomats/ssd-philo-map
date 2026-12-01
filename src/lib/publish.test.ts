import assert from "node:assert/strict";
import test from "node:test";
import { assertIntegrity } from "./integrity";
import { previewFromEnv, selectPublished } from "./publish";
import type { Lien, PhiloSnapshot, Philosophe, Statut } from "./types";

function person(id: string, statut: Statut): Philosophe {
  return {
    id,
    nom: id,
    nomNormalise: id,
    variantes: [],
    ecole: [],
    statut,
    confiance: "haute",
    roleCorpus: "à classer",
    presenceCorpus: ["Contre-Histoire"],
    resume: "",
    penseeSelonOnfray: "",
    jugements: "",
    citations: [],
    rolesParSeance: [],
    incertitudes: "",
  };
}

function link(partial: Pick<Lien, "id" | "de" | "vers" | "statut" | "typologie">): Lien {
  return {
    sousType: ["autre"],
    confiance: "moyenne",
    sourceDuFait: partial.typologie === "Historique externe" ? "Wikidata" : "fiche Onfray",
    citation: partial.typologie === "Historique externe" ? undefined : "citation courte",
    commentaire: partial.typologie === "Historique externe" ? "source externe" : undefined,
    seanceContreHistoire:
      partial.typologie === "Historique externe" ? undefined : { titre: "Séance", id: "ch-1" },
    ...partial,
  };
}

function snapshot(philosophes: Philosophe[], liens: Lien[]): PhiloSnapshot {
  return {
    schemaVersion: "1.0.0",
    generatedFrom: "test",
    generatedAt: "2026-11-30T00:00:00Z",
    philosophes,
    liens,
    seances: [{ id: "ch-1", titre: "Séance", corpus: "Contre-Histoire" }],
  };
}

test("ne publie que les fiches Validé et les liens dont les deux bouts le sont", () => {
  const data = snapshot(
    [person("a", "Validé"), person("b", "À revoir"), person("c", "Validé")],
    [
      link({ id: "ok", de: "a", vers: "c", statut: "Validé", typologie: "Onfray explicite" }),
      link({ id: "bout", de: "a", vers: "b", statut: "Validé", typologie: "Onfray explicite" }),
      link({ id: "statut", de: "a", vers: "c", statut: "À revoir", typologie: "Historique externe" }),
    ],
  );
  const published = selectPublished(data, false);
  assert.deepEqual(published.philosophes.map((item) => item.id), ["a", "c"]);
  assert.deepEqual(published.liens.map((item) => item.id), ["ok"]);
});

test("l'aperçu conserve deux liens distincts du même couple", () => {
  const data = snapshot(
    [person("a", "À revoir"), person("b", "À revoir")],
    [
      link({ id: "implicite", de: "a", vers: "b", statut: "À revoir", typologie: "Onfray implicite (suggéré)" }),
      link({ id: "externe", de: "a", vers: "b", statut: "À revoir", typologie: "Historique externe" }),
    ],
  );
  const published = selectPublished(data, true);
  assert.equal(published.liens.length, 2);
  assert.equal(selectPublished(data, false).philosophes.length, 0);
});

test("PREVIEW_ALL prime sur la fixture", () => {
  assert.equal(previewFromEnv(true, undefined), true);
  assert.equal(previewFromEnv(true, "0"), false);
  assert.equal(previewFromEnv(false, undefined), false);
  assert.equal(previewFromEnv(false, "1"), true);
});

test("un lien Onfray sans citation est refusé", () => {
  const data = snapshot(
    [person("a", "À revoir"), person("b", "À revoir")],
    [link({ id: "nu", de: "a", vers: "b", statut: "À revoir", typologie: "Onfray explicite" })],
  );
  const broken = data.liens?.[0];
  assert.ok(broken);
  delete broken.citation;
  assert.throws(() => assertIntegrity(data), /citation/);
});
