export function Banners({ fixture, preview }: { fixture: boolean; preview: boolean }) {
  return (
    <>
      {fixture ? (
        <div className="banner banner-fixture" role="status">
          <strong>Données d’exemple.</strong> Ces pages reposent sur un jeu d’essai, pas sur les fiches retenues pour le site.
        </div>
      ) : null}
      {preview ? (
        <div className="banner banner-preview" role="status">
          <strong>Aperçu.</strong> Certaines fiches affichées ne sont pas encore celles du site.
        </div>
      ) : null}
    </>
  );
}
