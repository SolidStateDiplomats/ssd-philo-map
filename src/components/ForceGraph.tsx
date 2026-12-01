"use client";

import type { GraphLinkModel, GraphNodeModel } from "@/lib/graph-model";
import { TYPOLOGIES, typologieStyle } from "@/lib/typologie";
import type { Confiance, Corpus, TypologieLien } from "@/lib/types";
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from "d3-force";
import { useEffect, useId, useMemo, useRef, useState } from "react";

interface SimNode extends SimulationNodeDatum {
  id: string;
  annee: number | null;
}

interface SimLink extends SimulationLinkDatum<SimNode> {
  id: string;
}

const WIDTH = 1000;
const HEIGHT = 640;

function frameOf(
  positions: Record<string, { x: number; y: number }>,
  ids: string[],
): { x: number; y: number; w: number; h: number } {
  const points = ids.map((id) => positions[id]).filter((point): point is { x: number; y: number } => Boolean(point));
  if (points.length === 0) return { x: 0, y: 0, w: WIDTH, h: 420 };
  const minX = Math.min(...points.map((point) => point.x)) - 86;
  const maxX = Math.max(...points.map((point) => point.x)) + 86;
  const minY = Math.min(...points.map((point) => point.y)) - 48;
  const maxY = Math.max(...points.map((point) => point.y)) + 72;
  return {
    x: minX,
    y: minY,
    w: Math.max(280, maxX - minX),
    h: Math.max(200, maxY - minY),
  };
}
const CORPORA: Corpus[] = ["Contre-Histoire", "Brève encyclopédie"];
const CONFIANCES: Confiance[] = ["haute", "moyenne", "basse"];

function markerKey(id: TypologieLien): string {
  if (id === "Onfray explicite") return "explicite";
  if (id === "Onfray implicite (suggéré)") return "implicite";
  return "historique";
}

function initialPositions(nodes: GraphNodeModel[]): Record<string, { x: number; y: number }> {
  const years = nodes.map((node) => node.annee).filter((year): year is number => year != null);
  const min = years.length > 0 ? Math.min(...years) : 0;
  const max = years.length > 0 ? Math.max(...years) : 1;
  const span = Math.max(1, max - min);
  return Object.fromEntries(
    nodes.map((node, index) => {
      const x = node.annee == null ? WIDTH / 2 : 90 + ((node.annee - min) / span) * (WIDTH - 180);
      const y = 120 + (index % 6) * 80;
      return [node.id, { x, y }];
    }),
  );
}

