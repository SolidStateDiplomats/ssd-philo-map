"use client";

import { srcPublic, type Scene } from "@/lib/scenes";
import { useEffect, useRef, type ReactNode } from "react";

export function SceneHero({ scene, children }: { scene: Scene; children?: ReactNode }) {
  const stage = useRef<HTMLDivElement>(null);
  const plans = scene.image.plans ?? [];
  const profondeur = Boolean(scene.image.profondeur && scene.image.large);
  const large = scene.image.large;

  useEffect(() => {
    const node = stage.current;
    if (!node || !large) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    let frame = 0;
    const pointer = { x: 0, y: 0 };

    const paint = () => {
      frame = 0;
      const rect = node.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
      node.style.setProperty("--scroll", progress.toFixed(4));
      node.style.setProperty("--px", pointer.x.toFixed(3));
      node.style.setProperty("--py", pointer.y.toFixed(3));
    };
    const ask = () => {
      if (frame) return;
      frame = requestAnimationFrame(paint);
    };
    const onPointer = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      pointer.x = ((event.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
      pointer.y = ((event.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
      ask();
    };
    const onOrient = (event: DeviceOrientationEvent) => {
      if (event.gamma == null) return;
      pointer.x = Math.max(-1, Math.min(1, event.gamma / 28));
      pointer.y = Math.max(-1, Math.min(1, ((event.beta ?? 0) - 40) / 28));
      ask();
    };
    paint();
    window.addEventListener("scroll", ask, { passive: true });
    if (profondeur) {
      node.addEventListener("pointermove", onPointer);
      window.addEventListener("deviceorientation", onOrient);
    }
    return () => {
      window.removeEventListener("scroll", ask);
      node.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrient);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [large, profondeur]);

  if (!large) return null;

  return (
    <header className="scene-hero">
      <div ref={stage} className="scene-stage">
        {plans.length >= 3 ? (
          <div className="plans">
            {plans.map((plan) => (
              <img
                key={plan.role}
                className={`plan plan-${plan.role}`}
                src={srcPublic(plan.fichier)}
                width={plan.largeur}
                height={plan.hauteur}
                alt={plan.role === "fond" ? scene.image.alt : ""}
                style={{ ["--vitesse" as string]: String(plan.vitesse ?? 0.4) }}
                decoding="async"
                fetchPriority={plan.role === "fond" ? "high" : "low"}
              />
            ))}
            <img className="plan plan-fixe" src={srcPublic(large.fichier)} width={large.largeur} height={large.hauteur} alt={scene.image.alt} />
          </div>
        ) : scene.image.profondeur ? (
          <div className="profondeur">
            <img className="plan-fixe" src={srcPublic(large.fichier)} width={large.largeur} height={large.hauteur} alt={scene.image.alt} fetchPriority="high" />
            <img
              className="voile"
              src={srcPublic(large.fichier)}
              alt=""
              width={large.largeur}
              height={large.hauteur}
              style={{ ["--masque" as string]: `url(${srcPublic(scene.image.profondeur.fichier)})` }}
            />
          </div>
        ) : (
          <img className="plan-fixe" src={srcPublic(large.fichier)} width={large.largeur} height={large.hauteur} alt={scene.image.alt} fetchPriority="high" />
        )}
        <p className="legende-ia">{scene.image.legende}</p>
      </div>
      <div className="scene-hero-copy">
        <p className="eyebrow">Scène {scene.numero}</p>
        <h1>{scene.titre}</h1>
        <p className="accroche">{scene.accroche}</p>
        {children}
      </div>
    </header>
  );
}
