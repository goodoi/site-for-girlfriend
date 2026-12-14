"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { sections } from "@/lib/sections";
import { Star } from "@/components/identity/marks";

export function Contents() {
  const path = usePathname();
  const [expanded, setExpanded] = useState(false);
  const pages = [{ href: "/album", name: "Introdução" }, ...sections.map(s => ({ href: "/album/" + s.slug, name: s.name }))];
  const current = pages.findIndex(page => path === page.href);
  return <aside className="contents" data-open={expanded}>
    <h2 className="contents-heading"><Star />Sumário</h2>
    <button className="contents-toggle" type="button" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-controls="sumario">
      Sumário do álbum
      <span aria-hidden="true">{String(current + 1).padStart(2, "0")} / {pages.length}</span>
      <ChevronDown size={17} />
    </button>
    <nav id="sumario" aria-label="Sumário do álbum">
      {pages.map((page, index) => <Link key={page.href} href={page.href} prefetch={false}
        aria-current={path === page.href ? "page" : undefined} onClick={() => setExpanded(false)}>
        <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>{page.name}
      </Link>)}
    </nav>
  </aside>;
}
