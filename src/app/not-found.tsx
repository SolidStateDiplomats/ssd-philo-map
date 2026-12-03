import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap hero">
      <h1>Page introuvable</h1>
      <p>Cette page ne correspond à aucune fiche.</p>
      <p><Link href="/">Retour à l’accueil</Link></p>
    </div>
  );
}
