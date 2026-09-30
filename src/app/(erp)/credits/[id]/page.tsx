import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { getCreditById } from "@/services/credit.service";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { Badge } from "@/components/ui/badge";
import { CreditInstallmentTable } from "./credit-installment-table";

interface PageProps {
  params: Promise<{ id: string }>;
}

const STATUS_LABELS: Record<string, string> = {
  ACTIVE:    "En cours",
  PAID:      "Soldé",
  DEFAULTED: "Impayé",
  CANCELLED: "Annulé",
};

export default async function CreditDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();
  await requirePermission("credits:view");

  const credit   = await getCreditById(id);
  if (!credit) notFound();

  const canManage = hasPermission(session?.user?.systemRole, "credits:manage");
  const total     = Number(credit.totalAmount);
  const paid      = Number(credit.paidAmount);
  const remaining = total - paid;
  const progress  = Math.round((paid / total) * 100);

  return (
    <>
      <Header title={`Crédit — ${credit.reference}`} />
      <div className="p-6 max-w-4xl space-y-6">
        {/* Summary card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-sm text-gray-400 font-mono">{credit.reference}</p>
              <h2 className="text-xl font-bold text-gray-900 mt-1">
                {credit.customer.firstName} {credit.customer.lastName}
              </h2>
              {credit.customer.phone && (
                <p className="text-sm text-gray-500">{credit.customer.phone}</p>
              )}
            </div>
            <span className={`px-3 py-1 rounded-full text-sm font-medium ${
              credit.status === "PAID"      ? "bg-green-100 text-green-700" :
              credit.status === "ACTIVE"    ? "bg-blue-100 text-blue-700" :
              credit.status === "DEFAULTED" ? "bg-red-100 text-red-700" :
              "bg-gray-100 text-gray-600"
            }`}>
              {STATUS_LABELS[credit.status]}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-4">
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Total</p>
              <p className="text-xl font-bold text-gray-900">{total.toFixed(2)} €</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Payé</p>
              <p className="text-xl font-bold text-green-600">{paid.toFixed(2)} €</p>
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Restant</p>
              <p className="text-xl font-bold text-orange-600">{remaining.toFixed(2)} €</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="w-full bg-gray-100 rounded-full h-3">
            <div
              className="bg-green-500 h-3 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-1">{progress}% remboursé</p>

          {credit.notes && (
            <p className="mt-4 text-sm text-gray-500 border-t border-gray-100 pt-4">{credit.notes}</p>
          )}
        </div>

        {/* Installments table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Échéancier</h3>
          </div>
          <CreditInstallmentTable
            creditId={id}
            installments={credit.installments.map((i) => ({
              ...i,
              amount:     Number(i.amount),
              paidAmount: i.paidAmount ? Number(i.paidAmount) : null,
              dueDate:    i.dueDate.toISOString(),
              paidAt:     i.paidAt?.toISOString() ?? null,
            }))}
            canManage={canManage}
          />
        </div>
      </div>
    </>
  );
}
