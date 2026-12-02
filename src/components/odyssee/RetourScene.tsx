"use client";

import { ecrireMemoire, lireMemoire, lireMemoireBrut, parserMemoire } from "@/lib/memoire-scene";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

function lireBrut(): string {
  return lireMemoireBrut();
}

function suivre(onChange: () => void) {
  window.addEventListener("odyssee-memoire", onChange);
  return () => window.removeEventListener("odyssee-memoire", onChange);
}

export function RetourScene() {
  const path = usePathname();
  const brut = useSyncExternalStore(suivre, lireBrut, () => "");
  const memoire = parser(brut);

  if (!memoire) return null;
  if (path === "/" || path === "/odyssee" || path.startsWith("/odyssee/")) return null;

  return (
    <Link
      className="retour-scene"
      href={`/odyssee/${memoire.id}`}
      onClick={() => {
        const frais = lireMemoire() ?? memoire;
        ecrireMemoire({ ...frais, restore: true }, true);
      }}
    >
      Revenir à la scène {memoire.numero}
    </Link>
  );
}

function parser(brut: string) {
  return parserMemoire(brut);
}
