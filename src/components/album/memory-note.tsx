import type { ReactNode } from "react";
import type { Entry } from "@/lib/supabase/database";
import styles from "./memory-note.module.css";

export function MemoryNote({ entry, children, icon }: { entry: Entry; children?: ReactNode; icon?: ReactNode }) {
  return <details className={styles.note}>
    <summary><span>{icon}{entry.title}</span></summary>
    <div className={styles.inside}>
      {entry.body && <p>{entry.body}</p>}
      {children}
    </div>
  </details>;
}
