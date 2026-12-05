import { EntreeVoyage } from "@/components/odyssee/EntreeVoyage";
import { SceneHero } from "@/components/odyssee/SceneHero";
import { paletteVars, scenePourPage, scenesPubliees, voixDe } from "@/lib/scenes";
import type { Metadata } from "next";
import "./odyssee/odyssee.css";

export const metadata: Metadata = {
  title: "L’odyssée",
  description: "Le voyage à travers les philosophes lus par Michel Onfray. Ce n’est pas une histoire neutre.",
};

export default function HomePage() {
  const premiere = scenesPubliees()[0];
  if (!premiere) {
    return (
      <div className="wrap">
        <h1>L’odyssée</h1>
        <p>Aucune scène à ouvrir pour le moment.</p>
      </div>
    );
  }

  return (
    <article className="odyssee porte-entree" data-voix={voixDe(premiere.ordre)} data-mode={premiere.palette.mode} style={paletteVars(premiere)}>
      <SceneHero scene={scenePourPage(premiere)}>
        <p className="entree-note">Ce site présente la lecture de Michel Onfray, pas une histoire neutre.</p>
        <EntreeVoyage premiereId={premiere.id} />
      </SceneHero>
    </article>
  );
}
