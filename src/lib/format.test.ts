import assert from "node:assert/strict";
import test from "node:test";
import { formatAnnee, formatLife, uncertaintyRadius } from "./format";
import { layoutTimeline } from "./timeline";

test("formate les années avant J.-C. et l'incertitude", () => {
  assert.equal(formatAnnee(-460, "décennie"), "v. 460 av. J.-C.");
  assert.equal(formatAnnee(1709, "jour"), "1709");
  assert.equal(formatAnnee(-342, "année"), "342 av. J.-C.");
  assert.equal(uncertaintyRadius("jour"), 0);
  assert.equal(uncertaintyRadius("décennie"), 5);
  assert.equal(uncertaintyRadius("siècle"), 50);
  assert.equal(
    formatLife({
      naissance: { annee: -460, precision: "décennie", libelle: "v. 460 av. J.-C." },
      mort: { annee: -360, precision: "décennie", libelle: "v. 360 av. J.-C." },
    }),
    "v. 460 av. J.-C. — v. 360 av. J.-C.",
  );
});

test("la frise réserve une barre aux précisions qui ne sont pas le jour", () => {
  const layout = layoutTimeline([
    {
      id: "democrite",
      nom: "Démocrite",
      href: "/philosophe/democrite",
      color: "#1b3a5a",
      birth: -460,
      birthPrecision: "décennie",
      death: -360,
      deathPrecision: "décennie",
    },
    {
      id: "la-mettrie",
      nom: "La Mettrie",
      href: "/philosophe/la-mettrie",
      color: "#a24b34",
      birth: 1709,
      birthPrecision: "jour",
      death: 1751,
      deathPrecision: "jour",
    },
  ]);
  assert.ok(layout);
  const democrite = layout.items.find((item) => item.id === "democrite");
  const lamettrie = layout.items.find((item) => item.id === "la-mettrie");
  assert.equal(democrite?.showWhisker, true);
  assert.equal(lamettrie?.showWhisker, false);
  assert.ok(democrite && democrite.whiskerX1 < democrite.x1);
  assert.ok(democrite.point < lamettrie!.point);
});
