import { IdeaMap } from "@/components/IdeaMap";
import { getCorpus } from "@/lib/corpus";
import { ideeLiens } from "@/lib/idees-liens";
import { roleLabel, valeurLabel } from "@/lib/labels";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Carte des idées",
  description: "Les idées selon Onfray, et la manière dont chaque philosophe les aborde.",
};

export default function CarteIdeesPage() {
  const corpus = getCorpus();
  const liens = ideeLiens(corpus.idees);
  const porteurs = corpus.philosophes
    .filter((person) => (person.positions ?? []).length > 0)
    .sort((a, b) => (a.rangChronologique ?? a.naissance?.annee ?? 0) - (b.rangChronologique ?? b.naissance?.annee ?? 0));
  const colonnes = corpus.idees.filter((idee) => (idee.philosopheIds ?? []).length > 0);

  return (
    <div className="wrap-wide">
      <header className="hero">
        <p className="eyebrow">Idées</p>
        <h1>Carte des idées</h1>
        <p className="lede">
          Chaque pastille est une idée. Sa taille suit le nombre de philosophes qui la traitent.
          Le trait dit si une idée est parente, voisine ou opposée. Ce n’est pas une histoire neutre : c’est l’agencement d’Onfray.
        </p>
      </header>
      <IdeaMap
        idees={corpus.idees}
        liens={liens}
        philosophes={corpus.philosophes.map((person) => ({
          id: person.id,
          nom: person.nom,
          annee: person.naissance?.annee ?? null,
          precision: person.naissance?.precision,
          rang: person.rangChronologique ?? null,
          positions: (person.positions ?? []).map((position) => ({
            ideeId: position.ideeId,
            role: position.role,
            maniere: position.maniere,
            valeur: position.valeur,
            these: position.these,
          })),
        }))}
      />
      <section>
        <h2>Philosophes et idées</h2>
        <div className="matrix">
          <table>
            <caption>Lignes dans l’ordre chronologique. La cellule dit le rôle et le regard d’Onfray.</caption>
            <thead>
              <tr>
                <th scope="col">Philosophe</th>
                {colonnes.map((idee) => (
                  <th key={idee.id} scope="col"><a href={`/idees/${idee.slug}`}>{idee.nom}</a></th>
                ))}
              </tr>
            </thead>
            <tbody>
              {porteurs.map((person) => (
                <tr key={person.id}>
                  <th scope="row"><a href={`/philosophe/${person.id}`}>{person.nom}</a></th>
                  {colonnes.map((idee) => {
                    const position = person.positions?.find((item) => item.ideeId === idee.id);
                    return (
                      <td key={idee.id}>
                        {position ? `${roleLabel(position.role)} · ${valeurLabel(position.valeur)}` : ""}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
