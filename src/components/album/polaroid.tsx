"use client";
import { useState } from "react";
import { ImageOff } from "lucide-react";

export function Polaroid({ id, alt }: { id: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  return <figure className="polaroid">
    {failed ? <span className="photo-unavailable"><ImageOff />Fotografia indisponível</span> :
      // A rota privada precisa dos cookies e não deve passar pelo cache do otimizador.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`/midia/${id}`} alt={alt} loading="lazy" onError={() => setFailed(true)} />}
  </figure>;
}
