import Image from "next/image";
import type { Entry } from "@/lib/supabase/database";
import { PageTurn, Poem } from "./chapter-paper";
import { Entries } from "./entries";
import { MemoryNote } from "./memory-note";
import styles from "./little-details.module.css";

export function LittleDetails({ entries }: { entries: Entry[] }) {
  return (
    <article className={styles.page} data-chapter="detalhes">
      <div className={styles.paper}>
        <h1>Os pequenos detalhes que amo em você</h1>
        <Image
          className={styles.flowers}
          src="/arte/lirio-e-rosa.webp"
          alt="Lírio branco e rosa vermelha unidos por um laço bordô."
          width={820}
          height={1230}
          sizes="(max-width: 600px) 36vw, 310px"
        />
        {entries.map(entry => {
          if (entry.kind === "poem") return <Poem key={entry.id} entry={entry} />;
          if (entry.kind === "note") return <MemoryNote key={entry.id} entry={entry} />;
          return <Entries key={entry.id} entries={[entry]} />;
        })}
      </div>
      <PageTurn
        previous={{ href: "/album/2026", label: "2026" }}
        next={{ href: "/album/trilha-sonora", label: "Trilha sonora" }}
      />
    </article>
  );
}
