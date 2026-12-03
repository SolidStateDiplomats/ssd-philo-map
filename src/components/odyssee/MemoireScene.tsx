"use client";

import { ecrireMemoire, lireMemoire } from "@/lib/memoire-scene";
import { useEffect } from "react";

export function MemoireScene({ id, numero, titre }: { id: string; numero: number; titre: string }) {
  useEffect(() => {
    const actuelle = lireMemoire();
    if (actuelle?.id === id && actuelle.restore) {
      window.scrollTo(0, actuelle.y || 0);
    }
    ecrireMemoire({ id, numero, titre, y: actuelle?.id === id && actuelle.restore ? actuelle.y : window.scrollY, restore: false }, true);
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const data = lireMemoire();
        ecrireMemoire({ id, numero, titre, y: window.scrollY, restore: data?.id === id ? data.restore : false });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [id, numero, titre]);

  return null;
}
