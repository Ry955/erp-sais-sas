"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createCreditAction } from "../actions";

interface Props {
  customers: { id: string; firstName: string; lastName: string; code: string }[];
}

export function NewCreditForm({ customers }: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createCreditAction, null);

  useEffect(() => {
    if (state?.success && state.id) {
      router.push(`/credits/${state.id}`);
    }
  }, [state, router]);

  return (
    <form action={formAction} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      {state?.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {state.error}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="customerId">Client *</Label>
        <select
          id="customerId"
          name="customerId"
          required
          className="w-full h-9 px-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">— Sélectionner un client —</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.firstName} {c.lastName} ({c.code})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="totalAmount">Montant total (€) *</Label>
          <Input id="totalAmount" name="totalAmount" type="number" step="0.01" min="1" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="installments">Nombre de mensualités *</Label>
          <Input id="installments" name="installments" type="number" min="1" max="60" defaultValue="3" required />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="startDate">Date de début *</Label>
        <Input
          id="startDate"
          name="startDate"
          type="date"
          defaultValue={new Date().toISOString().split("T")[0]}
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes</Label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="Conditions, garanties, observations..."
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Création..." : "Créer le crédit"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/credits")}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
