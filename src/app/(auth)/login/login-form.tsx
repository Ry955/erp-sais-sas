"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2, LogIn } from "lucide-react";

export function LoginForm({ changed }: { changed?: boolean }) {
  const [state, action, isPending] = useActionState(loginAction, null);

  return (
    <form action={action} className="space-y-5">
      {changed && (
        <div className="bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg px-4 py-3">
          Mot de passe modifié. Connectez-vous avec votre nouveau mot de passe.
        </div>
      )}
      {state?.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 flex items-center gap-2">
          <AlertCircle size={16} />
          {state.error}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="login">Email ou pseudo</Label>
        <Input
          id="login"
          name="login"
          type="text"
          placeholder="jean.dupont@entreprise.fr"
          autoComplete="username"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Mot de passe</Label>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
        />
      </div>

      <Button type="submit" disabled={isPending} className="w-full gap-2">
        {isPending
          ? <><Loader2 size={16} className="animate-spin" /> Connexion en cours…</>
          : <><LogIn size={16} /> Se connecter</>}
      </Button>

      <p className="text-xs text-center text-gray-400">
        Mot de passe oublié ? Contactez votre administrateur.
      </p>
    </form>
  );
}
