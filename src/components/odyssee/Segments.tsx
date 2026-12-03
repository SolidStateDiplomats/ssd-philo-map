import type { Segment } from "@/lib/scenes";
import Link from "next/link";

export function Segments({ segments }: { segments: Segment[] }) {
  return (
    <>
      {segments.map((segment, index) => {
        if (segment.type === "italique") return <em key={index}>{segment.texte}</em>;
        if (segment.type === "philosophe") {
          if (segment.cliquable && segment.id) {
            return (
              <Link key={index} href={`/philosophe/${segment.id}`}>
                {segment.texte}
              </Link>
            );
          }
          return (
            <span key={index} className="nom-ferme">
              {segment.texte}
            </span>
          );
        }
        return <span key={index}>{segment.texte}</span>;
      })}
    </>
  );
}
