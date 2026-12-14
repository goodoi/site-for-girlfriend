"use server";

import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase/server";

export type LoginState = { message: string; username: string };

export async function signIn(_: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = form.get("password");
  if (!/^[a-z0-9][a-z0-9._-]{0,63}$/.test(username) ||
      typeof password !== "string" || !password || password.length > 4096) {
    return { username: username.slice(0, 64), message: "Confira o usuário e preencha a senha." };
  }
  const db = await getSupabase(true);
  if (!db) return { username, message: "O acesso ao álbum ainda não foi configurado." };
  const unavailable = { username, message: "Não foi possível conectar ao álbum. Tente novamente em instantes." };
  try {
    const { data, error } = await db.auth.signInWithPassword({ email: `${username}@album.invalid`, password });
    if (error?.status === 429) return { username, message: "Muitas tentativas. Aguarde um pouco antes de tentar de novo." };
    if (error && (!error.status || error.status >= 500)) return unavailable;
    const denied = { username, message: "Acesso não autorizado. Confira seu usuário e sua senha." };
    if (error || !data.user) return denied;
    const { data: member, error: dbError } = await db.from("album_members")
      .select("user_id").eq("user_id", data.user.id).maybeSingle();
    if (!member) {
      await db.auth.signOut({ scope: "local" });
      return dbError ? unavailable : denied;
    }
  } catch {
    return unavailable;
  }
  redirect("/album");
}

export async function signOut() {
  const db = await getSupabase(true);
  if (db) {
    const { error } = await db.auth.signOut({ scope: "local" });
    if (error) throw new Error("Não foi possível encerrar a sessão. Tente novamente.");
  }
  redirect("/");
}
