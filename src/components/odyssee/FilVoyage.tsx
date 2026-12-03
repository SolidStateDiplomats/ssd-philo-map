import { FIL_TOTAL, type Scene } from "@/lib/scenes";
import Link from "next/link";

export function FilVoyage({ scene, precedent, suivant }: { scene: Scene; precedent?: Scene; suivant?: Scene }) {
  const progres = Math.round((scene.ordre / FIL_TOTAL) * 1000) / 10;
  return (
    <nav className="fil-voyage" aria-label="Fil de l’odyssée">
      <div className="fil-texte">
        <p>
          Scène {scene.ordre} sur {FIL_TOTAL}
          <span className="fil-lieu"> · {scene.epoque.libelle.split(",")[0]} · {scene.region.nom}</span>
        </p>
        <div
          className="fil-barre"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={FIL_TOTAL}
          aria-valuenow={scene.ordre}
          aria-valuetext={`Scène ${scene.ordre} sur ${FIL_TOTAL}`}
        >
          <span style={{ width: `${progres}%` }} />
        </div>
        {suivant ? null : <p className="fil-suite">La suite arrive.</p>}
      </div>
      <MiniLieu lat={scene.region.lat} lon={scene.region.lon} label={scene.region.lieu} />
      <div className="fil-pas">
        {precedent ? <Link href={`/odyssee/${precedent.id}`}>Précédent</Link> : <span className="fil-absent">Précédent</span>}
        {suivant ? <Link href={`/odyssee/${suivant.id}`}>Suivant</Link> : <span className="fil-absent">Suivant</span>}
      </div>
    </nav>
  );
}

export function MiniLieu({ lat, lon, label }: { lat: number; lon: number; label: string }) {
  const x = Math.min(92, Math.max(8, ((lon - 8) / 24) * 100));
  const y = Math.min(88, Math.max(12, ((44 - lat) / 10) * 100));
  return (
    <svg className="mini-lieu" viewBox="0 0 100 70" role="img" aria-label={label}>
      <rect width="100" height="70" rx="4" />
      <circle cx={x} cy={y} r="4.5" />
    </svg>
  );
}