function clientToSvg(svg: SVGSVGElement, clientX: number, clientY: number): { x: number; y: number } {
  const point = svg.createSVGPoint();
  point.x = clientX;
  point.y = clientY;
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

function curve(x1: number, y1: number, x2: number, y2: number, offset: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const trim = 36;
  const sx = x1 + ux * trim;
  const sy = y1 + uy * trim;
  const ex = x2 - ux * (trim + 6);
  const ey = y2 - uy * (trim + 6);
  const mx = (sx + ex) / 2;
  const my = (sy + ey) / 2;
  const cx = mx - uy * offset;
  const cy = my + ux * offset;
  return `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
}

export function ForceGraph({
  nodes,
  links,
  focusId,
  compact = false,
}: {
  nodes: GraphNodeModel[];
  links: GraphLinkModel[];
  focusId?: string;
  compact?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null);
  const simNodesRef = useRef<SimNode[]>([]);
  const suppressClick = useRef(false);
  const dragRef = useRef<{ id: string; moved: boolean } | null>(null);
  const uid = useId().replace(/:/g, "");
  const schools = useMemo(() => [...new Set(nodes.flatMap((node) => node.ecoles))].sort((a, b) => a.localeCompare(b, "fr")), [nodes]);
  const [typesOn, setTypesOn] = useState<Record<TypologieLien, boolean>>({
    "Onfray explicite": true,
    "Onfray implicite (suggéré)": true,
    "Historique externe": true,
  });
  const [corpusOn, setCorpusOn] = useState<Record<Corpus, boolean>>({
    "Contre-Histoire": true,
    "Brève encyclopédie": true,
  });
  const [confianceOn, setConfianceOn] = useState<Record<Confiance, boolean>>({
    haute: true,
    moyenne: true,
    basse: true,
  });
  const [schoolsOn, setSchoolsOn] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(schools.map((school) => [school, true])),
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [positions, setPositions] = useState(() => initialPositions(nodes));
  const [viewLock, setViewLock] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  const visibleNodes = nodes.filter((node) => {
    if (compact) return true;
    const schoolOk = node.ecoles.some((school) => schoolsOn[school] !== false);
    const corpusOk = node.corpus.some((corpus) => corpusOn[corpus]);
    return schoolOk && corpusOk;
  });
  const visibleIds = new Set(visibleNodes.map((node) => node.id));
  const visibleLinks = links.filter((link) => {
    if (!visibleIds.has(link.de) || !visibleIds.has(link.vers)) return false;
    if (!typesOn[link.typologie] || !confianceOn[link.confiance]) return false;
    if (!compact && link.corpus && !corpusOn[link.corpus]) return false;
    return true;
  });
  const structureKey = `${visibleNodes.map((node) => node.id).join(",")}|${visibleLinks.map((link) => link.id).join(",")}`;

  useEffect(() => {
    const start = initialPositions(visibleNodes);
    const simNodes: SimNode[] = visibleNodes.map((node) => ({
      id: node.id,
      annee: node.annee,
      x: start[node.id]?.x ?? WIDTH / 2,
      y: start[node.id]?.y ?? HEIGHT / 2,
    }));
    const simLinks: SimLink[] = visibleLinks.map((link) => ({
      id: link.id,
      source: link.de,
      target: link.vers,
    }));
    simNodesRef.current = simNodes;
    const years = simNodes.map((node) => node.annee).filter((year): year is number => year != null);
    const min = years.length > 0 ? Math.min(...years) : 0;
    const max = years.length > 0 ? Math.max(...years) : 1;
    const span = Math.max(1, max - min);
    const simulation = forceSimulation(simNodes)
      .force("link", forceLink<SimNode, SimLink>(simLinks).id((node) => node.id).distance(compact ? 210 : 200).strength(0.28))
      .force("charge", forceManyBody().strength(compact ? -420 : -380))
      .force("x", forceX<SimNode>((node) => (node.annee == null ? WIDTH / 2 : 90 + ((node.annee - min) / span) * (WIDTH - 180))).strength(0.22))
      .force("y", forceY(HEIGHT / 2).strength(0.04))
      .force("collide", forceCollide(64));
    simRef.current = simulation;
    const publish = () => {
      setPositions(Object.fromEntries(simNodes.map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }])));
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      for (let step = 0; step < 280; step += 1) simulation.tick();
      simulation.stop();
      publish();
      return () => {
        simulation.stop();
      };
    }
    simulation.on("tick", publish);
    return () => {
      simulation.stop();
    };
    // La clé résume les nœuds et les liens visibles. Les tableaux sont recalculés à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [structureKey, compact]);

  const groups = new Map<string, GraphLinkModel[]>();
  for (const link of visibleLinks) {
    const key = [link.de, link.vers].sort().join("|");
    const list = groups.get(key) ?? [];
    list.push(link);
    groups.set(key, list);
  }
  const selectedLink = visibleLinks.find((link) => link.id === selected) ?? null;
  const liveView = frameOf(positions, visibleNodes.map((node) => node.id));
  const view = viewLock ?? liveView;

  function name(id: string): string {
    return nodes.find((node) => node.id === id)?.nom ?? id;
  }

  return (
    <div>
      <div className="filters">
        <fieldset>
          <legend>Typologie et légende</legend>
          {TYPOLOGIES.map((style) => (
            <label key={style.id} className="check">
              <input
                type="checkbox"
                checked={typesOn[style.id]}
                onChange={() => setTypesOn((current) => ({ ...current, [style.id]: !current[style.id] }))}
              />
              <svg className="swatch" viewBox="0 0 52 12" aria-hidden="true">
                <line
                  x1="2"
                  y1="6"
                  x2="50"
                  y2="6"
                  stroke={style.color}
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeDasharray={style.dash ?? undefined}
                />
              </svg>
              <span>{style.id}</span>
              <span className="trait">{style.trait}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Confiance du lien</legend>
          {CONFIANCES.map((level) => (
            <label key={level} className="check">
              <input
                type="checkbox"
                checked={confianceOn[level]}
                onChange={() => setConfianceOn((current) => ({ ...current, [level]: !current[level] }))}
              />
              {level}
            </label>
          ))}
        </fieldset>
        {compact ? null : (
          <>
            <fieldset>
              <legend>Courant</legend>
              {schools.map((school) => (
                <label key={school} className="check">
                  <input
                    type="checkbox"
                    checked={schoolsOn[school] !== false}
                    onChange={() => setSchoolsOn((current) => ({ ...current, [school]: current[school] === false }))}
                  />
                  {school}
                </label>
              ))}
            </fieldset>
            <fieldset>
              <legend>Corpus</legend>
              {CORPORA.map((corpus) => (
                <label key={corpus} className="check">
                  <input
                    type="checkbox"
                    checked={corpusOn[corpus]}
                    onChange={() => setCorpusOn((current) => ({ ...current, [corpus]: !current[corpus] }))}
                  />
                  {corpus}
                </label>
              ))}
            </fieldset>
          </>
        )}
      </div>
      <ul className="legend" aria-label="Époques des pastilles">
        {[...new Map(nodes.map((node) => [node.epoque, node.color])).entries()].map(([nom, color]) => (
          <li key={nom}>
            <span className="era-dot" style={{ background: color }} />
            {nom}
          </li>
        ))}
      </ul>
      <p className="meta">
        La flèche suit le sens De → Vers. Deux liens du même couple restent distincts. La couleur du trait suit sa typologie, pas l’époque. Faites glisser un nom ; cliquez un trait pour la citation.
      </p>
      <div className={compact ? "" : "graph-layout"}>
        <div className="graph-frame">
          <svg
            ref={svgRef}
            className="graph-svg"
            viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
            role="group"
            aria-label="Graphe des influences"
            onPointerMove={(event) => {
              const drag = dragRef.current;
              const svg = svgRef.current;
              if (!drag || !svg) return;
              const point = clientToSvg(svg, event.clientX, event.clientY);
              const node = simNodesRef.current.find((item) => item.id === drag.id);
              if (!node || node.x == null || node.y == null) return;
              if (Math.hypot(point.x - node.x, point.y - node.y) > 3) drag.moved = true;
              node.fx = point.x;
              node.fy = point.y;
              simRef.current?.alpha(0.3).restart();
            }}
            onPointerUp={() => {
              const drag = dragRef.current;
              dragRef.current = null;
              setViewLock(null);
              if (drag?.moved) suppressClick.current = true;
              const node = drag ? simNodesRef.current.find((item) => item.id === drag.id) : undefined;
              if (node) {
                node.fx = null;
                node.fy = null;
              }
            }}
          >
            <defs>
              {TYPOLOGIES.map((style) => (
                <marker
                  key={style.id}
                  id={`${uid}-${markerKey(style.id)}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={style.color} />
                </marker>
              ))}
            </defs>
            {visibleLinks.map((link) => {
              const source = positions[link.de];
              const target = positions[link.vers];
              if (!source || !target) return null;
              const group = groups.get([link.de, link.vers].sort().join("|")) ?? [link];
              const index = group.findIndex((item) => item.id === link.id);
              const offset = (index - (group.length - 1) / 2) * 54;
              const path = curve(source.x, source.y, target.x, target.y, offset);
              const style = typologieStyle(link.typologie);
              const dim = selected != null && selected !== link.id;
              return (
                <g key={link.id}>
                  <path className="edge-hit" d={path} />
                  <path
                    className={dim ? "edge is-dim" : selected === link.id ? "edge is-selected" : "edge"}
                    d={path}
                    stroke={style.color}
                    strokeLinecap="round"
                    strokeDasharray={style.dash ?? undefined}
                    markerEnd={`url(#${uid}-${markerKey(link.typologie)})`}
                  />
                  <path
                    d={path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={16}
                    role="button"
                    tabIndex={0}
                    aria-pressed={selected === link.id}
                    aria-label={`${name(link.de)} vers ${name(link.vers)}, ${link.typologie}`}
                    onClick={() => setSelected(link.id)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        setSelected(link.id);
                      }
                    }}
                  />
                </g>
              );
            })}
            {visibleNodes.map((node) => {
              const position = positions[node.id];
              if (!position) return null;
              const initial = node.nom.slice(0, 1).toLocaleUpperCase("fr");
              return (
                <g key={node.id} className={node.id === focusId ? "node is-focus" : "node"} transform={`translate(${position.x} ${position.y})`}>
                <a
                  href={node.href}
                  aria-label={node.nom}
                  onPointerDown={(event) => {
                    setViewLock(frameOf(positions, visibleNodes.map((item) => item.id)));
                    dragRef.current = { id: node.id, moved: false };
                    const current = simNodesRef.current.find((item) => item.id === node.id);
                    if (current) {
                      current.fx = current.x;
                      current.fy = current.y;
                    }
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }}
                  onClick={(event) => {
                    if (suppressClick.current) {
                      event.preventDefault();
                      suppressClick.current = false;
                    }
                  }}
                >
                  <circle r="24" fill="#FBF8F1" stroke={node.color} />
                  <text className="node-initial" textAnchor="middle" y="6" fill={node.encre}>{initial}</text>
                  <rect x={-node.nom.length * 3.6} y="30" width={node.nom.length * 7.2} height="16" fill="#fbf8f2" />
                  <text className="node-label" textAnchor="middle" y="42">{node.nom}</text>
                </a>
                </g>
              );
            })}
          </svg>
        </div>
        <aside className="panel edge-card" aria-live="polite">
          {selectedLink ? (
            <>
              <h3>{name(selectedLink.de)} → {name(selectedLink.vers)}</h3>
              <p>
                <strong>{selectedLink.typologie}</strong> · {typologieStyle(selectedLink.typologie).trait}
                {selectedLink.sousType.length > 0 ? ` · ${selectedLink.sousType.join(", ")}` : ""}
              </p>
              <p>Confiance du lien : {selectedLink.confiance}</p>
              {selectedLink.marqueur ? <p>Marqueur : « {selectedLink.marqueur} »</p> : null}
              {selectedLink.citation ? <blockquote>{selectedLink.citation}</blockquote> : <p>Pas de citation de cours : source externe.</p>}
              {selectedLink.formeAsr ? <p className="meta">Forme ASR : « {selectedLink.formeAsr} »</p> : null}
              {selectedLink.seanceTitre ? (
                <p>
                  {selectedLink.corpus ?? "Séance"}
                  {selectedLink.ordre != null ? ` · ordre ${selectedLink.ordre}` : ""}
                  {selectedLink.volume != null ? ` · vol. ${selectedLink.volume}` : ""}
                  {" · "}
                  {selectedLink.seanceTitre}
                  {selectedLink.seanceUrl ? (
                    <>
                      {" "}
                      <a href={selectedLink.seanceUrl} target="_blank" rel="noopener noreferrer">
                        Notion<span className="sr-only"> (s’ouvre dans un nouvel onglet)</span>
                      </a>
                    </>
                  ) : null}
                </p>
              ) : null}
              {selectedLink.minutage ? <p>Horloge du cours : {selectedLink.minutage}{selectedLink.secondes ? ` (${selectedLink.secondes})` : ""}. Pas de fichier audio sur ce site.</p> : null}
              <p>Source du fait : {selectedLink.sourceDuFait}</p>
              {selectedLink.commentaire ? <p>{selectedLink.commentaire}</p> : null}
              <p>
                <a href={`/philosophe/${selectedLink.de}`}>{name(selectedLink.de)}</a>
                {" · "}
                <a href={`/philosophe/${selectedLink.vers}`}>{name(selectedLink.vers)}</a>
              </p>
            </>
          ) : (
            <p>Choisissez un trait pour la citation courte, la séance, le minutage et la confiance. Les trois styles ne sont jamais fusionnés.</p>
          )}
        </aside>
      </div>
      <h2>Liste des liens</h2>
      {visibleLinks.length === 0 ? <p className="empty">Aucun lien pour ces filtres.</p> : null}
      <ul className="link-list">
        {visibleLinks.map((link) => (
          <li key={link.id}>
            <button type="button" aria-pressed={selected === link.id} onClick={() => setSelected(link.id)}>
              <span>{name(link.de)} → {name(link.vers)}</span>
              <span>{link.typologie} · {typologieStyle(link.typologie).trait}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
