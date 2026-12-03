"use client";

import { GeoMap, type CartePoint } from "@/components/GeoMap";
import { repereDe } from "@/lib/lieux";
import { useMemo, useState } from "react";

export interface CartePersonne {
  id: string;
  nom: string;
  periode: string | null;
  region: string | null;
  residences: string[];
}

export function CarteExplorer({ personnes }: { personnes: CartePersonne[] }) {
  const periodes = [...new Set(personnes.map((person) => person.periode).filter((item): item is string => Boolean(item)))];
  const [periode, setPeriode] = useState("toutes");
  const visibles = useMemo(
    () => personnes.filter((person) => periode === "toutes" || person.periode === periode),
    [personnes, periode],
  );

  const { points, paths } = useMemo(() => {
    const groups = new Map<string, CartePoint>();
    for (const person of visibles) {
      const repere = repereDe(person.region);
      if (!repere) continue;
      const current = groups.get(repere.id) ?? {
        id: repere.id,
        lat: repere.lat,
        lon: repere.lon,
        label: person.region ?? repere.label,
        note: repere.note,
        philosophes: [],
      };
      current.philosophes.push({
        id: person.id,
        nom: person.nom,
        periode: person.periode,
        region: person.region,
        residences: person.residences,
      });
      groups.set(repere.id, current);
    }
    const traces = visibles.map((person) => ({
      id: person.id,
      nom: person.nom,
      points: person.residences
        .map((residence) => {
          const repere = repereDe(residence);
          return repere ? { lat: repere.lat, lon: repere.lon, label: residence } : null;
        })
        .filter((point): point is { lat: number; lon: number; label: string } => Boolean(point)),
    }));
    return { points: [...groups.values()], paths: traces };
  }, [visibles]);

  return (
    <>
      <label className="check">
        Période
        <select value={periode} onChange={(event) => setPeriode(event.target.value)}>
          <option value="toutes">Toutes</option>
          {periodes.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </label>
      <GeoMap points={points} paths={paths} />
    </>
  );
}
