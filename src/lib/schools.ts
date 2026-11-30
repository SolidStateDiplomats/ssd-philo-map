const KNOWN: Record<string, string> = {
  atomisme: "#1b3a5a",
  épicurisme: "#5c6840",
  materialisme: "#a24b34",
  matérialisme: "#a24b34",
  hédonisme: "#8a6a32",
  abdéritain: "#7a6a5a",
  Lumières: "#8d6f3e",
  ultras: "#6d4e78",
  nietzschéisme: "#3d4d7a",
};

const FALLBACK = ["#1b3a5a", "#a24b34", "#5c6840", "#7c6230", "#6d4e78", "#3f5e62", "#8c4a55", "#8a7b6c"];

export const UNASSIGNED_COLOR = "#8a7b6c";

export function schoolColor(name: string): string {
  if (KNOWN[name]) return KNOWN[name];
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return FALLBACK[hash % FALLBACK.length] ?? UNASSIGNED_COLOR;
}

export function primarySchool(schools: string[]): { name: string; color: string } {
  const name = schools[0];
  if (!name) return { name: "sans courant", color: UNASSIGNED_COLOR };
  return { name, color: schoolColor(name) };
}
