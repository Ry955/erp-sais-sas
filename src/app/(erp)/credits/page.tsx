import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { listCredits } from "@/services/credit.service";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Plus, ChevronLeft, ChevronRight } from "lucide-react";

const STATUS_LABELS: Record<string, string> = {
  ACTIVE:    "En cours",
  PAID:      "Soldé",
  DEFAULTED: "Impayé",
  CANCELLED: "Annulé",
};
const STATUS_COLORS: Record<string, string> = {
  ACTIVE:    "bg-blue-100 text-blue-700",
  PAID:      "bg-green-100 text-green-700",
  DEFAULTED: "bg-red-100 text-red-700",
  CANCELLED: "bg-gray-100 text-gray-600",
};

interface PageProps {
  searchParams: Promise<{ search?: string; page?: string; overdue?: string }>;
}

export default async function CreditsPage({ searchParams }: PageProps) {
  const session = await auth();
  await requirePermission("credits:view");

  const { search: rawSearch, page: pageStr, overdue } = await searchParams;
  const search      = rawSearch?.slice(0, 200);
  const page        = Math.max(1, Math.min(10000, parseInt(pageStr ?? "1") || 1));
  const overdueOnly = overdue === "1";
  const canCreate   = hasPermission(session?.user?.systemRole, "credits:create");
  const { credits, total, totalPages } = await listCredits(search, page, 50, overdueOnly);

  return (
    <>
      <Header title="Crédits clients" />
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{total} crédit(s)</p>
          {canCreate && (
            <Link href="/credits/new" className={buttonVariants({ size: "sm" })}>
              <Plus size={16} className="mr-2" />
              Nouveau crédit
            </Link>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <form method="GET">
              <input
                name="search"
                defaultValue={search}
                placeholder="Rechercher par référence ou client..."
                className="w-full max-w-sm px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </form>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Référence</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Client</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Montant total</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Payé</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Restant</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Mensualités</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Statut</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {credits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-400">
                    Aucun crédit trouvé
                  </td>
                </tr>
              ) : (
                credits.map((c) => {
                  const paid    = Number(c.paidAmount);
                  const total   = Number(c.totalAmount);
                  const remaining = total - paid;
                  const paidInst  = c.installments.filter((i) => i.status === "PAID").length;
                  return (
                    <tr key={c.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-blue-700">
                        {c.reference}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {c.customer.firstName} {c.customer.lastName}
                        <span className="ml-1 text-xs text-gray-400">({c.customer.code})</span>
                      </td>
                      <td className="px-4 py-3 text-right">{total.toFixed(2)} €</td>
                      <td className="px-4 py-3 text-right text-green-600">{paid.toFixed(2)} €</td>
                      <td className="px-4 py-3 text-right font-semibold text-orange-600">
                        {remaining.toFixed(2)} €
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {paidInst}/{c.installments.length}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[c.status]}`}>
                          {STATUS_LABELS[c.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/credits/${c.id}`} className="text-xs text-blue-600 hover:underline">
                          Gérer
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-gray-500">Page {page} / {totalPages} — {total} crédit(s)</p>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Link
                    href={`/credits?${new URLSearchParams({ ...(search ? { search } : {}), ...(overdueOnly ? { overdue: "1" } : {}), page: String(page - 1) })}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <ChevronLeft size={16} />
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/credits?${new URLSearchParams({ ...(search ? { search } : {}), ...(overdueOnly ? { overdue: "1" } : {}), page: String(page + 1) })}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <ChevronRight size={16} />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
