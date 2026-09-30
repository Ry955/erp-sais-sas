import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { listPendingTransfers, getOpenSession } from "@/services/pos.service";
import { CashSessionCard } from "./cash-session-card";
import { TransferPanel } from "./transfer-panel";
import { Banknote, TrendingUp, Clock } from "lucide-react";

export default async function CaissePage() {
  const session = await auth();
  await requirePermission("caisse:open");

  const canManage  = hasPermission(session?.user?.systemRole, "caisse:manage");
  const openSession = await getOpenSession(session!.user!.id!);

  const [pendingTransfers, recentSessions, transferStats] = await Promise.all([
    canManage ? listPendingTransfers() : [],
    prisma.cashSession.findMany({
      where:   canManage ? {} : { userId: session!.user!.id! },
      include: {
        user:     { select: { firstName: true, lastName: true } },
        register: { select: { name: true } },
        sales:    { select: { total: true } },
        transfers: { select: { amount: true, status: true } },
      },
      orderBy: { openedAt: "desc" },
      take:    20,
    }),
    canManage ? prisma.cashTransfer.groupBy({
      by:     ["status"],
      _sum:   { amount: true },
      _count: { id: true },
    }) : [],
  ]);

  const validatedTotal = transferStats.find((s) => s.status === "VALIDATED")?._sum.amount ?? 0;
  const pendingTotal   = transferStats.find((s) => s.status === "PENDING")?._sum.amount ?? 0;
  const pendingCount   = transferStats.find((s) => s.status === "PENDING")?._count.id ?? 0;

  return (
    <>
      <Header title="Gestion de caisse" />
      <div className="p-6 flex flex-col gap-6">
        {/* Open session card */}
        {openSession && (
          <CashSessionCard session={{
            id:            openSession.id,
            openingAmount: Number(openSession.openingAmount),
            openedAt:      openSession.openedAt,
            register:      { name: openSession.register.name },
          }} />
        )}

        {/* Manager balance overview */}
        {canManage && (
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center gap-2 mb-1">
                <Banknote size={16} className="text-green-500" />
                <p className="text-xs text-gray-500 uppercase tracking-wide">Solde validé</p>
              </div>
              <p className="text-2xl font-bold text-green-700">{Number(validatedTotal).toFixed(2)} €</p>
              <p className="text-xs text-gray-400 mt-1">Total des transferts validés</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center gap-2 mb-1">
                <Clock size={16} className="text-orange-500" />
                <p className="text-xs text-gray-500 uppercase tracking-wide">En attente</p>
              </div>
              <p className="text-2xl font-bold text-orange-600">{Number(pendingTotal).toFixed(2)} €</p>
              <p className="text-xs text-gray-400 mt-1">{pendingCount} transfert{pendingCount > 1 ? "s" : ""} à valider</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp size={16} className="text-blue-500" />
                <p className="text-xs text-gray-500 uppercase tracking-wide">Total perçu</p>
              </div>
              <p className="text-2xl font-bold text-blue-700">
                {(Number(validatedTotal) + Number(pendingTotal)).toFixed(2)} €
              </p>
              <p className="text-xs text-gray-400 mt-1">Validé + en attente</p>
            </div>
          </div>
        )}

        {/* Pending transfers — manager view */}
        {canManage && pendingTransfers.length > 0 && (
          <div>
            <h2 className="font-semibold text-gray-800 mb-3">Transferts en attente</h2>
            <TransferPanel transfers={pendingTransfers.map((t) => ({
              id:        t.id,
              amount:    Number(t.amount),
              createdAt: t.createdAt,
              session:   t.session,
            }))} />
          </div>
        )}

        {/* Sessions history */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Historique des sessions</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Caisse</th>
                {canManage && <th className="px-4 py-3 text-left font-medium text-gray-600">Caissier</th>}
                <th className="px-4 py-3 text-left font-medium text-gray-600">Ouverture</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Fond initial</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Ventes</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Clôture</th>
                <th className="px-4 py-3 text-right font-medium text-gray-600">Écart</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {recentSessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                    Aucune session
                  </td>
                </tr>
              ) : (
                recentSessions.map((s) => {
                  const salesTotal = s.sales.reduce((sum, sale) => sum + Number(sale.total), 0);
                  const hasTransfer = s.transfers.some((t) => t.status === "VALIDATED");
                  return (
                    <tr key={s.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium">{s.register.name}</td>
                      {canManage && (
                        <td className="px-4 py-3 text-gray-600">
                          {s.user.firstName} {s.user.lastName}
                        </td>
                      )}
                      <td className="px-4 py-3 text-gray-500">
                        {new Date(s.openedAt).toLocaleDateString("fr-FR", {
                          day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
                        })}
                      </td>
                      <td className="px-4 py-3 text-right">{Number(s.openingAmount).toFixed(2)} €</td>
                      <td className="px-4 py-3 text-right text-green-600">{salesTotal.toFixed(2)} €</td>
                      <td className="px-4 py-3 text-right">
                        {s.closingAmount ? `${Number(s.closingAmount).toFixed(2)} €` : "—"}
                      </td>
                      <td className={`px-4 py-3 text-right font-medium ${
                        !s.variance ? "" :
                        Number(s.variance) === 0 ? "text-green-600" :
                        Number(s.variance) > 0 ? "text-blue-600" : "text-red-600"
                      }`}>
                        {s.variance ? `${Number(s.variance) > 0 ? "+" : ""}${Number(s.variance).toFixed(2)} €` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          s.status === "OPEN"   ? "bg-green-100 text-green-700" :
                                                  "bg-gray-100 text-gray-600"
                        }`}>
                          {s.status === "OPEN" ? "Ouverte" : "Fermée"}
                        </span>
                        {hasTransfer && (
                          <span className="ml-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                            Transféré
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
