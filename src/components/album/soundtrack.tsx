"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import type { Entry } from "@/lib/supabase/database";
import { PageTurn } from "./chapter-paper";
import { Entries } from "./entries";
import styles from "./soundtrack.module.css";

function number(index: number) {
  return String(index + 1).padStart(2, "0");
}

function RecordPlayer({ tracks }: { tracks: Entry[] }) {
  const [selected, select] = useState(0);
  const index = selected < tracks.length ? selected : 0;
  const track = tracks[index];
  const direct = track.track_url?.match(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/)?.[0];
  const search = new URLSearchParams({ search_query: [track.title, track.body].filter(Boolean).join(" ") });

  return <>
    <div className={styles.studio}>
      <svg className={styles.notes} viewBox="0 0 100 80" aria-hidden="true" fill="currentColor">
        <path d="M16 45q-13-1-14 8t13 3q5-3 4-12l2-18q11 6 7 15 10-10-1-18l-7-8z"/>
        <path d="M54 28q-14 1-12 9t14-2l1-19 20-7-1 13q-14-1-12 8t15-1L81 1 55 10z"/>
        <path d="M64 67q-12 0-9 7t11-4l3-13q6 4 5 9 6-4-1-12l-5-5z"/>
      </svg>
      <button type="button" className={styles.vinyl}
        aria-label="Próxima faixa" onClick={() => select((index + 1) % tracks.length)}>
        <span className={styles.grooves} aria-hidden="true" style={{ transform: `rotate(${index * 64}deg)` }} />
        <span aria-hidden="true" className={styles.label} data-ink={index}>
          <span>Faixa</span>
          <strong>{number(index)}</strong>
        </span>
        <span className={styles.hint} aria-hidden="true">
          <svg viewBox="0 0 60 56" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M53 52Q15 49 10 5M4 20L10 4 23 14" />
          </svg>
          Próxima faixa
        </span>
      </button>
      <Image className={styles.phones} alt="" src="/arte/fones.webp" width={620} height={794}
        sizes="(max-width: 600px) 34vw, 220px" />
    </div>
    <div className={styles.sheet}>
      <fieldset className={styles.list}>
        <legend className="sr-only">Escolha uma faixa</legend>
        {tracks.map((item, i) => (
          <label className={styles.track} key={item.id}>
            <input type="radio" className="sr-only" name="faixa" value={item.id}
              checked={index === i} onChange={() => select(i)} />
            <span aria-hidden="true" className={styles.number}>{number(i)}</span>
            <span>{item.title}<small>{item.body}</small></span>
          </label>
        ))}
      </fieldset>
      <div className={styles.action} aria-live="polite" aria-atomic="true">
        <a target="_blank" rel="noopener noreferrer"
          aria-label={`${direct ? "Ouvir" : "Buscar"} ${track.title} de ${track.body} no YouTube em outra aba`}
          href={direct ?? `https://www.youtube.com/results?${search}`}>
          {direct ? "Ouvir" : "Buscar"} no YouTube
          <ArrowUpRight size={19} aria-hidden="true" />
        </a>
      </div>
    </div>
  </>;
}

export function Soundtrack({ entries }: { entries: Entry[] }) {
  const tracks = entries.filter(item => item.kind === "track" && item.title);
  const extra = entries.filter(item => !tracks.includes(item));
  return <article className={styles.page} data-chapter="trilha-sonora">
    <div className={styles.spread}>
      <h1>Nossa <em>trilha sonora</em></h1>
      {tracks.length > 0 && <RecordPlayer tracks={tracks} />}
    </div>
    {extra.length > 0 && <Entries entries={extra} />}
    <PageTurn
      previous={{ href: "/album/detalhes", label: "Pequenos detalhes" }}
      next={{ href: "/album/sonhos", label: "Sonhos" }}
    />
  </article>;
}
