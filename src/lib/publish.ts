import type { Lien, PhiloSnapshot, Philosophe, Seance } from "./types";

export interface Published {
  philosophes: Philosophe[];
  liens: Lien[];
  seances: Seance[];
}

const PUBLISHED: Philosophe["statut"] = "Validé";

/**
 * Publication : philosophe « Validé ».
 * Lien publié seulement si son statut est « Validé » et si les deux extrémités le sont.
 * En aperçu, tout le fichier est conservé dès que les deux extrémités existent.
 */
export function selectPublished(data: PhiloSnapshot, preview: boolean, liensSource?: Lien[]): Published {
  const philosophes = data.philosophes.filter((person) => preview || person.statut === PUBLISHED);
  const ids = new Set(philosophes.map((person) => person.id));
  const liens = (liensSource ?? data.liens ?? []).filter((link) => {
    if (!ids.has(link.de) || !ids.has(link.vers)) return false;
    if (preview) return true;
    return link.statut === PUBLISHED;
  });
  return { philosophes, liens, seances: data.seances };
}

/** Fixture affichée en entier, sauf PREVIEW_ALL=0. Un instantané réel exige PREVIEW_ALL=1. */
export function previewFromEnv(fixture: boolean | undefined, env: string | undefined = process.env.PREVIEW_ALL): boolean {
  if (env === "1") return true;
  if (env === "0") return false;
  return fixture === true;
}
