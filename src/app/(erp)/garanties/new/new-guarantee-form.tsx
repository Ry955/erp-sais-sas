"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createGuaranteeAction } from "../actions";

interface Props {
  customers: { id: string; firstName: string; lastName: string; code: string }[];
  articles:  { id: string; designation: string; code: string }[];
}

export function NewGuaranteeForm({ customers, articles }: Props) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(createGuaranteeAction, null);

  useEffect(() => {
    if (state?.success && state.id) {
      router.push(`/garanties/${state.id}`);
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
        <Label htmlFor="brand">Marque *</Label>
        <Input id="brand" name="brand" placeholder="ex: Samsung, LG..." required />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="purchaseDate">Date d&apos;achat *</Label>
          <Input
            id="purchaseDate"
            name="purchaseDate"
            type="date"
            defaultValue={new Date().toISOString().split("T")[0]}
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="durationMonths">Durée (mois) *</Label>
          <Input
            id="durationMonths"
            name="durationMonths"
            type="number"
            min="1"
            max="120"
            defaultValue="12"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="customerId">Client (optionnel)</Label>
        <select
          id="customerId"
          name="customerId"
          className="w-full h-9 px-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">— Aucun client —</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.firstName} {c.lastName} ({c.code})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="articleId">Article (optionnel)</Label>
        <select
          id="articleId"
          name="articleId"
          className="w-full h-9 px-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">— Aucun article —</option>
          {articles.map((a) => (
            <option key={a.id} value={a.id}>
              {a.designation} ({a.code})
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="notes">Notes</Label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          placeholder="Conditions particulières, observations..."
        />
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Génération..." : "Créer le certificat"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/garanties")}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
