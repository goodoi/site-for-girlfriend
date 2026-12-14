"use client";
import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, X, Maximize2 } from "lucide-react";

export type Photo = { id: string; alt: string; width: number; height: number };
const OpenPhoto = createContext<(id: string) => void>(() => {});

function PrivateImage({ photo, preview }: { photo: Photo; preview?: boolean }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="photo-unavailable" role="status">Esta fotografia está indisponível.</span>;
  return <Image src={`/midia/${photo.id}${preview ? "?tamanho=pagina" : ""}`} unoptimized alt={photo.alt}
    width={photo.width} height={photo.height} loading={preview ? "lazy" : "eager"} onError={() => setFailed(true)} />;
}

type ViewerProps = { photos: Photo[]; children: ReactNode; medium?: "fotografia" | "aquarela" };

export function PhotoViewer({ photos, children, medium = "fotografia" }: ViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [active, setActive] = useState(false);
  const photo = photos[index];
  const move = (delta: number) => setIndex(i => (i + delta + photos.length) % photos.length);
  function open(id: string) {
    const at = photos.findIndex(item => item.id === id);
    if (at < 0) return;
    setIndex(at);
    setActive(true);
    dialog.current?.showModal();
  }
  return <OpenPhoto.Provider value={open}>{children}
    <dialog ref={dialog} className="photo-viewer" aria-label={medium === "aquarela" ? "Aquarela ampliada" : "Fotografia ampliada"} onClick={e => {
      if (e.target === e.currentTarget) dialog.current?.close();
    }} onClose={() => setActive(false)} onKeyDown={e => {
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    }}>
      <div className="viewer-sheet">
        <button autoFocus className="viewer-close" onClick={() => dialog.current?.close()} aria-label={`Fechar ${medium}`}><X/></button>
        {active && photo && <PrivateImage key={photo.id} photo={photo}/>}
        <div className="viewer-controls">
          <button aria-label={medium === "aquarela" ? "Aquarela anterior" : "Fotografia anterior"} disabled={photos.length < 2} onClick={() => move(-1)}><ArrowLeft/></button>
          <span aria-live="polite">{index + 1} / {photos.length}</span>
          <button aria-label={`Próxima ${medium}`} disabled={photos.length < 2} onClick={() => move(1)}><ArrowRight/></button>
        </div>
      </div>
    </dialog>
  </OpenPhoto.Provider>;
}

export function Polaroid({ photo }: { photo: Photo }) {
  const open = useContext(OpenPhoto);
  return <figure className="polaroid"><button onClick={() => open(photo.id)} aria-label={`Ampliar: ${photo.alt}`}>
    <PrivateImage photo={photo} preview/><span className="enlarge-mark" aria-hidden="true"><Maximize2 size={13}/></span>
  </button></figure>;
}
