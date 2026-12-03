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

export interface CarteChemin {
  id: string;
  nom: string;
  points: { lat: number; lon: number; label: string }[];
}

type LeafletNS = typeof import("leaflet");
type Selection = { personneId: string | null; lieuId: string | null; parcours: boolean };

function paintPaths(
  leaflet: LeafletNS,
  group: import("leaflet").LayerGroup,
  markers: import("leaflet").CircleMarker[],
  points: CartePoint[],
  paths: CarteChemin[],
  selection: Selection,
) {
  group.clearLayers();
  const { personneId: person, lieuId: lieu, parcours: visible } = selection;
  if (!visible && !person) return;
  const ids = new Set(
    person
      ? [person]
      : (points.find((point) => point.id === lieu)?.philosophes.map((item) => item.id) ?? []),
  );
  for (const path of paths) {
    if (!ids.has(path.id) || path.points.length < 2) continue;
    const line = leaflet.polyline(
      path.points.map((point) => [point.lat, point.lon] as [number, number]),
      {
        color: "#8a6a32",
        weight: person ? 3 : 2,
        opacity: person ? 0.9 : 0.45,
      },
    );
    line.bindTooltip(path.nom);
    group.addLayer(line);
  }
  for (const marker of markers) marker.bringToFront();
}

export function GeoMap({ points, paths }: { points: CartePoint[]; paths: CarteChemin[] }) {
  const host = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<LeafletNS | null>(null);
  const pathsLayer = useRef<import("leaflet").LayerGroup | null>(null);
  const markersRef = useRef<import("leaflet").CircleMarker[]>([]);
  const selectionRef = useRef<Selection>({ personneId: null, lieuId: null, parcours: false });
  const [lieuId, setLieuId] = useState<string | null>(points[0]?.id ?? null);
  const [personneId, setPersonneId] = useState<string | null>(null);
  const [parcours, setParcours] = useState(false);
  const signature = points.map((point) => point.id).join("|");
  const [generation, setGeneration] = useState(signature);
  if (generation !== signature) {
    setGeneration(signature);
    setLieuId(points[0]?.id ?? null);
    setPersonneId(null);
    setParcours(false);
  }

  useEffect(() => {
    selectionRef.current = { personneId, lieuId, parcours };
    const leaflet = leafletRef.current;
    const group = pathsLayer.current;
    if (!leaflet || !group) return;
    paintPaths(leaflet, group, markersRef.current, points, paths, selectionRef.current);
  }, [personneId, lieuId, parcours, points, paths]);

  useEffect(() => {
    const node = host.current;
    if (!node) return;
    let cancelled = false;
    let map: { remove: () => void } | undefined;
    (async () => {
      const leaflet = await import("leaflet");
      if (cancelled || !node) return;
      const carte = leaflet.map(node, { scrollWheelZoom: false });
      map = carte;
      leafletRef.current = leaflet;
      leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 12,
      }).addTo(carte);
      const group = leaflet.layerGroup().addTo(carte);
      pathsLayer.current = group;
      const marks: [number, number][] = [];
      const markers: import("leaflet").CircleMarker[] = [];
      for (const point of points) {
        marks.push([point.lat, point.lon]);
        const marker = leaflet.circleMarker([point.lat, point.lon], {
          radius: 12 + Math.min(point.philosophes.length, 3) * 2,
          color: "#1b3a5a",
          fillColor: "#c4654a",
          fillOpacity: 0.92,
          weight: 2,
        }).addTo(carte);
        marker.bindTooltip(point.label);
        marker.on("click", () => {
          const next = { personneId: null, lieuId: point.id, parcours: true };
          selectionRef.current = next;
          setLieuId(point.id);
          setPersonneId(null);
          setParcours(true);
          const ready = leafletRef.current;
          const group = pathsLayer.current;
          if (ready && group) paintPaths(ready, group, markers, points, paths, next);
        });
        markers.push(marker);
      }
      markersRef.current = markers;
      paintPaths(leaflet, group, markers, points, paths, selectionRef.current);
      if (marks.length > 0) carte.fitBounds(marks, { padding: [28, 28] });
      else carte.setView([42, 12], 4);
    })();
    return () => {
      cancelled = true;
      map?.remove();
      leafletRef.current = null;
      pathsLayer.current = null;
      markersRef.current = [];
    };
  }, [points, paths]);

  const courant = points.find((point) => point.id === lieuId) ?? null;
  const choisi = paths.find((path) => path.id === personneId) ?? null;

  return (
    <div className="map-layout">
      <div ref={host} className="map-frame" role="region" aria-label="Carte des régions" />
      <aside className="panel">
        {courant ? (
          <>
            <h2>{courant.label}</h2>
            <p className="meta">{courant.note}</p>
            {parcours && !personneId ? <p>Parcours des philosophes de ce lieu.</p> : null}
            {choisi ? <p>Parcours de {choisi.nom}.</p> : null}
            <ul className="plain-list">
              {courant.philosophes.map((person) => {
                const trace = paths.find((path) => path.id === person.id);
                const traçable = (trace?.points.length ?? 0) > 1;
                return (
                  <li key={person.id}>
                    <a href={`/philosophe/${person.id}`}>{person.nom}</a>
                    {person.periode ? ` · ${person.periode}` : ""}
                    {traçable ? (
                      <>
                        {" "}
                        <button
                          type="button"
                          className="text-button"
                          aria-pressed={personneId === person.id}
                          onClick={() => {
                            setPersonneId(person.id);
                            setParcours(true);
                          }}
                        >
                          Voir le parcours
                        </button>
                      </>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p>Choisissez un lieu.</p>
        )}
      </aside>
    </div>
  );
}
