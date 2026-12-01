import type { TypologieLien } from "./types";

export interface TypologieStyle {
  id: TypologieLien;
  trait: string;
  dash: string | null;
  color: string;
}

export const TYPOLOGIES: readonly TypologieStyle[] = [
  {
    id: "Onfray explicite",
    trait: "trait plein",
    dash: null,
    color: "#0B6FA4",
  },
  {
    id: "Onfray implicite (suggéré)",
    trait: "trait tireté",
    dash: "8 6",
    color: "#A97808",
  },
  {
    id: "Historique externe",
    trait: "pointillés gris-brun",
    dash: "1.2 7",
    color: "#5E5348",
  },
];

export function typologieStyle(id: TypologieLien): TypologieStyle {
  const found = TYPOLOGIES.find((item) => item.id === id);
  if (!found) throw new Error(`Typologie inconnue : ${id}`);
  return found;
}
