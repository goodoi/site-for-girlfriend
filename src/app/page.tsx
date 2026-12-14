import { redirect } from "next/navigation";
import { UniverseMark } from "@/components/identity/marks";
import { AlbumArt } from "@/components/entry/album-art";
import { LoginForm } from "@/components/entry/login-form";
import { albumAccess } from "@/lib/supabase/server";
import "./entry.css";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await albumAccess()) redirect("/album");
  return <main id="conteudo" className="entry-layout">
    <div className="access-panel">
      <div className="entry-emblem"><UniverseMark /></div>
      <h1 className="cover-title">Nosso Pequeno <em>Universo</em></h1>
      <p className="form-intro">Entre para abrir o nosso álbum de memórias.</p>
      <LoginForm />
      <div className="login-hint">
        <p>Não sabe as credenciais é?kkkkk boa sorte meu amor.</p>
        <p>Pista 1: Procure no lugar onde o seu apelido foi gerado...</p>
      </div>
    </div>
    <AlbumArt />
  </main>;
}
