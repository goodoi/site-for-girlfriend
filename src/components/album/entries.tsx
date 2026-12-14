import { Music2 } from "lucide-react";
import type { Entry } from "@/lib/supabase/database";
import { Polaroid } from "./polaroid";

export function Entries({ entries }: { entries: Entry[] }) {
  if (!entries.length) return <p className="blank-page">Esta página aguarda seu conteúdo.</p>;
  return <div className="entry-list">{entries.map(entry => <article key={entry.id}>
    {entry.title && <h2>{entry.title}</h2>}
    {entry.photo_path && <Polaroid id={entry.id} alt={entry.photo_alt ?? "Fotografia do álbum"} />}
    {entry.body && <p className="personal-text">{entry.body}</p>}
    {entry.track_url?.startsWith("https://") && <a className="track-link" href={entry.track_url} target="_blank" rel="noopener noreferrer">
      <Music2 size={17} />Ouvir faixa<span className="sr-only"> em outra aba</span>
    </a>}
  </article>)}</div>;
}
