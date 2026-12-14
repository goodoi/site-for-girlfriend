import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { cookieOptions, getConfig } from "./config";
import type { Database } from "./database";

export async function getSupabase(writable = false) {
  const config = getConfig();
  if (!config) return null;

  const jar = await cookies();
  return createServerClient<Database>(config.url, config.key, {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(changes) {
        // O proxy persiste renovações durante a renderização de Server Components.
        if (writable) changes.forEach(({ name, value, options }) => jar.set(name, value, options));
      },
    },
  });
}

export const albumAccess = cache(async () => {
  const db = await getSupabase();
  if (!db) return null;
  const { data: { user }, error } = await db.auth.getUser();
  if (error || !user) return null;
  const { data: member } = await db.from("album_members")
    .select("user_id").eq("user_id", user.id).maybeSingle();
  return member ? db : null;
});

export async function requireAlbumAccess() {
  const db = await albumAccess();
  if (!db) redirect("/");
  return db;
}
