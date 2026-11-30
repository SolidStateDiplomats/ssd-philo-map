export interface Searchable {
  id: string;
  nom: string;
  nomNormalise: string;
  variantes: string[];
  meta?: string;
}

/** Compare sans accents, apostrophes ni espaces : « L'Amétrie » et « La Mettrie ». */
export function fold(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/['’ʼ`]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

export function searchPhilosophers<T extends Searchable>(list: readonly T[], query: string): T[] {
  const needle = fold(query);
  if (!needle) return [];
  return list.filter((person) =>
    [person.nom, person.nomNormalise, ...person.variantes].some((field) => fold(field).includes(needle)),
  );
}

/** Variante qui a porté le résultat, si ce n'est pas le nom affiché. */
export function matchHint(person: Searchable, query: string): string | null {
  const needle = fold(query);
  if (!needle) return null;
  if (fold(person.nom).includes(needle) || fold(person.nomNormalise).includes(needle)) return null;
  return person.variantes.find((variant) => fold(variant).includes(needle)) ?? null;
}
