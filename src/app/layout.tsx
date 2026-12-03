import { Banners } from "@/components/Banners";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { RetourScene } from "@/components/odyssee/RetourScene";
import { getCorpus } from "@/lib/corpus";
import { formatEvenement } from "@/lib/format";
import type { Searchable } from "@/lib/search";
import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-600.css";
import "@fontsource/cormorant-garamond/latin-700.css";
import "@fontsource/source-sans-3/latin-400-italic.css";
import "@fontsource/source-sans-3/latin-400.css";
import "@fontsource/source-sans-3/latin-600.css";
import "@fontsource/source-sans-3/latin-700.css";
import "@fontsource/fraunces/latin-500.css";
import "@fontsource/fraunces/latin-500-italic.css";
import "@fontsource/fraunces/latin-600.css";
import "@fontsource/literata/latin-500.css";
import "@fontsource/literata/latin-500-italic.css";
import "@fontsource/literata/latin-600.css";
import "./globals.css";
import "./odyssee/odyssee.css";

export const metadata: Metadata = {
  title: {
    default: "Corpus Onfray",
    template: "%s — Corpus Onfray",
  },
  description:
    "Les philosophes lus par Michel Onfray dans la Contre-histoire de la philosophie et la Brève encyclopédie du monde. Lecture des cours, dates Wikidata.",
};

export const dynamic = "force-static";

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const corpus = getCorpus();
  const entries: Searchable[] = corpus.philosophes.map((person) => ({
    id: person.id,
    nom: person.nom,
    nomNormalise: person.nomNormalise,
    variantes: person.variantes,
    meta: [formatEvenement(person.naissance), person.ecole[0]].filter(Boolean).join(" · ") || undefined,
  }));
  return (
    <html lang="fr">
      <body>
        <a className="skip" href="#contenu">Aller au contenu</a>
        <Banners fixture={corpus.fixture} preview={corpus.preview} />
        <Header entries={entries} />
        <main id="contenu">
          <RetourScene />
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
