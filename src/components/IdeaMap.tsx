"use client";

import type { IdeeLien } from "@/lib/idees-liens";
import type { Idee, Maniere, PrecisionDate, RoleIdee, ValeurOnfray } from "@/lib/types";
import { maniereLabel, roleLabel, valeurLabel } from "@/lib/labels";
import { formatAnnee } from "@/lib/format";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type SimulationNodeDatum,
} from "d3-force";
import { useMemo, useState } from "react";

export interface PorteurIdee {
  id: string;
  nom: string;
  annee: number | null;
  precision?: PrecisionDate;
  rang: number | null;
  positions: {
    ideeId: string;
    role: RoleIdee | null;
    maniere: Maniere | null;
    valeur: ValeurOnfray | null;
    these: string | null;
  }[];
}

interface Node extends SimulationNodeDatum {
  id: string;
  nom: string;
  n: number;
}

interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}

const STYLE = {
  parente: { dash: undefined as string | undefined, color: "var(--aegean)", label: "parente, trait plein" },
  voisine: { dash: "7 5", color: "var(--gold-deep)", label: "voisine, trait tireté" },
  "opposée": { dash: "1.5 6", color: "var(--stone-deep)", label: "opposée, pointillés" },
};

function radiusOf(count: number): number {
  return 16 + Math.min(count, 6) * 3;
}

function halfLabel(nom: string): number {
  return Math.max(42, nom.length * 3.45);
}

function layoutIdees(idees: Idee[], liens: IdeeLien[]): {
  positions: Record<string, { x: number; y: number }>;
  labelDy: Record<string, number>;
  frame: Frame;
} {
  const nodes: Node[] = idees.map((idee, index) => ({
    id: idee.id,
    nom: idee.nom,
    n: idee.philosopheIds?.length ?? 0,
    x: 90 + (index % 6) * 170,
    y: 80 + Math.floor(index / 6) * 130,
  }));
  const links = liens
    .filter((lien) => nodes.some((node) => node.id === lien.de) && nodes.some((node) => node.id === lien.vers))
    .map((lien) => ({ source: lien.de, target: lien.vers }));
  const simulation = forceSimulation(nodes)
    .force("link", forceLink(links).id((node) => (node as Node).id).distance(168))
    .force("charge", forceManyBody().strength(-460))
    .force("x", forceX(560).strength(0.045))
    .force("y", forceY(400).strength(0.045))
    .force("collide", forceCollide<Node>().radius((node) => halfLabel(node.nom) * 0.72 + radiusOf(node.n)).iterations(3))
    .stop();
  for (let step = 0; step < 360; step += 1) simulation.tick();

  const labelDy: Record<string, number> = Object.fromEntries(nodes.map((node) => [node.id, 0]));
  for (let pass = 0; pass < 80; pass += 1) {
    let moved = false;
    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const ax = a.x ?? 0;
        const ay = a.y ?? 0;
        const bx = b.x ?? 0;
        const by = b.y ?? 0;
        const aTop = ay + radiusOf(a.n) + 6 + labelDy[a.id];
        const bTop = by + radiusOf(b.n) + 6 + labelDy[b.id];
        const overlapX = Math.min(ax + halfLabel(a.nom), bx + halfLabel(b.nom)) - Math.max(ax - halfLabel(a.nom), bx - halfLabel(b.nom));
        const overlapY = Math.min(aTop + 16, bTop + 16) - Math.max(aTop, bTop);
        if (overlapX <= 2 || overlapY <= 2) continue;
        moved = true;
        if (overlapX < overlapY + 8) {
          const push = overlapX / 2 + 6;
          const dir = ax <= bx ? -1 : 1;
          a.x = ax + dir * push;
          b.x = bx - dir * push;
        } else if (ay <= by) {
          labelDy[b.id] += overlapY + 3;
        } else {
          labelDy[a.id] += overlapY + 3;
        }
      }
    }
    if (!moved) break;
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const node of nodes) {
    const x = node.x ?? 0;
    const y = node.y ?? 0;
    const radius = radiusOf(node.n);
    minX = Math.min(minX, x - halfLabel(node.nom));
    maxX = Math.max(maxX, x + halfLabel(node.nom));
    minY = Math.min(minY, y - radius - 8);
    maxY = Math.max(maxY, y + radius + 22 + labelDy[node.id]);
  }
  const pad = 28;
  return {
    positions: Object.fromEntries(nodes.map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }])),
    labelDy,
    frame: {
      x: minX - pad,
      y: minY - pad,
      w: Math.max(640, maxX - minX + pad * 2),
      h: Math.max(420, maxY - minY + pad * 2),
    },
  };
}

export function IdeaMap({
  idees,
  liens,
  philosophes,
}: {
  idees: Idee[];
  liens: IdeeLien[];
  philosophes: PorteurIdee[];
}) {
  const laid = useMemo(() => layoutIdees(idees, liens), [idees, liens]);
  const { positions, labelDy, frame } = laid;
  const [choisie, setChoisie] = useState(idees[0]?.id ?? "");
  const byId = useMemo(() => new Map(philosophes.map((person) => [person.id, person])), [philosophes]);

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
        <svg className="graph-svg" viewBox={`${frame.x} ${frame.y} ${frame.w} ${frame.h}`} role="group" aria-label="Carte des idées">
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
            const radius = radiusOf(item.philosopheIds?.length ?? 0);
            const selected = choisie === item.id;
            return (
              <g
                key={item.id}
                transform={`translate(${at.x} ${at.y})`}
                onClick={() => setChoisie(item.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setChoisie(item.id);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-pressed={selected}
                aria-label={item.nom}
                style={{ cursor: "pointer" }}
              >
                <circle r={radius} fill={selected ? "var(--aegean)" : "var(--marble)"} stroke="var(--aegean)" strokeWidth={2} />
                <text
                  y={radius + 16 + (labelDy[item.id] ?? 0)}
                  textAnchor="middle"
                  fontSize={12}
                  fill="var(--ink)"
                  stroke="var(--marble)"
                  strokeWidth={4}
                  paintOrder="stroke"
                >
                  {item.nom}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {idee ? (
        <section className="panel" aria-live="polite">
          <h2><a href={`/idees/${idee.slug}`}>{idee.nom}</a></h2>
          <p>{idee.definition}</p>
          <h3>Qui la traite, et comment</h3>
          {gens.length === 0 ? <p>Aucun philosophe de ces pages ne la traite.</p> : (
            <ul className="plain-list">
              {gens.map((person) => {
                const position = person.positions?.find((item) => item.ideeId === idee.id);
                return (
                  <li key={person.id}>
                    <a href={`/philosophe/${person.id}`}>{person.nom}</a>
                    {person.annee != null ? ` · ${formatAnnee(person.annee, person.precision)}` : ""}
                    {position ? ` · ${roleLabel(position.role)} · ${maniereLabel(position.maniere)} · ${valeurLabel(position.valeur)}` : ""}
                    {position?.these ? <span className="meta"> — {position.these}</span> : null}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : null}
    </div>
  );
}
