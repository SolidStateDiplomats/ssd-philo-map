import { ForceGraph } from "@/components/ForceGraph";
import { getCorpus } from "@/lib/corpus";
import { toGraph } from "@/lib/graph-model";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Graphe",
  description: "Graphe des influences : Onfray explicite, Onfray implicite, historique externe.",
};

export default function GraphePage() {
  const corpus = getCorpus();
  const graph = toGraph(corpus.philosophes, corpus.liens, corpus.seances);
  return (
    <div className="wrap-wide">
      <header className="hero">
        <p className="eyebrow">Liens d’influence, non fusionnés</p>
        <h1>Graphe</h1>
        <p className="lede">
          Trait plein bleu Égée : Onfray explicite. Trait tireté or : Onfray implicite (suggéré). Pointillés gris-brun : historique externe.
          La couleur renforce le trait, elle ne le remplace pas. Un même couple peut porter deux arêtes. Les pastilles suivent l’époque du philosophe.
        </p>
      </header>
      {graph.nodes.length === 0 ? (
        <p className="empty">Aucun lien publié. Les données présentes ne sont pas au statut « Validé ».</p>
      ) : (
        <ForceGraph nodes={graph.nodes} links={graph.links} />
      )}
    </div>
  );
}
