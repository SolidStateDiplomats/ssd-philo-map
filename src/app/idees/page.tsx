import { getCorpus } from "@/lib/corpus";
import { formatAnnee } from "@/lib/format";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Idées",
  description: "Les idées selon la lecture de Michel Onfray, et les philosophes qui les traitent.",
};

export default function IdeesPage() {
  const { idees } = getCorpus();
  const ordonnees = [...idees].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  return (
    <div className="wrap">
      <header className="hero">
        <p className="eyebrow">Deuxième carte : les idées</p>
        <h1>Idées</h1>
        <p className="lede">
          {idees.length} idées, telles qu’Onfray les fait travailler d’un philosophe à l’autre.
          Chaque fiche dit qui la traite, et comment.
        </p>
        <p><Link href="/idees/carte">Voir la carte des idées</Link></p>
      </header>
      <ul className="cards">
        {ordonnees.map((idee) => (
          <li key={idee.id}>
            <Link className="card" href={`/idees/${idee.slug}`}>
              <strong>{idee.nom}</strong>
              <span>{idee.definition.slice(0, 180)}{idee.definition.length > 180 ? "…" : ""}</span>
              <span className="meta">
                {(idee.philosopheIds ?? []).length} philosophe{(idee.philosopheIds ?? []).length > 1 ? "s" : ""}
                {idee.premiereApparition != null ? ` · ${formatAnnee(idee.premiereApparition)}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
