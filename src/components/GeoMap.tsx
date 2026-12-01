"use client";

import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

export interface CartePhilosophe {
  id: string;
  nom: string;
  periode: string | null;
  region: string | null;
  residences: string[];
}

export interface CartePoint {
  id: string;
  lat: number;
  lon: number;
  label: string;
  note: string;
  philosophes: CartePhilosophe[];
}

export function GeoMap({ points, paths }: { points: CartePoint[]; paths: { id: string; nom: string; points: { lat: number; lon: number; label: string }[] }[] }) {
  const host = useRef<HTMLDivElement>(null);
  const [choisi, setChoisi] = useState<string | null>(points[0]?.id ?? null);
  const courant = points.find((point) => point.id === choisi) ?? null;

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let cancelled = false;
    let map: { remove: () => void } | undefined;
    (async () => {
      const L = await import("leaflet");
      if (cancelled || !node) return;
      const carte = L.map(node, { scrollWheelZoom: false });
      map = carte;
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 12,
      }).addTo(carte);
      const marks: [number, number][] = [];
      for (const point of points) {
        marks.push([point.lat, point.lon]);
        const marker = L.circleMarker([point.lat, point.lon], {
          radius: 8 + Math.min(point.philosophes.length, 4),
          color: "#1b3a5a",
          fillColor: "#c4654a",
          fillOpacity: 0.9,
          weight: 2,
        }).addTo(carte);
        marker.bindTooltip(point.label);
        marker.on("click", () => setChoisi(point.id));
      }
      for (const path of paths) {
        if (path.points.length < 2) continue;
        L.polyline(path.points.map((point) => [point.lat, point.lon] as [number, number]), {
          color: "#8a6a32",
          weight: 2,
          opacity: 0.7,
        }).addTo(carte);
      }
      if (marks.length > 0) carte.fitBounds(marks, { padding: [28, 28] });
      else carte.setView([42, 12], 4);
    })();
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, [points, paths]);

  return (
    <div className="map-layout">
      <div ref={host} className="map-frame" role="region" aria-label="Carte des régions" />
      <aside className="panel">
        {courant ? (
          <>
            <h2>{courant.label}</h2>
            <p className="meta">{courant.note}</p>
            <ul className="plain-list">
              {courant.philosophes.map((person) => (
                <li key={person.id}>
                  <a href={`/philosophe/${person.id}`}>{person.nom}</a>
                  {person.periode ? ` · ${person.periode}` : ""}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>Choisissez un lieu.</p>
        )}
      </aside>
    </div>
  );
}
