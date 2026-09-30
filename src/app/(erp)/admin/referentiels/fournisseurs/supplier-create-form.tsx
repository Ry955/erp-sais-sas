"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Plus } from "lucide-react";

type Result = { success: true } | { error: string } | null;
const INIT: Result = null;

interface Props {
  action: (prev: Result, data: FormData) => Promise<Result>;
}

export function SupplierCreateForm({ action }: Props) {
  const [state, formAction, isPending] = useActionState(action, INIT);

  return (
    <form action={formAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Code <span className="text-red-500">*</span></Label>
          <Input name="code" placeholder="Ex: FOURNISS-001" required />
        </div>
        <div className="space-y-1">
          <Label>Nom <span className="text-red-500">*</span></Label>
          <Input name="name" placeholder="Nom du fournisseur" required />
        </div>
        <div className="space-y-1">
          <Label>Email</Label>
          <Input name="email" type="email" placeholder="contact@fournisseur.com" />
        </div>
        <div className="space-y-1">
          <Label>Téléphone</Label>
          <Input name="phone" placeholder="+33 1 23 45 67 89" />
        </div>
        <div className="space-y-1">
          <Label>Adresse</Label>
          <Input name="address" placeholder="Adresse complète" />
        </div>
        <div className="space-y-1">
          <Label>Délai paiement (jours)</Label>
          <Input name="paymentTerms" type="number" defaultValue="30" min="0" />
        </div>
      </div>
      {state && "error" in state && state.error && (
        <p className="text-sm text-red-500">{state.error}</p>
      )}
      <Button type="submit" disabled={isPending} className="gap-2">
        {isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
        Créer le fournisseur
      </Button>
    </form>
  );
}
