import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import type { Entry } from "@/lib/supabase/database";
import type { Photo } from "./photo-viewer";
import styles from "./school-pages.module.css";

export function photoOf(entry: Entry): Photo {
  return {
    id: entry.id, alt: entry.photo_alt || "Fotografia do álbum",
    width: entry.photo_width ?? 800, height: entry.photo_height ?? 800,
  };
}

export function Poem({ entry }: { entry: Entry }) {
  return <figure className={styles.poem}>
    <figcaption>{entry.title}</figcaption>
    <blockquote>{entry.body}</blockquote>
  </figure>;
}

type PageLink = { href: string; label: string };

export function PageTurn({ previous, next }: { previous: PageLink; next: PageLink }) {
  return <nav className={styles.turn} aria-label="Virar a página">
    <Link href={previous.href} prefetch={false}><ArrowLeft size={16}/>{previous.label}</Link>
    <Link href={next.href} prefetch={false}>{next.label}<ArrowRight size={16}/></Link>
  </nav>;
}
