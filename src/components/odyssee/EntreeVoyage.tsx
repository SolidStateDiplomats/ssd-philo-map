"use client";

import { ecrireMemoire, lireMemoire, lireMemoireBrut, parserMemoire } from "@/lib/memoire-scene";
import Link from "next/link";
import { useSyncExternalStore } from "react";

export function EntreeVoyage({ premiereId }: { premiereId: string }) {
  const brut = useSyncExternalStore(suivre, lireMemoireBrut, () => "");
  const memoire = parserMemoire(brut);
  const reprendre = Boolean(memoire && (memoire.id !== premiereId || memoire.y > 80));

  if (!reprendre || !memoire) {
    return (
      <p className="entree-actions">
        <Link className="voyage-start" href={`/odyssee/${premiereId}`}>Commencer le voyage</Link>
      </p>
    );
  }

  return (
    <p className="entree-actions">
      <Link
        className="voyage-start"
        href={`/odyssee/${memoire.id}`}
        onClick={() => {
          const frais = lireMemoire() ?? memoire;
          ecrireMemoire({ ...frais, restore: true }, true);
        }}
      >
        Reprendre le voyage
      </Link>
      <Link href={`/odyssee/${premiereId}`}>Commencer depuis le début</Link>
      <span className="entree-reprise">Scène {memoire.numero} — {memoire.titre}</span>
    </p>
  );
}

function suivre(onChange: () => void) {
  window.addEventListener("odyssee-memoire", onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("odyssee-memoire", onChange);
    window.removeEventListener("storage", onChange);
  };
}
