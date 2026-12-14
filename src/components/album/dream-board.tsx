import Image from "next/image";
import type { Entry } from "@/lib/supabase/database";
import { PageTurn, Poem, photoOf } from "./chapter-paper";
import { Entries } from "./entries";
import { PhotoViewer, Polaroid } from "./photo-viewer";
import styles from "./dream-board.module.css";

const mounts: Record<string, string> = {
  apartment: styles.apartment, farm: styles.farm, booties: styles.booties,
  destination: styles.destination, studio: styles.studio,
};

function Dream({ entry }: { entry: Entry }) {
  if (entry.kind === "poem") return <div className={styles.verse}><Poem entry={entry} /></div>;
  if (!entry.photo_path) return <Entries entries={[entry]} />;
  return <div className={`${styles.mount} ${mounts[entry.kind] ?? ""}`}>
    <Polaroid photo={photoOf(entry)} />
    {entry.kind === "destination" ? (
      <h2>{entry.title}<small>{entry.body}</small></h2>
    ) : (
      <details>
        <summary><span>{entry.title}</span></summary>
        <p>{entry.body}</p>
      </details>
    )}
  </div>;
}

export function DreamBoard({ entries }: { entries: Entry[] }) {
  return <article className={styles.album} data-chapter="sonhos">
    <div className={styles.spread}>
      <header>
        <Image src="/arte/laco-de-seda.webp" width={460} height={426}
          alt="" sizes="(max-width: 650px) 27vw, 152px" />
        <h1>O futuro <em>que imaginamos</em></h1>
        <svg viewBox="0 0 180 24" fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden="true">
          <path d="M2 16Q60 9 80 14C69 3 90-1 90 10C97-7 114 7 89 21L79 13M101 13Q127 10 178 16" />
        </svg>
      </header>
      <PhotoViewer photos={entries.filter(entry => entry.photo_path).map(photoOf)} medium="aquarela">
        {entries.map(entry => <Dream key={entry.id} entry={entry} />)}
      </PhotoViewer>
    </div>
    <PageTurn previous={{ href: "/album/trilha-sonora", label: "Trilha sonora" }}
      next={{ href: "/album/carta", label: "Carta final" }} />
  </article>;
}
