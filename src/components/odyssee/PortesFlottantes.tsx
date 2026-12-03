"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export function PortesFlottantes({ children }: { children: ReactNode }) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const titre = useId();

  useEffect(() => {
    const node = dialogue.current;
    if (!node) return;
    const onClick = (event: MouseEvent) => {
      if (event.target === node) node.close();
    };
    node.addEventListener("click", onClick);
    return () => node.removeEventListener("click", onClick);
  }, []);

  return (
    <>
      <button type="button" className="porte-flottante" onClick={() => dialogue.current?.showModal()}>
        S’écarter du fil
      </button>
      <dialog ref={dialogue} className="porte-dialogue" aria-labelledby={titre}>
        <div className="porte-dialogue-barre">
          <h2 id={titre}>S’écarter du fil</h2>
          <button type="button" className="texte-bouton" onClick={() => dialogue.current?.close()}>
            Fermer
          </button>
        </div>
        {children}
      </dialog>
    </>
  );
}
