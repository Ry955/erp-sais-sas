"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { validateTransferAction, refuseTransferAction } from "./actions";
import { CheckCircle, XCircle } from "lucide-react";

interface Transfer {
  id:        string;
  amount:    unknown;
  createdAt: Date;
  session:   {
    user:     { firstName: string; lastName: string };
    register: { name: string };
  };
}

interface Props {
  transfers: Transfer[];
}

export function TransferPanel({ transfers }: Props) {
  const router = useRouter();
  const [isPending, start] = useTransition();

  function handleValidate(id: string) {
    const note = prompt("Note pour la validation (optionnel):");
    start(async () => {
      await validateTransferAction(id, note ?? undefined);
      router.refresh();
    });
  }

  function handleRefuse(id: string) {
    const note = prompt("Raison du refus :");
    if (note === null) return;
    start(async () => {
      await refuseTransferAction(id, note);
      router.refresh();
    });
  }

  return (
    <div className="bg-white rounded-xl border border-orange-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-orange-50 border-b border-orange-200">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-orange-700">Caissier</th>
            <th className="px-4 py-3 text-left font-medium text-orange-700">Caisse</th>
            <th className="px-4 py-3 text-right font-medium text-orange-700">Montant</th>
            <th className="px-4 py-3 text-left font-medium text-orange-700">Envoyé le</th>
            <th className="px-4 py-3"></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-orange-100">
          {transfers.map((t) => (
            <tr key={t.id} className="hover:bg-orange-50">
              <td className="px-4 py-3 font-medium">
                {t.session.user.firstName} {t.session.user.lastName}
              </td>
              <td className="px-4 py-3 text-gray-600">{t.session.register.name}</td>
              <td className="px-4 py-3 text-right font-bold text-gray-900">
                {Number(t.amount).toFixed(2)} €
              </td>
              <td className="px-4 py-3 text-gray-500">
                {new Date(t.createdAt).toLocaleDateString("fr-FR", {
                  day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
                })}
              </td>
              <td className="px-4 py-3">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleValidate(t.id)}
                    className="bg-green-600 hover:bg-green-700 text-white"
                  >
                    <CheckCircle size={14} className="mr-1" />
                    Valider
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isPending}
                    onClick={() => handleRefuse(t.id)}
                    className="border-red-300 text-red-600 hover:bg-red-50"
                  >
                    <XCircle size={14} className="mr-1" />
                    Refuser
                  </Button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
