import type { CSSProperties } from "react";

/**
 * Périodes visuelles, d’après l’année de naissance (sinon l’année de mort).
 * Année historique : négative avant J.-C.
 *
 * La modernité commence en 1580, afin que Descartes (1596) soit avec les
 * Lumières et Montaigne (1533) avec la Renaissance. L’hellénisme et Rome
 * commencent en −300, après Épicure.
 */

export interface Epoque {
  id: string;
  nom: string;
  /** Année de début, incluse. */
  from: number;
  /** Année de fin, exclue. */
  to: number;
  /** Texte et titres : contraste AA sur le blanc chaux. */
  encre: string;
  /** Filets, traits de vie, liserés. */
  accent: string;
  /** Second ton, décoratif ou étiquette. */
  second: string;
  /** Lavis clair des bandes et du haut des cartes. */
  lavis: string;
  /** Second arrêt du dégradé de médaillon. */
  lavisFort: string;
  note: string;
}

export const EPOQUES: readonly Epoque[] = [
  {
    id: "grece",
    nom: "Antiquité grecque",
    from: -4000,
    to: -300,
    encre: "#0A4E78",
    accent: "#0B6FA4",
    second: "#2F5D3A",
    lavis: "#F3E3C0",
    lavisFort: "#D5EFEA",
    note: "Égée, criques, sable, olivier et pin",
  },
  {
    id: "rome",
    nom: "Antiquité romaine et hellénistique",
    from: -300,
    to: 500,
    encre: "#7A1F3D",
    accent: "#B8321F",
    second: "#5A3B24",
    lavis: "#F8E7C4",
    lavisFort: "#F0D0A4",
    note: "Pourpre de toge, arène, blé et terre",
  },
  {
    id: "moyen-age",
    nom: "Moyen Âge",
    from: 500,
    to: 1400,
    encre: "#1E4D7B",
    accent: "#1E4D7B",
    second: "#6A5340",
    lavis: "#E7E0D4",
    lavisFort: "#D4CBBC",
    note: "Bleu de vitrail et pierre",
  },
  {
    id: "renaissance",
    nom: "Renaissance",
    from: 1400,
    to: 1580,
    encre: "#8C3A22",
    accent: "#C4622D",
    second: "#8A5A12",
    lavis: "#F6E2CF",
    lavisFort: "#E8C4A4",
    note: "Terracotta et ocre",
  },
  {
    id: "lumieres",
    nom: "Modernité et Lumières",
    from: 1580,
    to: 1800,
    encre: "#14283F",
    accent: "#8F6410",
    second: "#0B6FA4",
    lavis: "#F4EBD4",
    lavisFort: "#E4D3A4",
    note: "Bleu nuit et or",
  },
  {
    id: "xixe",
    nom: "XIXe siècle",
    from: 1800,
    to: 1900,
    encre: "#1C2330",
    accent: "#B42318",
    second: "#1C2330",
    lavis: "#F6E6E2",
    lavisFort: "#E8C8C2",
    note: "Encre et vermillon",
  },
  {
    id: "xxe",
    nom: "XXe siècle",
    from: 1900,
    to: 2200,
    encre: "#243056",
    accent: "#9C2F2A",
    second: "#243056",
    lavis: "#F3E4E0",
    lavisFort: "#E4C9C4",
    note: "Indigo et carmin",
  },
];

export const EPOQUE_NON_DATEE: Epoque = {
  id: "non-datee",
  nom: "Époque non datée",
  from: 0,
  to: 0,
  encre: "#5A3B24",
  accent: "#6B5E52",
  second: "#5A3B24",
  lavis: "#EFE8DC",
  lavisFort: "#E0D5C6",
  note: "Terre, faute de date",
};

export function epoqueDe(annee: number | null | undefined): Epoque {
  if (annee == null || Number.isNaN(annee)) return EPOQUE_NON_DATEE;
  return EPOQUES.find((epoque) => annee >= epoque.from && annee < epoque.to) ?? EPOQUE_NON_DATEE;
}

export function epoqueVars(epoque: Epoque): CSSProperties {
  return {
    "--ep-encre": epoque.encre,
    "--ep-accent": epoque.accent,
    "--ep-second": epoque.second,
    "--ep-lavis": epoque.lavis,
    "--ep-lavis-fort": epoque.lavisFort,
  } as CSSProperties;
}
