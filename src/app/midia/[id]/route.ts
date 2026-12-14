import { albumAccess } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
const missing = () => new NextResponse(null, { status: 404, headers });

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const db = await albumAccess();
  if (!db) return new NextResponse(null, { status: 401, headers });
  const { id } = await params;
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) return missing();
  const { data: entry } = await db.from("album_entries").select("photo_path, preview_path").eq("id", id).maybeSingle();
  if (!entry?.photo_path) return missing();
  const { data: photo, error } = await db.storage.from("album-privado").download(new URL(request.url).searchParams.get("tamanho") === "pagina" ? entry.preview_path ?? entry.photo_path : entry.photo_path);
  if (error || !photo || !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(photo.type)) {
    return missing();
  }
  return new NextResponse(photo, { headers: { ...headers, "Content-Type": photo.type } });
}
