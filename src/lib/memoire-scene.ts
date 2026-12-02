export const CLE_SCENE = "odyssee-scene";

export interface MemoireScene {
  id: string;
  numero: number;
  titre: string;
  y: number;
  restore: boolean;
}

export function lireMemoireBrut(): string {
  if (typeof window === "undefined") return "";
  try {
    return localStorage.getItem(CLE_SCENE) || sessionStorage.getItem(CLE_SCENE) || "";
  } catch {
    return "";
  }
}

export function lireMemoire(): MemoireScene | null {
  return parserMemoire(lireMemoireBrut());
}

export function parserMemoire(brut: string): MemoireScene | null {
  if (!brut) return null;
  try {
    const data = JSON.parse(brut) as MemoireScene;
    if (!data || typeof data.id !== "string" || typeof data.numero !== "number") return null;
    return data;
  } catch {
    return null;
  }
}

export function ecrireMemoire(data: MemoireScene, notify = false) {
  const brut = JSON.stringify(data);
  try {
    sessionStorage.setItem(CLE_SCENE, brut);
  } catch {
    /* navigation privée */
  }
  try {
    localStorage.setItem(CLE_SCENE, brut);
  } catch {
    /* stockage refusé */
  }
  if (notify) window.dispatchEvent(new Event("odyssee-memoire"));
}
