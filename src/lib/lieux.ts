/**
 * Repères indicatifs, version 1.
 * Le snapshot n’a pas de coordonnées. Ces points servent seulement à placer
 * les dix fiches refondues ; le libellé affiché reste celui des données.
 */
export const LIEUX_VERSION = 1;

export interface Repere {
  id: string;
  /** Fragment cherché dans la région ou la résidence. */
  cle: string;
  label: string;
  lat: number;
  lon: number;
  note: string;
}

export const REPERES: readonly Repere[] = [
  { id: "abdere", cle: "Abdère", label: "Abdère", lat: 40.933, lon: 24.979, note: "Repère indicatif de la cité." },
  { id: "thrace", cle: "Thrace", label: "Thrace", lat: 40.933, lon: 24.979, note: "Repère indicatif : Abdère, en Thrace." },
  { id: "athenes", cle: "Athènes", label: "Athènes", lat: 37.984, lon: 23.728, note: "Repère indicatif de la cité." },
  { id: "attique", cle: "Attique", label: "Attique", lat: 37.984, lon: 23.728, note: "Repère indicatif : Athènes." },
  { id: "egee", cle: "Égée", label: "mer Égée", lat: 38.4, lon: 25.4, note: "Repère indicatif au milieu de la mer, pas un port précis." },
  { id: "samos", cle: "Samos", label: "Samos", lat: 37.754, lon: 26.977, note: "Repère indicatif de l’île." },
  { id: "mytilene", cle: "Mytilène", label: "Mytilène", lat: 39.11, lon: 26.555, note: "Repère indicatif." },
  { id: "lampsaque", cle: "Lampsaque", label: "Lampsaque", lat: 40.345, lon: 26.681, note: "Repère indicatif (Lâpseki)." },
  { id: "sicile", cle: "Sicile", label: "Syracuse", lat: 37.075, lon: 15.287, note: "Repère indicatif du voyage en Sicile." },
  { id: "rome", cle: "Rome", label: "Rome", lat: 41.893, lon: 12.496, note: "Repère indicatif." },
  { id: "romain", cle: "Monde romain", label: "Rome", lat: 41.893, lon: 12.496, note: "Repère indicatif de l’Empire, placé à Rome." },
  { id: "cordoue", cle: "Corduba", label: "Cordoue", lat: 37.889, lon: -4.779, note: "Repère indicatif." },
  { id: "corse", cle: "Corse", label: "Corse", lat: 41.919, lon: 8.739, note: "Repère indicatif de l’exil." },
  { id: "thagaste", cle: "Thagaste", label: "Thagaste", lat: 36.286, lon: 7.951, note: "Repère indicatif (Souk Ahras)." },
  { id: "carthage", cle: "Carthage", label: "Carthage", lat: 36.853, lon: 10.323, note: "Repère indicatif." },
  { id: "milan", cle: "Milan", label: "Milan", lat: 45.464, lon: 9.19, note: "Repère indicatif." },
  { id: "hippone", cle: "Hippone", label: "Hippone", lat: 36.9, lon: 7.766, note: "Repère indicatif (Annaba)." },
  { id: "afrique", cle: "Afrique du Nord", label: "Hippone", lat: 36.9, lon: 7.766, note: "Repère indicatif de l’Afrique du Nord antique, placé à Hippone." },
  { id: "saint-malo", cle: "Saint-Malo", label: "Saint-Malo", lat: 48.649, lon: -2.026, note: "Repère indicatif." },
  { id: "coutances", cle: "Coutances", label: "Coutances", lat: 49.045, lon: -1.445, note: "Repère indicatif." },
  { id: "paris", cle: "Paris", label: "Paris", lat: 48.857, lon: 2.352, note: "Repère indicatif." },
  { id: "rennes", cle: "Rennes", label: "Rennes", lat: 48.117, lon: -1.678, note: "Repère indicatif." },
  { id: "leyde", cle: "Leyde", label: "Leyde", lat: 52.16, lon: 4.498, note: "Repère indicatif." },
  { id: "potsdam", cle: "Potsdam", label: "Potsdam", lat: 52.391, lon: 13.064, note: "Repère indicatif." },
  { id: "berlin", cle: "Berlin", label: "Berlin", lat: 52.52, lon: 13.405, note: "Repère indicatif." },
  { id: "treves", cle: "Trèves", label: "Trèves", lat: 49.76, lon: 6.644, note: "Repère indicatif." },
  { id: "bonn", cle: "Bonn", label: "Bonn", lat: 50.737, lon: 7.098, note: "Repère indicatif." },
  { id: "bruxelles", cle: "Bruxelles", label: "Bruxelles", lat: 50.847, lon: 4.352, note: "Repère indicatif." },
  { id: "londres", cle: "Londres", label: "Londres", lat: 51.507, lon: -0.128, note: "Repère indicatif." },
  { id: "rocken", cle: "Röcken", label: "Röcken", lat: 51.167, lon: 12.117, note: "Repère indicatif." },
  { id: "naumbourg", cle: "Naumbourg", label: "Naumbourg", lat: 51.152, lon: 11.81, note: "Repère indicatif." },
  { id: "schulpforte", cle: "Schulpforte", label: "Schulpforte", lat: 51.143, lon: 11.753, note: "Repère indicatif." },
  { id: "leipzig", cle: "Leipzig", label: "Leipzig", lat: 51.34, lon: 12.375, note: "Repère indicatif." },
  { id: "bale", cle: "Bâle", label: "Bâle", lat: 47.56, lon: 7.589, note: "Repère indicatif." },
  { id: "weimar", cle: "Weimar", label: "Weimar", lat: 50.979, lon: 11.33, note: "Repère indicatif." },
  { id: "vienne", cle: "Vienne", label: "Vienne", lat: 48.208, lon: 16.373, note: "Repère indicatif." },
  { id: "pribor", cle: "Příbor", label: "Příbor", lat: 49.641, lon: 18.145, note: "Repère indicatif." },
  { id: "sejours", cle: "Sils-Maria", label: "Sils-Maria", lat: 46.428, lon: 9.766, note: "Repère indicatif d’un séjour nommé parmi plusieurs." },
  { id: "france-lumieres", cle: "France des Lumières", label: "France", lat: 48.857, lon: 2.352, note: "Repère indicatif de la France des Lumières, placé à Paris." },
  { id: "europe-lumieres", cle: "Europe des Lumières", label: "France", lat: 48.649, lon: -2.026, note: "Repère indicatif, placé à Saint-Malo pour cette fiche." },
  { id: "germanique", cle: "Europe germanique", label: "Europe germanique", lat: 51.152, lon: 11.81, note: "Repère indicatif, placé à Naumbourg." },
  { id: "centrale", cle: "Europe centrale", label: "Europe centrale", lat: 48.208, lon: 16.373, note: "Repère indicatif, placé à Vienne." },
  { id: "europe", cle: "Europe", label: "Europe", lat: 51.0, lon: 6.5, note: "Repère indicatif au centre de l’aire citée, pas une capitale unique." },
];

export function repereDe(texte: string | null | undefined): Repere | undefined {
  if (!texte) return undefined;
  const tries = REPERES.filter((repere) => texte.includes(repere.cle));
  tries.sort((a, b) => b.cle.length - a.cle.length);
  return tries[0];
}
