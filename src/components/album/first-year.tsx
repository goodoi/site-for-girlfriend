import Image from "next/image";
import type { Entry } from "@/lib/supabase/database";
import { Entries } from "./entries";
import { PageTurn, Poem, photoOf } from "./chapter-paper";
import { MemoryNote } from "./memory-note";
import { PhotoViewer, Polaroid } from "./photo-viewer";
import styles from "./school-pages.module.css";

function YearItem({ entry }: { entry: Entry }) {
  if (entry.kind === "poem") return <Poem entry={entry}/>;
  if (entry.kind === "anniversary-note") return <div className={styles.giftNote}><MemoryNote entry={entry}/></div>;
  if (entry.photo_path) return <div className={styles.mount}>
    <Polaroid photo={photoOf(entry)}/>
    {entry.title && <h2>{entry.title}</h2>}
    {entry.body && <p>{entry.body}</p>}
    {entry.track_url && <a href={entry.track_url} target="_blank" rel="noopener noreferrer">Ouvir faixa</a>}
  </div>;
  return <Entries entries={[entry]}/>;
}

function Hearts() {
  return <svg className={styles.hearts} aria-hidden="true" viewBox="0 0 62 43" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 32C9 23 3 14 8 10c5-4 9 0 10 4 3-6 10-7 12-2 3 6-6 14-17 20Zm22-9c-1-6-3-11 1-13 3-1 5 2 5 4 3-3 7-3 8 0 0 4-7 7-14 9Z"/>
    <path d="m28 34 10-4m-5 7 13-5"/>
  </svg>;
}

export function FirstYear({ entries }: { entries: Entry[] }) {
  const flow = entries.filter(entry => entry.kind !== "story");
  const anniversary = flow.findIndex(entry => entry.kind === "anniversary-photo");
  const everyday = anniversary < 0 ? flow : flow.slice(0, anniversary);
  const finale = anniversary < 0 ? [] : flow.slice(anniversary);
  const photos = entries.filter(entry => entry.photo_path).map(photoOf);
  return <article data-chapter="2024" className={styles.year}>
    <header className={styles.yearHead}>
      <p className={styles.yearTab}>2024</p>
      <h1>Nosso primeiro ano</h1>
      {entries.filter(entry => entry.kind === "story").map(entry => <p className={styles.yearIntro} key={entry.id}>{entry.body}</p>)}
    </header>
    <PhotoViewer photos={photos}>
      <div className={styles.schoolCollage}>
        {everyday.map(entry => <YearItem key={entry.id} entry={entry}/>)}
        <Hearts/>
      </div>
      {finale.length > 0 && <section className={styles.anniversary} aria-labelledby="aniversario">
        <header><p className={styles.anniversaryDate}><time dateTime="2024-12-05">05 de dezembro de 2024</time></p>
          <h2 id="aniversario">Um ano de namoro</h2>
        </header>
        <div className={styles.anniversarySpread}>
          {finale.map(entry => <YearItem key={entry.id} entry={entry}/>)}
          <Image className={styles.sprig} src="/arte/ramo-azul.webp" width={287} height={430} sizes="(max-width: 600px) 75px, 115px" alt=""/>
        </div>
      </section>}
    </PhotoViewer>
    <PageTurn previous={{href:"/album/2023",label:"Dezembro de 2023"}} next={{href:"/album/2025",label:"2025"}}/>
  </article>;
}
