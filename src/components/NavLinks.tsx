"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/odyssee", label: "Odyssée" },
  { href: "/frise", label: "Frise" },
  { href: "/carte", label: "Carte" },
  { href: "/idees", label: "Idées" },
  { href: "/graphe", label: "Graphe d’influences" },
  { href: "/a-propos", label: "À propos" },
] as const;

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Sections">
      {LINKS.map((link) => (
        <Link key={link.href} href={link.href} aria-current={path === link.href || (link.href !== "/" && path.startsWith(link.href)) ? "page" : undefined}>
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
