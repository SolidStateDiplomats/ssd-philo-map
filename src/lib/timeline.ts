import { EPOQUES } from "./epoque";
import { formatAxisYear, uncertaintyRadius } from "./format";
import type { PrecisionDate } from "./types";

export interface TimelineInput {
  id: string;
  nom: string;
  href: string;
  color: string;
  birth: number | null;
  birthPrecision?: PrecisionDate;
  death: number | null;
  deathPrecision?: PrecisionDate;
}

export interface TimelineTick {
  year: number;
  x: number;
  label: string;
}

export interface TimelineItemLayout {
  id: string;
  x1: number;
  x2: number;
  whiskerX1: number;
  whiskerX2: number;
  showWhisker: boolean;
  y: number;
  labelX: number;
  point: number;
  hollow: boolean;
}

export interface TimelineBand {
  id: string;
  nom: string;
  annee: number;
  x: number;
  width: number;
  accent: string;
  lavis: string;
  encre: string;
}

export interface TimelineLayout {
  width: number;
  height: number;
  minYear: number;
  maxYear: number;
  pxPerYear: number;
  axisY: number;
  ticks: TimelineTick[];
  bands: TimelineBand[];
  items: TimelineItemLayout[];
}

const PX_PER_YEAR = 3.4;
const PAD_X = 36;
const LANE_H = 78;
const TOP = 28;
const MIN_WHISKER_PX = 8;

function expandWhisker(point: number, target: number, precision: PrecisionDate | undefined, direction: -1 | 1): number {
  if (!precision || precision === "jour") return point;
  if (Math.abs(target - point) < MIN_WHISKER_PX) return point + direction * MIN_WHISKER_PX;
  return target;
}

export function layoutTimeline(people: TimelineInput[]): TimelineLayout | null {
  const dated = people.filter((person) => person.birth != null || person.death != null);
  if (dated.length === 0) return null;

  const spans = dated.map((person) => {
    const birth = person.birth ?? person.death ?? 0;
    const death = person.death ?? person.birth ?? birth;
    const birthRadius = uncertaintyRadius(person.birthPrecision);
    const deathRadius = uncertaintyRadius(person.deathPrecision);
    const start = Math.min(birth, death) - Math.max(birthRadius, deathRadius);
    const labelYears = 128 / PX_PER_YEAR;
    const end = Math.max(death + deathRadius, birth + labelYears);
    return { person, birth, death, start, end };
  });
  spans.sort((a, b) => a.start - b.start || a.end - b.end);

  const minYear = Math.min(...spans.map((span) => span.start)) - 40;
  const maxYear = Math.max(...spans.map((span) => span.end)) + 30;
  const width = PAD_X * 2 + (maxYear - minYear) * PX_PER_YEAR;
  const xOf = (year: number) => PAD_X + (year - minYear) * PX_PER_YEAR;

  const laneEnds: number[] = [];
  const lanes = new Map<string, number>();
  for (const span of spans) {
    let lane = laneEnds.findIndex((end) => end < span.start - 4);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(span.end);
    } else {
      laneEnds[lane] = span.end;
    }
    lanes.set(span.person.id, lane);
  }

  const items: TimelineItemLayout[] = spans.map((span) => {
    const lane = lanes.get(span.person.id) ?? 0;
    const y = TOP + lane * LANE_H + 36;
    const xBirth = xOf(span.birth);
    const xDeath = xOf(span.death);
    const rawLeft = xOf(span.birth - uncertaintyRadius(span.person.birthPrecision));
    const rawRight = xOf(span.death + uncertaintyRadius(span.person.deathPrecision));
    const whiskerX1 = expandWhisker(xBirth, rawLeft, span.person.birthPrecision, -1);
    const whiskerX2 = expandWhisker(xDeath, rawRight, span.person.deathPrecision, 1);
    const showWhisker =
      span.person.birthPrecision !== "jour" || span.person.deathPrecision !== "jour";
    return {
      id: span.person.id,
      x1: Math.min(xBirth, xDeath),
      x2: Math.max(xBirth, xDeath),
      whiskerX1: Math.min(whiskerX1, whiskerX2),
      whiskerX2: Math.max(whiskerX1, whiskerX2),
      showWhisker,
      y,
      labelX: Math.min(Math.max(8, xBirth), width - 150),
      point: xBirth,
      hollow: span.person.birthPrecision !== "jour",
    };
  });

  const bands: TimelineBand[] = [];
  for (const epoque of EPOQUES) {
    const start = Math.max(epoque.from, minYear);
    const end = Math.min(epoque.to, maxYear);
    if (end <= start) continue;
    bands.push({
      id: epoque.id,
      nom: epoque.nom,
      annee: (start + end) / 2,
      x: xOf(start),
      width: xOf(end) - xOf(start),
      accent: epoque.accent,
      lavis: epoque.lavis,
      encre: epoque.encre,
    });
  }

  const ticks: TimelineTick[] = [];
  const step = 100;
  for (let year = Math.ceil(minYear / step) * step; year <= maxYear; year += step) {
    ticks.push({ year, x: xOf(year), label: formatAxisYear(year) });
  }

  const axisY = TOP + laneEnds.length * LANE_H + 18;
  return {
    width,
    height: axisY + 36,
    minYear,
    maxYear,
    pxPerYear: PX_PER_YEAR,
    axisY,
    ticks,
    bands,
    items,
  };
}
