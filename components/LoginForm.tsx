"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/login/actions";
import { inputBase, primaryButton } from "./ui";

const initialState: SignInState = { error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div>
        <label htmlFor="email" className="mb-2 block text-[13px] font-semibold text-text-muted">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="toi@exemple.com"
          className={`${inputBase} w-full py-3`}
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-[13px] font-semibold text-text-muted">
          Mot de passe
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className={`${inputBase} w-full py-3`}
        />
      </div>

      {state.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className={`${primaryButton} mt-1.5 w-full py-3`}
      >
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
