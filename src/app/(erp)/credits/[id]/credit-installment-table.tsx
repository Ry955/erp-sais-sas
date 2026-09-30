"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { payInstallmentAction } from "../actions";
import { CheckCircle, Clock, AlertTriangle } from "lucide-react";

interface Installment {
  id:         string;
  dueDate:    string;
  amount:     number;
  paidAt:     string | null;
  paidAmount: number | null;
  status:     string;
}

interface Props {
  creditId:     string;
  installments: Installment[];
  canManage:    boolean;
}

const today = new Date();
today.setHours(0, 0, 0, 0);

export function CreditInstallmentTable({ creditId, installments, canManage }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handlePay(inst: Installment) {
    if (!confirm(`Marquer la mensualité de ${inst.amount.toFixed(2)} € comme payée ?`)) return;
    startTransition(async () => {
      await payInstallmentAction(inst.id, creditId);
      router.refresh();
    });
  }

  return (
    <table className="w-full text-sm">
      <thead className="bg-gray-50">
        <tr>
          <th className="px-4 py-3 text-left font-medium text-gray-600">#</th>
          <th className="px-4 py-3 text-left font-medium text-gray-600">Échéance</th>
          <th className="px-4 py-3 text-right font-medium text-gray-600">Montant</th>
          <th className="px-4 py-3 text-left font-medium text-gray-600">Statut</th>
          <th className="px-4 py-3 text-left font-medium text-gray-600">Payé le</th>
          {canManage && <th className="px-4 py-3"></th>}
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {installments.map((inst, idx) => {
          const dueDate = new Date(inst.dueDate);
          const isLate  = inst.status === "PENDING" && dueDate < today;
          return (
            <tr key={inst.id} className={`hover:bg-gray-50 ${isLate ? "bg-red-50" : ""}`}>
              <td className="px-4 py-3 text-gray-400">{idx + 1}</td>
              <td className="px-4 py-3">
                {dueDate.toLocaleDateString("fr-FR")}
              </td>
              <td className="px-4 py-3 text-right font-semibold">
                {inst.amount.toFixed(2)} €
              </td>
              <td className="px-4 py-3">
                {inst.status === "PAID" ? (
                  <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
                    <CheckCircle size={14} /> Payée
                  </span>
                ) : isLate ? (
                  <span className="flex items-center gap-1 text-red-600 text-xs font-medium">
                    <AlertTriangle size={14} /> En retard
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-gray-500 text-xs">
                    <Clock size={14} /> En attente
                  </span>
                )}
              </td>
              <td className="px-4 py-3 text-gray-400 text-xs">
                {inst.paidAt ? new Date(inst.paidAt).toLocaleDateString("fr-FR") : "—"}
              </td>
              {canManage && (
                <td className="px-4 py-3">
                  {inst.status === "PENDING" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs"
                      disabled={isPending}
                      onClick={() => handlePay(inst)}
                    >
                      Marquer payée
                    </Button>
                  )}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
