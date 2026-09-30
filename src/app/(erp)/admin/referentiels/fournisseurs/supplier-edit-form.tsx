"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2, Save } from "lucide-react";
import { updateSupplierAction } from "../actions";

type Result = { success: true } | { error: string } | null;
const INIT: Result = null;

interface Supplier {
  id:          string;
  name:        string;
  email:       string | null;
  phone:       string | null;
  address:     string | null;
  paymentTerms: number;
}

interface Props {
  supplier: Supplier;
}

export function SupplierEditForm({ supplier }: Props) {
  const action = updateSupplierAction.bind(null, supplier.id);
  const [state, formAction, isPending] = useActionState(action, INIT);

  return (
    <details className="min-w-64">
      <summary className="cursor-pointer text-sm text-blue-600 hover:text-blue-800 font-medium">
        Modifier
      </summary>
      <form action={formAction} className="mt-3 space-y-3 bg-gray-50 rounded-lg p-3">
        <div className="space-y-1">
          <Label className="text-xs">Nom</Label>
          <Input name="name" defaultValue={supplier.name} className="h-8 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-xs">Email</Label>
            <Input name="email" defaultValue={supplier.email ?? ""} className="h-8 text-sm" />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Téléphone</Label>
            <Input name="phone" defaultValue={supplier.phone ?? ""} className="h-8 text-sm" />
          </div>
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Adresse</Label>
          <Input name="address" defaultValue={supplier.address ?? ""} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Délai paiement (jours)</Label>
          <Input name="paymentTerms" type="number" defaultValue={supplier.paymentTerms} className="h-8 text-sm" />
        </div>
        {state && "error" in state && state.error && (
          <p className="text-xs text-red-500">{state.error}</p>
        )}
        <Button type="submit" size="sm" disabled={isPending} className="gap-1 h-8 w-full">
          {isPending ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
          Enregistrer
        </Button>
      </form>
    </details>
  );
}
