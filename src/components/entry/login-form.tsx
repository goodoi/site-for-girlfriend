"use client";

import { useActionState, useState } from "react";
import { BookOpen, Eye, EyeOff, LoaderCircle, LockKeyhole, UserRound } from "lucide-react";
import { signIn } from "@/app/actions";

export function LoginForm() {
  const [visible, setVisible] = useState(false);
  const [state, action, pending] = useActionState(signIn, { message: "", username: "" });
  return <form action={action} className="login-form">
    <div className="form-field">
      <label htmlFor="username">Usuário</label>
      <div className="input-row">
        <UserRound aria-hidden="true" /><input type="text" id="username" name="username" required maxLength={64} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} defaultValue={state.username} placeholder="Seu usuário do álbum" />
      </div>
    </div>
    <div className="form-field">
      <label htmlFor="password">Senha</label>
      <div className="input-row">
        <LockKeyhole aria-hidden="true" /><input type={visible ? "text" : "password"} id="password" name="password" required autoComplete="current-password" maxLength={4096} placeholder="Digite sua senha" />
        <button type="button" className="reveal" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar senha" : "Mostrar senha"} aria-controls="password">
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
    {state.message && <p className="form-message" role="alert">{state.message}</p>}
    <button className="primary-button" type="submit" disabled={pending}>
      {pending ? <LoaderCircle className="spin" /> : <BookOpen />} {pending ? "Abrindo…" : "Abrir o álbum"}
    </button>
  </form>;
}
