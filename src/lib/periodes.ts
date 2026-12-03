/** Bandes chronologiques de la frise. Elles décrivent le temps, pas un jugement. */
export interface BandePeriode {
  id: string;
  nom: string;
  from: number;
  to: number;
}

export const BANDES_FRISE: readonly BandePeriode[] = [
  { id: "grecque", nom: "Antiquité grecque", from: -800, to: -323 },
  { id: "hellenistique", nom: "Antiquité hellénistique", from: -323, to: -31 },
  { id: "romaine", nom: "Antiquité romaine", from: -31, to: 284 },
  { id: "tardive", nom: "Antiquité tardive", from: 284, to: 500 },
  { id: "moyen-age", nom: "Moyen Âge", from: 500, to: 1400 },
  { id: "renaissance", nom: "Renaissance", from: 1400, to: 1600 },
  { id: "xviie", nom: "XVIIe siècle", from: 1600, to: 1715 },
  { id: "lumieres", nom: "Lumières", from: 1715, to: 1800 },
  { id: "xixe", nom: "XIXe siècle", from: 1800, to: 1900 },
  { id: "xxe", nom: "XXe siècle", from: 1900, to: 2100 },
];
