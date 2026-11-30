import { External } from "@/components/External";
import type { Portrait as PortraitData } from "@/lib/types";
import Image from "next/image";

function initial(nom: string): string {
  const parts = nom.split(/\s+/).filter((word) => !["de", "du", "des"].includes(word.toLowerCase()));
  const chosen = parts.length > 1 ? parts.slice(0, 2) : parts;
  return chosen.map((word) => word[0] ?? "").join("").toLocaleUpperCase("fr");
}

export function Portrait({ nom, portrait, priority = false }: { nom: string; portrait?: PortraitData; priority?: boolean }) {
  if (!portrait) {
    return (
      <figure>
        <div className="medallion" aria-hidden="true">{initial(nom)}</div>
        <figcaption>
          Aucun portrait n’est renseigné. Ce médaillon porte les initiales de {nom} : ce n’est pas une image, ni une illustration générée.
        </figcaption>
      </figure>
    );
  }
  const local = portrait.url.startsWith("/");
  return (
    <figure>
      <div className="portrait-frame">
        {local ? (
          <Image
            src={portrait.url}
            alt={`Portrait de ${nom}`}
            fill
            sizes="(max-width: 860px) 80vw, 320px"
            className="portrait-img"
            priority={priority}
          />
        ) : (
          // Les URL distantes viennent du fichier de données ; pas d'optimisation imposée.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={portrait.url} alt={`Portrait de ${nom}`} className="portrait-img" />
        )}
      </div>
      <figcaption>
        {portrait.droits === "illustration IA" ? "Illustration générée. " : null}
        {portrait.droits === "domaine public" ? "Domaine public. " : null}
        {portrait.droits === "licence libre" ? "Licence libre. " : null}
        {portrait.droits === "droits inconnus" ? "Droits non établis. " : null}
        {portrait.source}
        {portrait.url.startsWith("https://") ? (
          <>
            {" "}
            <External href={portrait.url}>fichier</External>
          </>
        ) : null}
      </figcaption>
    </figure>
  );
}
