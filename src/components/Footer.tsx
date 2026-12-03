import Link from "next/link";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <p>
          Lecture d’Onfray, pas une histoire neutre de la philosophie. Dates et identifiants : Wikidata et Wikipédia.
          Citations courtes seulement.
        </p>
        <p>
          <Link href="/a-propos">À propos de la méthode</Link>
        </p>
      </div>
    </footer>
  );
}
