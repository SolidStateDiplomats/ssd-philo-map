"use client";

import type { IdeeLien } from "@/lib/idees-liens";
import type { Idee, Maniere, PrecisionDate, RoleIdee, ValeurOnfray } from "@/lib/types";
import { maniereLabel, roleLabel, valeurLabel } from "@/lib/labels";
import { formatAnnee } from "@/lib/format";

export interface PorteurIdee {
  id: string;
  nom: string;
  annee: number | null;
  precision?: PrecisionDate;
  rang: number | null;
  positions: { ideeId: string; role: RoleIdee | null; maniere: Maniere | null; valeur: ValeurOnfray | null }[];
}
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import { useEffect, useMemo, useState } from "react";

interface Node extends SimulationNodeDatum {
  id: string;
  nom: string;
  n: number;
}

const STYLE = {
  parente: { dash: undefined as string | undefined, color: "var(--aegean)", label: "parente, trait plein" },
  voisine: { dash: "7 5", color: "var(--gold-deep)", label: "voisine, trait tireté" },
  "opposée": { dash: "1.5 6", color: "var(--stone-deep)", label: "opposée, pointillés" },
};

export function IdeaMap({
  idees,
  liens,
  philosophes,
}: {
  idees: Idee[];
  liens: IdeeLien[];
  philosophes: PorteurIdee[];
}) {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const [choisie, setChoisie] = useState(idees[0]?.id ?? "");
  const byId = useMemo(() => new Map(philosophes.map((person) => [person.id, person])), [philosophes]);

  useEffect(() => {
    const nodes: Node[] = idees.map((idee, index) => ({
      id: idee.id,
      nom: idee.nom,
      n: idee.philosopheIds?.length ?? 0,
      x: 80 + (index % 6) * 140,
      y: 80 + Math.floor(index / 6) * 110,
    }));
    const links = liens.map((lien) => ({ source: lien.de, target: lien.vers }));
    const sim = forceSimulation(nodes)
      .force("link", forceLink(links).id((node) => (node as Node).id).distance(120))
      .force("charge", forceManyBody().strength(-280))
      .force("x", forceX(460).strength(0.05))
      .force("y", forceY(280).strength(0.05))
      .force("collide", forceCollide(36));
    sim.on("tick", () => {
      setPositions(Object.fromEntries(nodes.map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }])));
    });
    return () => {
      sim.stop();
    };
  }, [idees, liens]);

  const idee = idees.find((item) => item.id === choisie);
  const gens = (idee?.philosopheIds ?? [])
    .map((id) => byId.get(id))
    .filter((person): person is PorteurIdee => Boolean(person))
    .sort((a, b) => (a.rang ?? a.annee ?? 0) - (b.rang ?? b.annee ?? 0));

  return (
    <div>
      <ul className="legend" aria-label="Types de liens entre idées">
        {(Object.keys(STYLE) as (keyof typeof STYLE)[]).map((kind) => (
          <li key={kind}>
            <svg className="swatch" viewBox="0 0 52 12" aria-hidden="true">
              <line x1="2" y1="6" x2="50" y2="6" stroke="currentColor" strokeWidth="2.4" strokeDasharray={STYLE[kind].dash} />
            </svg>
            {STYLE[kind].label}
          </li>
        ))}
      </ul>
      <div className="graph-frame">
        <svg className="graph-svg" viewBox="0 0 920 560" role="group" aria-label="Carte des idées">
          {liens.map((lien) => {
            const a = positions[lien.de];
            const b = positions[lien.vers];
            if (!a || !b) return null;
            const style = STYLE[lien.kind];
            return (
              <line
                key={lien.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={style.color}
                strokeWidth={2}
                strokeDasharray={style.dash}
              />
            );
          })}
          {idees.map((item) => {
            const at = positions[item.id];
            if (!at) return null;
            const radius = 16 + Math.min(item.philosopheIds?.length ?? 0, 6) * 3;
            return (
              <g key={item.id} transform={`translate(${at.x} ${at.y})`} onClick={() => setChoisie(item.id)} style={{ cursor: "pointer" }}>
                <circle r={radius} fill={choisie === item.id ? "var(--aegean)" : "var(--marble)"} stroke="var(--aegean)" strokeWidth={2} />
                <text y={radius + 14} textAnchor="middle" fontSize={12} fill="var(--ink)">{item.nom}</text>
              </g>
            );
          })}
        </svg>
      </div>
      {idee ? (
        <div className="panel">
          <h2><a href={`/idees/${idee.slug}`}>{idee.nom}</a></h2>
          <p>{idee.definition}</p>
          <ul className="plain-list">
            {gens.map((person) => {
              const position = person.positions?.find((item) => item.ideeId === idee.id);
              return (
                <li key={person.id}>
                  <a href={`/philosophe/${person.id}`}>{person.nom}</a>
                  {person.annee != null ? ` · ${formatAnnee(person.annee, person.precision)}` : ""}
                  {position ? ` · ${roleLabel(position.role)} · ${maniereLabel(position.maniere)} · ${valeurLabel(position.valeur)}` : ""}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
