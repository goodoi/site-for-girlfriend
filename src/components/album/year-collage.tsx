import type { Entry } from "@/lib/supabase/database";
import { PageTurn, Poem, photoOf } from "./chapter-paper";
import { Entries } from "./entries";
import { MemoryNote } from "./memory-note";
import { PhotoViewer, Polaroid } from "./photo-viewer";
import styles from "./year-collage.module.css";

const mounts: Record<string, string> = {
  pair: styles.pair, contact: styles.contact, mirror: styles.mirror,
  strip: styles.strip, donuts: styles.donuts, night: styles.night,
  wedding: styles.wedding, ejc: styles.ejc, closing: styles.closing,
};

// A primeira entrada de cada montagem abre uma folha. As seguintes mantêm a ordem do banco.
function groupEntries(entries: Entry[]) {
  const groups: Entry[][] = [];
  for (const entry of entries) {
    if (!groups.length || Object.hasOwn(mounts, entry.kind)) groups.push([]);
    groups[groups.length - 1].push(entry);
  }
  return groups;
}

function Piece({ entry }: { entry: Entry }) {
  if (entry.photo_path) return <div className={styles.print}>
    <Polaroid photo={photoOf(entry)}/>
    {entry.title && <h3>{entry.title}</h3>}
    {entry.body && <p>{entry.body}</p>}
    {entry.track_url?.startsWith("https://") && <a href={entry.track_url} target="_blank" rel="noopener noreferrer">Ouvir faixa</a>}
  </div>;
  if (entry.kind === "poem") return <Poem entry={entry}/>;
  if (entry.kind === "note") return <MemoryNote entry={entry}/>;
  return <Entries entries={[entry]}/>;
}

function Spread({ rows }: { rows: Entry[] }) {
  const [first, ...rest] = rows;
  const contents = (entries: Entry[]) => entries.map(entry => <Piece key={entry.id} entry={entry}/>);
  if (first.kind === "donuts") return <div className={styles.donuts}>
    <MemoryNote entry={first}>{contents(rest)}</MemoryNote>
  </div>;
  if (first.kind === "wedding" || first.kind === "ejc") return <section
    className={mounts[first.kind]} aria-labelledby={`memory-${first.id}`}>
    <header className={styles.memoryHead}>
      <h2 id={`memory-${first.id}`}>{first.title}</h2>
      {first.body && <p>{first.body}</p>}
    </header>
    {contents(rest)}
  </section>;
  return <div className={mounts[first.kind] ?? styles.other}>{contents(rows)}</div>;
}

export function YearCollage({ entries, year }: { entries: Entry[]; year: "2025" | "2026" }) {
  const photos = entries.filter(entry => entry.photo_path).map(photoOf);
  const is2025 = year === "2025";
  const groups = groupEntries(entries);
  const pairedOpening = groups[0]?.[0]?.kind === "poem" && groups[1]?.[0]?.kind === "pair";
  return <article data-chapter={year} className={styles.album}>
    <header className={styles.head}>
      <p>{year}</p><h1>{is2025 ? "Crescendo juntos" : "Três anos de nós"}</h1>
    </header>
    <PhotoViewer photos={photos}>
      {pairedOpening && <div className={styles.opening}>
        <Spread rows={groups[0]}/>
        <Spread rows={groups[1]}/>
      </div>}
      {groups.slice(pairedOpening ? 2 : 0).map(rows => <Spread key={rows[0].id} rows={rows}/>)}
    </PhotoViewer>
    <footer className={styles.foot}>
      <PageTurn previous={is2025 ? {href:"/album/2024",label:"2024"} : {href:"/album/2025",label:"2025"}}
        next={is2025 ? {href:"/album/2026",label:"2026"} : {href:"/album/detalhes",label:"Pequenos detalhes"}}/>
    </footer>
  </article>;
}
