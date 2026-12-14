import { LogOut, Heart } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/actions";
import { TurtleMark, UniverseMark } from "./marks";

export function Header() {
  return <header className="masthead">
    <div className="frame-row">
      <Link className="wordmark" href="/album" aria-label="Nosso Pequeno Universo, início">
        <UniverseMark /><span>Nosso Pequeno Universo</span>
      </Link>
      <form action={signOut}>
        <button className="exit-button" type="submit"><LogOut size={14} />Sair do álbum</button>
      </form>
    </div>
  </header>;
}

export function Footer() {
  return <footer className="colophon">
    <div className="frame-row">
      <span className="since"><TurtleMark />Desde 05.12.2023</span>
      <Heart className="footer-heart" size={15} strokeWidth={1.4} aria-hidden="true" />
      <span className="year-range">2023 <span aria-hidden="true">—</span> 2026</span>
    </div>
  </footer>;
}
