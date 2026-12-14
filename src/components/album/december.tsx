import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Entry } from "@/lib/supabase/database";
import { PhotoViewer, Polaroid, type Photo } from "./photo-viewer";
import { TurtleMark } from "@/components/identity/marks";
import { MemoryNote } from "./memory-note";
import styles from "./december.module.css";

function Verses({ entry }: { entry: Entry }) {
  return <figure className={styles.poem}><figcaption>{entry.title}</figcaption><blockquote>{entry.body}</blockquote></figure>;
}

function PaperDate() {
  return <div className={styles.dateSlip}><span>Início do namoro</span>
    <time dateTime="2023-12-05">05 dez. 2023</time>
  </div>;
}

function FoldMark() {
  return <svg className={styles.foldMark} viewBox="0 0 90 47" fill="none" aria-hidden="true">
    <g stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
      <path d="m43 21 36-16-12 28-9-8-5 6 2-10 24-16-22 20z"/><path d="M3 39c10 1 23-2 22-11-1-8-11-4-8 3 3 6 16 3 24-6" strokeDasharray="3.2 4.1"/>
    </g></svg>;
}

export function December({ entries }: { entries: Entry[] }) {
  const photos: Photo[] = entries.filter(e => e.photo_path).map(e => ({
    id: e.id, alt: e.photo_alt || "Uma das duas fotografias de dezembro.",
    width: e.photo_width ?? 1152, height: e.photo_height ?? 1536,
  }));
  const notes = entries.filter(e => e.kind === "note" || e.kind === "turtle");
  const turtle = notes.find(e => e.kind === "turtle");
  const pocketPoems: Entry[] = [];
  if (turtle) {
    for (const entry of entries.slice(entries.indexOf(turtle) + 1)) {
      if (entry.kind !== "poem") break;
      pocketPoems.push(entry);
    }
  }
  const poems = entries.filter(e => e.kind === "poem" && !pocketPoems.includes(e));
  const narrative = entries.filter(e => e.kind !== "poem" && !notes.includes(e) && (!e.photo_path || e.kind === "entry"));
  return <article className={styles.december} data-chapter="2023">
    <div className={styles.page}>
      <header className={styles.heading}>
        <div><p className={styles.kicker}>Dezembro de 2023</p><h1>Onde tudo<br/><em>começou</em></h1></div>
        <PaperDate/>
      </header>
      {narrative.map(entry => <div key={entry.id} className={styles.context}>
        {entry.kind === "entry" && entry.title && <h2>{entry.title}</h2>}
        {entry.body && <p>{entry.body}</p>}
        {entry.track_url && <a href={entry.track_url} target="_blank" rel="noopener noreferrer">Ouvir faixa</a>}
      </div>)}
      <PhotoViewer photos={photos}>
        <div className={styles.pair}>{photos.map(photo => <Polaroid key={photo.id} photo={photo}/>)}</div>
      </PhotoViewer>
      {poems[0] && <div className={styles.firstPoem}><FoldMark/><Verses entry={poems[0]} /></div>}
      {poems.slice(1).map(poem => <div className={styles.endNote} key={poem.id}>
        <span className={styles.paperclip} aria-hidden="true"/><Verses entry={poem}/></div>)}
    </div>
    {notes.length > 0 && <aside className={styles.pocket}>
      {notes.map(note => note === turtle ?
        <MemoryNote key={note.id} entry={note} icon={<TurtleMark/>}>
          {pocketPoems.map(poem => <Verses key={poem.id} entry={poem}/>)}
        </MemoryNote> : <MemoryNote key={note.id} entry={note}/>)}
    </aside>}
    <nav className={styles.turn} aria-label="Virar a página">
      <Link href="/album/prologo" prefetch={false}><ArrowLeft size={16}/> Prólogo</Link>
      <Link href="/album/2024" prefetch={false}>2024 <ArrowRight size={16}/></Link>
    </nav>
  </article>;
}
