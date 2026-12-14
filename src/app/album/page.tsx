import { Intro } from "@/components/album/intro";
import { requireAlbumAccess } from "@/lib/supabase/server";

export const metadata = { title: "Introdução" };
export default async function AlbumIntroPage() {
  await requireAlbumAccess();
  return <Intro dateLabel="05 de dezembro de 2023" start={Date.UTC(2023, 11, 5)} />;
}
