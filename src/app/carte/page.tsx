"use client";

import { GeoMap, type CartePoint } from "@/components/GeoMap";
import { getCorpus } from "@/lib/corpus";
import { repereDe } from "@/lib/lieux";
import { useMemo, useState } from "react";

export default function CartePage() {
  const corpus = getCorpus();
  const refondus = corpus.philosophes.filter((person) => person.refondu);
  const periodes = [...new Set(refondus.map((person) => person.periode).filter((item): item is string => Boolean(item)))];
  const [periode, setPeriode] = useState("toutes");
  const visibles = refondus.filter((person) => periode === "toutes" || person.periode === periode);

  const { points, paths } = useMemo(() => {
    const groups = new Map<string, CartePoint>();
    for (const person of visibles) {
      const repere = repereDe(person.regionPrincipale);
      if (!repere) continue;
      const current = groups.get(repere.id) ?? {
        id: repere.id,
        lat: repere.lat,
        lon: repere.lon,
        label: person.regionPrincipale ?? repere.label,
        note: repere.note,
        philosophes: [],
      };
      current.philosophes.push({
        id: person.id,
        nom: person.nom,
        periode: person.periode ?? null,
        region: person.regionPrincipale ?? null,
        residences: person.residences ?? [],
      });
      groups.set(repere.id, current);
    }
    const traces = visibles.map((person) => ({
      id: person.id,
      nom: person.nom,
      points: (person.residences ?? [])
        .map((residence) => {
          const repere = repereDe(residence);
          return repere ? { lat: repere.lat, lon: repere.lon, label: residence } : null;
        })
        .filter((point): point is { lat: number; lon: number; label: string } => Boolean(point)),
    }));
    return { points: [...groups.values()], paths: traces };
  }, [visibles]);

  return (
    <div className="wrap-wide">
      <header className="hero">
        <p className="eyebrow">Personnes dans l’espace</p>
        <h1>Carte</h1>
        <p className="lede">
          Les dix fiches pourvues d’une région sont placées par un repère indicatif.
          Le snapshot ne contient pas de coordonnées : le point situe une aire, pas une adresse.
          Les résidences, quand elles sont plusieurs, forment un chemin dans l’ordre donné.
        </p>
      </header>
      <label className="check">
        Période
        <select value={periode} onChange={(event) => setPeriode(event.target.value)}>
          <option value="toutes">Toutes</option>
          {periodes.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <GeoMap points={points} paths={paths} />
    </div>
  );
}
