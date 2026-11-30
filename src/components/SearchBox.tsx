"use client";

import { matchHint, searchPhilosophers, type Searchable } from "@/lib/search";
import { useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export function SearchBox({ entries, large = false }: { entries: Searchable[]; large?: boolean }) {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = useMemo(() => searchPhilosophers(entries, query).slice(0, 8), [entries, query]);
  const shown = open && query.trim().length > 0;

  function go(id: string) {
    setOpen(false);
    setQuery("");
    router.push(`/philosophe/${id}`);
  }

  return (
    <div className={large ? "search search-lg" : "search"}>
      <label className="sr-only" htmlFor={`${listId}-input`}>
        Rechercher un philosophe, y compris une graphie
      </label>
      <input
        id={`${listId}-input`}
        ref={inputRef}
        role="combobox"
        aria-expanded={shown}
        aria-controls={listId}
        aria-autocomplete="list"
        placeholder="Nom ou graphie, par exemple L’Amétrie"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          window.setTimeout(() => setOpen(false), 120);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActive((index) => Math.min(index + 1, Math.max(results.length - 1, 0)));
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActive((index) => Math.max(index - 1, 0));
          } else if (event.key === "Enter" && results[active]) {
            event.preventDefault();
            go(results[active].id);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
      />
      {shown ? (
        results.length > 0 ? (
          <ul id={listId} role="listbox" className="search-results">
            {results.map((person, index) => {
              const hint = matchHint(person, query);
              return (
                <li key={person.id} role="presentation">
                  <a
                    role="option"
                    aria-selected={index === active}
                    href={`/philosophe/${person.id}`}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={(event) => {
                      event.preventDefault();
                      go(person.id);
                    }}
                  >
                    {person.nom}
                    {person.nomNormalise !== person.nom ? ` — ${person.nomNormalise}` : ""}
                    {hint ? <small>Graphie : {hint}</small> : null}
                    {person.meta ? <small>{person.meta}</small> : null}
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p id={listId} className="search-results search-empty" role="status">
            Aucun philosophe pour cette graphie.
          </p>
        )
      ) : null}
    </div>
  );
}
