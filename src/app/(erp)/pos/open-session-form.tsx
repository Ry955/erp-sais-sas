"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { openSessionAction } from "./actions";

interface Props {
  registers: { id: string; name: string; location: { name: string } }[];
}

export function OpenSessionForm({ registers }: Props) {
  const router    = useRouter();
  const [registerId, setRegisterId]     = useState(registers[0]?.id ?? "");
  const [openingAmount, setOpeningAmount] = useState("0");
  const [error, setError]   = useState<string | null>(null);
  const [isPending, start]  = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await openSessionAction(registerId, parseFloat(openingAmount));
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
      <h2 className="font-semibold text-gray-800">Ouvrir une session de caisse</h2>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">{error}</div>
      )}

      <div className="space-y-1.5">
        <Label>Caisse *</Label>
        <select
          value={registerId}
          onChange={(e) => setRegisterId(e.target.value)}
          className="w-full h-9 px-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {registers.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} — {r.location.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <Label>Fond de caisse (€)</Label>
        <Input
          type="number"
          step="0.01"
          min="0"
          value={openingAmount}
          onChange={(e) => setOpeningAmount(e.target.value)}
        />
      </div>

      <Button type="submit" disabled={isPending || !registerId}>
        {isPending ? "Ouverture..." : "Ouvrir la session"}
      </Button>
    </form>
  );
}
