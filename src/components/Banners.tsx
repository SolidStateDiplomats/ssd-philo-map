export function Banners({ fixture, preview }: { fixture: boolean; preview: boolean }) {
  return (
    <>
      {fixture ? (
        <div className="banner banner-fixture" role="status">
          <strong>Données d’exemple.</strong> Cet aperçu repose sur une fixture, pas sur l’instantané des fiches validées.
        </div>
      ) : null}
      {preview ? (
        <div className="banner banner-preview" role="status">
          <strong>Aperçu : données non validées.</strong> Les fiches et les liens affichés ne sont pas tous au statut « Validé ».
        </div>
      ) : null}
    </>
  );
}
