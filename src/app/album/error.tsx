"use client";
export default function AlbumError({ reset }: { reset: () => void }) {
  return <div className="section-spread"><h1>Página indisponível</h1>
    <p>Não foi possível carregar esta página do álbum.</p>
    <button type="button" className="primary-button" onClick={reset}>Tentar novamente</button>
  </div>;
}
