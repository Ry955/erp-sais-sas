"use client";

import { useActionState } from "react";
import { changePasswordAction } from "./actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";

export function ChangePasswordForm({ requireCurrentPassword }: { requireCurrentPassword?: boolean }) {
  const [state, action, isPending] = useActionState(changePasswordAction, null);

  return (
    <form action={action} className="space-y-5">
      {state?.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 flex items-center gap-2">
          <AlertCircle size={16} />
          {state.error}
        </div>
      )}

      {requireCurrentPassword && (
        <div className="space-y-1.5">
          <Label htmlFor="currentPassword">Mot de passe actuel</Label>
          <Input
            id="currentPassword"
            name="currentPassword"
            type="password"
            placeholder="Votre mot de passe actuel"
            autoComplete="current-password"
            required
          />
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="newPassword">Nouveau mot de passe</Label>
        <Input
          id="newPassword"
          name="newPassword"
          type="password"
          placeholder="8 caractères minimum"
          autoComplete="new-password"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirm">Confirmer le mot de passe</Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          placeholder="Répétez le mot de passe"
          autoComplete="new-password"
          required
        />
      </div>

      <Button type="submit" disabled={isPending} className="w-full gap-2">
        {isPending
          ? <><Loader2 size={16} className="animate-spin" /> Enregistrement…</>
          : <><ShieldCheck size={16} /> Enregistrer mon mot de passe</>}
      </Button>
    </form>
  );
}
