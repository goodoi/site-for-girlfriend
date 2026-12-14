import Image from "next/image";
import type { Entry } from "@/lib/supabase/database";
import { Entries } from "./entries";
import { PageTurn, Poem } from "./chapter-paper";
import { MemoryNote } from "./memory-note";
import styles from "./school-pages.module.css";

function Story({ entry }: { entry: Entry }) {
  return <div className={styles.story}>
    {entry.title && <h2>{entry.title}</h2>}
    {entry.body && <p>{entry.body}</p>}
  </div>;
}

function Bulb() {
  return <svg aria-hidden="true" className={styles.bulb} viewBox="0 0 42 56" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 42c0-5-1-7-5-11C0 18 8 5 21 6c14 0 19 15 10 24-4 5-6 7-6 12l-9 1Zm1 3 8-1m-7 4 6-1m-5 4 4-1"/>
    <path d="m18 40-3-19 5 6 3-7 3 3-4 17M13 13c-3 2-4 5-4 8"/>
  </svg>;
}

export function Prologue({ entries }: { entries: Entry[] }) {
  const opening = entries.filter(entry => entry.kind === "story");
  const rest = entries.filter(entry => entry.kind !== "story");
  return <article data-chapter="prologo" className={styles.notebook}>
    <div className={styles.binding} aria-hidden="true"/>
    <header className={styles.prologueHead}>
      <p className={styles.handLabel}>Prólogo</p>
      <h1>Antes de<br/>sermos nós</h1>
    </header>
    <div className={styles.lab}>
      <div className={styles.sketchLeaf}>
        <Image src="/arte/robo-a-caneta.webp" width={640} height={427} alt="" sizes="(max-width: 600px) 66vw, 310px" />
      </div>
      <div>{opening.map(entry => <Story key={entry.id} entry={entry}/>)}</div>
    </div>
    <div className={styles.notebookBody}>{rest.map((entry, index) => {
      switch (entry.kind) {
        case "kiss": return <div className={styles.kiss} key={entry.id}>
          <MemoryNote entry={entry}>
            {rest[index + 1]?.kind === "poem" && <Poem entry={rest[index + 1]}/>}
          </MemoryNote>
        </div>;
        case "aside": return <aside key={entry.id} className={styles.lightNote}><Bulb/><Story entry={entry}/></aside>;
        case "proposal": return <div key={entry.id} className={styles.corridor}><Story entry={entry}/></div>;
        case "quote": return <blockquote key={entry.id} className={styles.question}>“{entry.body}”</blockquote>;
        case "poem": return rest[index - 1]?.kind === "kiss" ? null :
          <div key={entry.id} className={styles.foldedLeaf}><Poem entry={entry}/></div>;
        default: return <Entries key={entry.id} entries={[entry]}/>;
      }
    })}</div>
    <PageTurn previous={{href:"/album",label:"Introdução"}} next={{href:"/album/2023",label:"Dezembro de 2023"}}/>
  </article>;
}
