import { MiniLieu } from "@/components/odyssee/FilVoyage";
import { FIL_TOTAL, paletteVars, scenesPubliees, srcPublic } from "@/lib/scenes";
import type { Metadata } from "next";
import Link from "next/link";
import "./odyssee.css";

export const metadata: Metadata = {
  title: "Odyssée",
  description: "Le fil des scènes de la Contre-histoire, lues par Michel Onfray.",
};

export default function OdysseePage() {
  const scenes = scenesPubliees();
  const premiere = scenes[0];
  return (
    <div className="wrap odyssee-index">
      <header className="hero">
        <p className="eyebrow">Fil principal</p>
        <h1>L’odyssée</h1>
        <p className="lede">
          Un voyage à travers les époques et les régions, scène après scène, selon la lecture de Michel Onfray.
          Ce n’est pas une histoire neutre.
        </p>
        {premiere ? <Link className="voyage-start" href={`/odyssee/${premiere.id}`}>Commencer le voyage</Link> : null}
      </header>
      <svg className="fil-espace" viewBox="0 0 100 70" role="img" aria-label="Lieux des scènes publiées">
        <rect width="100" height="70" rx="6" />
        {scenes.length > 1 ? (
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            points={scenes.map((scene) => point(scene.region.lat, scene.region.lon).join(",")).join(" ")}
          />
        ) : null}
        {scenes.map((scene) => {
          const [x, y] = point(scene.region.lat, scene.region.lon);
          return <circle key={scene.id} cx={x} cy={y} r="3.2" fill={scene.palette.accent} />;
        })}
      </svg>
      <ol className="fil-cartes">
        {scenes.map((scene) => (
          <li key={scene.id}>
            <Link className="carte-scene" href={`/odyssee/${scene.id}`} style={paletteVars(scene)}>
              {scene.image.large ? (
                <img
                  src={srcPublic(scene.image.large.fichier)}
                  alt=""
                  width={scene.image.large.largeur}
                  height={scene.image.large.hauteur}
                  loading="lazy"
                />
              ) : null}
              <span className="carte-scene-texte">
                <span className="eyebrow">Scène {scene.numero}</span>
                <strong>{scene.titre}</strong>
                <small>{scene.region.lieu}</small>
                <MiniLieu lat={scene.region.lat} lon={scene.region.lon} label={scene.region.lieu} />
              </span>
            </Link>
          </li>
        ))}
      </ol>
      {scenes.length < FIL_TOTAL ? <p className="fil-suite">La suite arrive.</p> : null}
    </div>
  );
}

function point(lat: number, lon: number): [number, number] {
  const x = Math.min(92, Math.max(8, ((lon - 8) / 24) * 100));
  const y = Math.min(86, Math.max(14, ((44 - lat) / 10) * 100));
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}
