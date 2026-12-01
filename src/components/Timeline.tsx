"use client";

import { layoutTimeline, type TimelineInput } from "@/lib/timeline";
import type { Confiance, Corpus } from "@/lib/types";
import { useRef, useState } from "react";

export interface TimelinePerson extends TimelineInput {
  ecoles: string[];
  periode: string | null;
  region: string | null;
  vie: string;
  lieux: string | null;
  role: string;
  corpus: Corpus[];
  seances: number;
  fiches?: number;
  confiance: Confiance;
  precision: string;
}

const CORPORA: Corpus[] = ["Contre-Histoire", "Brève encyclopédie"];

function schoolKeys(person: TimelinePerson): string[] {
  return person.ecoles.length > 0 ? person.ecoles : ["sans courant"];
}

export function Timeline({ people }: { people: TimelinePerson[] }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const schools = [...new Set(people.flatMap((person) => schoolKeys(person)))].sort((a, b) =>
    a.localeCompare(b, "fr"),
  );
  const [schoolOn, setSchoolOn] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(schools.map((school) => [school, true])),
  );
  const [corpusOn, setCorpusOn] = useState<Record<Corpus, boolean>>({
    "Contre-Histoire": true,
    "Brève encyclopédie": true,
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const periodes = [...new Set(people.map((person) => person.periode).filter((item): item is string => Boolean(item)))];
  const [periodeOn, setPeriodeOn] = useState<string>("toutes");

  const visible = people.filter((person) => {
    const schoolsOk = schoolKeys(person).some((school) => schoolOn[school] !== false);
    const corpusOk = person.corpus.some((corpus) => corpusOn[corpus]);
    const periodeOk = periodeOn === "toutes" || person.periode === periodeOn;
    return schoolsOk && corpusOk && periodeOk;
  });
  const dated = visible
    .filter((person) => person.birth != null || person.death != null)
    .sort((a, b) => (a.birth ?? a.death ?? 0) - (b.birth ?? b.death ?? 0) || a.nom.localeCompare(b.nom, "fr"));
  const undated = visible.filter((person) => person.birth == null && person.death == null);
  const layout = layoutTimeline(dated);
  const active = people.find((person) => person.id === activeId) ?? null;
  const byId = new Map(people.map((person) => [person.id, person]));

  function jump(year: number) {
    const node = scrollRef.current;
    if (!node || !layout) return;
    const nearest = dated.reduce<TimelinePerson | null>((best, person) => {
      const at = person.birth ?? person.death ?? year;
      if (!best) return person;
      const bestAt = best.birth ?? best.death ?? year;
      return Math.abs(at - year) < Math.abs(bestAt - year) ? person : best;
    }, null);
    if (nearest) setActiveId(nearest.id);
    const x = 36 + (year - layout.minYear) * layout.pxPerYear;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ left: Math.max(0, x - node.clientWidth * 0.25), behavior: reduce ? "auto" : "smooth" });
  }

  const jumps = (layout?.bands ?? [])
    .filter((band) => band.width > 70)
    .map((band) => ({ label: band.nom, year: band.annee }));

  return (
    <div>
      <div className="filters">
        <fieldset>
          <legend>Courant</legend>
          {schools.map((school) => (
            <label key={school} className="check">
              <input
                type="checkbox"
                checked={schoolOn[school] !== false}
                onChange={() => setSchoolOn((current) => ({ ...current, [school]: current[school] === false }))}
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
          <label className="check">
            Période
            <select value={periodeOn} onChange={(event) => setPeriodeOn(event.target.value)}>
              <option value="toutes">Toutes</option>
              {periodes.map((periode) => (
                <option key={periode} value={periode}>{periode}</option>
              ))}
            </select>
          </label>
        </fieldset>
      </div>
      <p className="meta">
        Les bandes nomment les époques. Pastille creuse : la date n’est pas connue au jour près. Pastille pleine : jour connu.
        L’échelle place l’an 1 av. J.-C. et l’an 1 de part et d’autre d’une année zéro de commodité (un an d’écart, invisible ici).
      </p>
      {jumps.length > 0 ? (
        <div className="jumps">
          {jumps.map((item) => (
            <button key={item.label} type="button" onClick={() => jump(item.year)}>
              Aller à : {item.label}
            </button>
          ))}
        </div>
      ) : null}
      {layout ? (
        <div className="timeline-scroll" ref={scrollRef} tabIndex={0} aria-label="Frise chronologique, défilement horizontal">
          <svg className="timeline-svg" viewBox={`0 0 ${layout.width} ${layout.height}`} width={layout.width} height={layout.height} role="group">
            {layout.bands.map((band, index) => (
              <g key={band.id} pointerEvents="none">
                <rect x={band.x} y={0} width={band.width} height={layout.height} fill={index % 2 === 0 ? "var(--cream)" : "var(--stone)"} opacity={0.65} />
                {band.width > 90 ? (
                  <text x={band.x + 6} y={16} fontSize={12} fontFamily="Source Sans 3, sans-serif">{band.nom}</text>
                ) : null}
              </g>
            ))}
            <line className="axis" x1={24} x2={layout.width - 24} y1={layout.axisY} y2={layout.axisY} />
            {layout.ticks.map((tick) => (
              <g key={tick.year}>
                <line className="tick" x1={tick.x} x2={tick.x} y1={layout.axisY} y2={layout.axisY + 8} />
                <text className="tick-label" x={tick.x + 4} y={layout.axisY + 22}>{tick.label}</text>
              </g>
            ))}
            {layout.items.map((item) => {
              const person = byId.get(item.id);
              if (!person) return null;
              return (
                <a
                  key={item.id}
                  className="tl-person"
                  href={person.href}
                  aria-label={`${person.nom}, ${person.vie}`}
                  onMouseEnter={() => setActiveId(person.id)}
                  onFocus={() => setActiveId(person.id)}
                >
                  {item.showWhisker ? (
                    <rect
                      className="tl-whisker"
                      x={item.whiskerX1}
                      y={item.y - 7}
                      width={Math.max(2, item.whiskerX2 - item.whiskerX1)}
                      height={14}
                      rx={7}
                      fill={person.color}
                    />
                  ) : null}
                  {item.x2 - item.x1 > 1 ? (
                    <line className="tl-life" x1={item.x1} x2={item.x2} y1={item.y} y2={item.y} stroke={person.color} />
                  ) : null}
                  <circle
                    cx={item.point}
                    cy={item.y}
                    r={7}
                    fill={item.hollow ? "var(--marble)" : person.color}
                    stroke={person.color}
                    strokeWidth={2}
                  />
                  <text x={item.labelX} y={item.y - 16} fontSize={18}>{person.nom}</text>
                </a>
              );
            })}
          </svg>
        </div>
      ) : (
        <p className="empty">Aucune figure datée pour ces filtres. Les dates viennent de Wikidata ; sans année, le nom reste hors frise.</p>
      )}
      <div className="panel" aria-live="polite">
        {active ? (
          <>
            <h3>{active.nom}</h3>
            <p>{active.vie}{active.lieux ? ` · ${active.lieux}` : ""}</p>
            <p>{active.precision}</p>
            <p>
              {active.periode ? `${active.periode} · ` : ""}
              {active.region ? `${active.region} · ` : ""}
              {active.role} · {active.corpus.join(", ")} · {active.seances} séance{active.seances > 1 ? "s" : ""} dans cet instantané
            </p>
            <p><a href={active.href}>Ouvrir la fiche</a></p>
          </>
        ) : (
          <p>Survolez ou tabulez une figure pour le détail. Le clic ouvre la fiche.</p>
        )}
      </div>
      <h2>Index chronologique</h2>
      <ol className="chrono">
        {dated.map((person) => (
          <li key={person.id}>
            <a href={person.href}>{person.nom}</a> — {person.vie}
            {person.periode ? ` · ${person.periode}` : ""}
            {person.region ? ` · ${person.region}` : ""}
            {person.lieux ? `, ${person.lieux}` : ""} · {person.role}
          </li>
        ))}
      </ol>
      {undated.length > 0 ? (
        <>
          <h2>Hors frise</h2>
          <p className="meta">Ces noms n’ont pas d’année dans l’instantané. Ils restent cherchables et présents dans le graphe.</p>
          <ul className="plain-list">
            {undated.map((person) => (
              <li key={person.id}><a href={person.href}>{person.nom}</a></li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
