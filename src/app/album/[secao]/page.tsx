import { notFound } from "next/navigation";
import { PageTurn } from "@/components/album/chapter-paper";
import { December } from "@/components/album/december";
import { Prologue } from "@/components/album/prologue";
import { FirstYear } from "@/components/album/first-year";
import { YearCollage } from "@/components/album/year-collage";
import { LittleDetails } from "@/components/album/little-details";
import { Soundtrack } from "@/components/album/soundtrack";
import { DreamBoard } from "@/components/album/dream-board";
import { Entries } from "@/components/album/entries";
import { Envelope } from "@/components/album/envelope";
import { Star } from "@/components/identity/marks";
import { sections } from "@/lib/sections";
import { requireAlbumAccess } from "@/lib/supabase/server";

type Props = { params: Promise<{ secao: string }> };

export default async function SectionPage({ params }: Props) {
  const db = await requireAlbumAccess();
  const { secao } = await params;
  const section = sections.find(s => s.slug === secao);
  if (!section) notFound();
  const { data, error } = await db.from("album_entries")
    .select("*")
    .eq("section", section.slug).order("position").order("id");
  if (error) throw new Error("Falha na leitura da página.");

  if (secao === "prologo") return <Prologue entries={data}/>;
  if (secao === "2023") return <December entries={data}/>;
  if (secao === "2024") return <FirstYear entries={data}/>;
  if (secao === "2025" || secao === "2026") return <YearCollage entries={data} year={secao}/>;
  if (secao === "detalhes") return <LittleDetails entries={data}/>;
  if (secao === "trilha-sonora") return <Soundtrack entries={data}/>;
  if (secao === "sonhos") return <DreamBoard entries={data}/>;
  if (secao === "carta") return <Envelope
    dates={<><time dateTime="2023-12-05">05.12.2023</time><Star /><time dateTime="2026-12-05">05.12.2026</time></>}
    navigation={<PageTurn previous={{ href: "/album/sonhos", label: "Sonhos" }}
      next={{ href: "/album", label: "Voltar ao início" }} />}>
    {data.length ? <Entries entries={data} /> : null}
  </Envelope>;
  notFound();
}
