import { Contents } from "@/components/album/contents";
import { Footer, Header } from "@/components/identity/site-frame";
import { requireAlbumAccess } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AlbumLayout({ children }: { children: React.ReactNode }) {
  await requireAlbumAccess();
  return <div className="site-shell">
    <Header />
    <div className="album-layout"><Contents /><main className="scrap-page" id="conteudo">{children}</main></div>
    <Footer />
  </div>;
}
