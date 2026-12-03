import { scenesLiees } from "@/lib/scenes";
import Link from "next/link";

export function Apparitions({ kind, id }: { kind: "philosophe" | "idee"; id: string }) {
  const scenes = scenesLiees(kind, id);
  if (scenes.length === 0) return null;
  return (
    <p className="apparitions">
      Apparaît dans {scenes.length > 1 ? "les scènes" : "la scène"}{" "}
      {scenes.map((scene, index) => (
        <span key={scene.id}>
          {index > 0 ? ", " : null}
          <Link href={`/odyssee/${scene.id}`}>
            {scene.numero}. {scene.titre}
          </Link>
        </span>
      ))}
      .
    </p>
  );
}
