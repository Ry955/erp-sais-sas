"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle, Save } from "lucide-react";
import { updateLineAction, validateInventoryAction } from "../actions";
import { useRouter } from "next/navigation";

type Line = {
  id:          string;
  code:        string;
  designation: string;
  systemQty:   number;
  countedQty:  number;
  variance:    number;
};

export function InventoryCountTable({
  lines,
  inventoryId,
  canEdit,
}: {
  lines:       Line[];
  inventoryId: string;
  canEdit:     boolean;
}) {
  const router               = useRouter();
  const [pending, startTransition] = useTransition();
  const [counts, setCounts]  = useState<Record<string, number>>(
    Object.fromEntries(lines.map((l) => [l.id, l.countedQty]))
  );
  const [saved, setSaved]    = useState<Record<string, boolean>>({});
  const [error, setError]    = useState<string | null>(null);

  function handleChange(lineId: string, value: string) {
    setCounts((prev) => ({ ...prev, [lineId]: Number(value) }));
    setSaved((prev) => ({ ...prev, [lineId]: false }));
  }

  function saveLine(lineId: string) {
    startTransition(async () => {
      const res = await updateLineAction(lineId, counts[lineId] ?? 0);
      if ("error" in res) { setError(res.error ?? null); return; }
      setSaved((prev) => ({ ...prev, [lineId]: true }));
    });
  }

  function handleValidate() {
    if (!confirm("Valider l'inventaire ? Cette action est définitive.")) return;
    startTransition(async () => {
      const res = await validateInventoryAction(inventoryId);
      if ("error" in res) { setError(res.error ?? null); return; }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-600">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Code</th>
              <th className="px-4 py-3 text-left font-medium text-gray-600">Désignation</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Qté système</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Qté comptée</th>
              <th className="px-4 py-3 text-right font-medium text-gray-600">Écart</th>
              {canEdit && <th className="px-4 py-3"></th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {lines.map((line) => {
              const counted  = counts[line.id] ?? 0;
              const variance = counted - line.systemQty;
              const hasEcart = variance !== 0;

              return (
                <tr key={line.id} className={hasEcart ? "bg-orange-50" : ""}>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{line.code}</td>
                  <td className="px-4 py-3 font-medium">{line.designation}</td>
                  <td className="px-4 py-3 text-right text-gray-600">{line.systemQty.toFixed(2)}</td>
                  <td className="px-4 py-3 text-right">
                    {canEdit ? (
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={counted}
                        onChange={(e) => handleChange(line.id, e.target.value)}
                        className="w-24 border border-gray-300 rounded-lg px-2 py-1 text-right text-sm"
                      />
                    ) : (
                      <span>{line.countedQty.toFixed(2)}</span>
                    )}
                  </td>
                  <td className={`px-4 py-3 text-right font-semibold ${variance > 0 ? "text-green-600" : variance < 0 ? "text-red-600" : "text-gray-400"}`}>
                    {variance > 0 ? `+${variance.toFixed(2)}` : variance.toFixed(2)}
                  </td>
                  {canEdit && (
                    <td className="px-4 py-3 text-right">
                      {saved[line.id] ? (
                        <CheckCircle size={16} className="text-green-500 inline" />
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => saveLine(line.id)}
                          disabled={pending}
                          className="gap-1 text-xs"
                        >
                          <Save size={12} /> Enregistrer
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <Button onClick={handleValidate} disabled={pending} className="gap-2">
            <CheckCircle size={16} /> Valider l&apos;inventaire
          </Button>
        </div>
      )}
    </div>
  );
}
