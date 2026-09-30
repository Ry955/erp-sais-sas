"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { createInventoryAction } from "./actions";
import { useState } from "react";

type Location = { id: string; name: string };

export function NewInventoryForm({ locations }: { locations: Location[] }) {
  const router   = useRouter();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(createInventoryAction, null);

  useEffect(() => {
    if (state && "id" in state) {
      router.push(`/inventaire/${state.id}`);
    }
  }, [state, router]);

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} size="sm" className="gap-2">
        <Plus size={16} /> Nouvel inventaire
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 flex flex-col gap-4">
        <h2 className="text-lg font-semibold">Nouvel inventaire</h2>

        {state && "error" in state && (
          <p className="text-sm text-red-600">{state.error}</p>
        )}

        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Dépôt *</label>
            <select name="locationId" className="border border-gray-300 rounded-lg px-3 py-2 text-sm" required>
              <option value="">Sélectionner un dépôt</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Type</label>
            <select name="type" className="border border-gray-300 rounded-lg px-3 py-2 text-sm">
              <option value="FULL">Complet (tous les articles)</option>
              <option value="ROTATING">Tournant (article par article)</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Notes</label>
            <textarea
              name="notes"
              rows={2}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
              placeholder="Observations éventuelles..."
            />
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" className="flex-1" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button type="submit" disabled={pending} className="flex-1">
              {pending ? "Création..." : "Créer l'inventaire"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
