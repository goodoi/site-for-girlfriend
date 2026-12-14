import Image from "next/image";
import { Star } from "@/components/identity/marks";

export function AlbumArt() {
  return <div className="album-art">
    <figure className="art-stage">
      <Star className="art-star star-one" /><Star className="art-star star-two" />
      <Image
        className="cover-art" src="/arte/album-aberto.webp"
        alt="Álbum aberto com um laço bordô, carta lacrada e uma aquarela de lírios e rosas."
        width={1440} height={901} sizes="(max-width: 799px) 92vw, (max-width: 1360px) 51vw, 690px"
        loading="eager" fetchPriority="high"
      />
      <figcaption className="cover-note">
        <svg viewBox="0 0 76 43" fill="none" aria-hidden="true"><path d="M72 30c-11 8-35 10-39-3-3-11 12-17 14-6 2 13-26 14-41-13m0 0 1 11M6 8l10 4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round"/></svg>
        três anos de nós
      </figcaption>
    </figure>
  </div>;
}
