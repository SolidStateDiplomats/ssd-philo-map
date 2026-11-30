import { NavLinks } from "@/components/NavLinks";
import { SearchBox } from "@/components/SearchBox";
import type { Searchable } from "@/lib/search";
import Link from "next/link";

export function Header({ entries }: { entries: Searchable[] }) {
  return (
    <header className="site-header">
      <Link className="logo" href="/">
        <span className="logo-mark">Corpus Onfray</span>
        <span className="logo-sub">Cours de Michel Onfray</span>
      </Link>
      <NavLinks />
      <SearchBox entries={entries} />
    </header>
  );
}
