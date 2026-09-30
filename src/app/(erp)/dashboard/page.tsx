import { Header } from "@/components/layout/header";
import { Package, Warehouse, ArrowLeftRight, Users, AlertTriangle, AlertCircle, ShoppingCart, Clock } from "lucide-react";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default async function DashboardPage() {
  const session = await auth();
  const role = session?.user?.systemRole ?? "VIEWER";
  const canViewPurchasePrice = hasPermission(role, "articles:view_purchase_price");

  const [
    articlesActifs,
    transfertsPending,
    utilisateurs,
    valeurStockRaw,
    stockAlertes,
    derniereVentes,
    transfertsParStatut,
    creditsEnRetard,
  ] = await Promise.all([
    prisma.article.count({ where: { isActive: true } }),
    prisma.transfer.count({ where: { status: { in: ["DRAFT", "VALIDATED", "SHIPPED"] } } }),
    prisma.user.count({ where: { isActive: true, email: { not: "system@erp.local" } } }),
    canViewPurchasePrice
      ? prisma.$queryRaw<[{ total: string }]>`
          SELECT COALESCE(SUM(s.physical * a.purchasePrice), 0) AS total
          FROM Stock s
          JOIN Article a ON a.id = s.articleId
          WHERE s.variantId IS NULL AND a.isActive = 1
        `
      : Promise.resolve([{ total: "0" }]),
    // Row-level minStock takes priority over article-level default via COALESCE
    prisma.$queryRaw<{ physical: string; minStock: string; designation: string; code: string }[]>`
      SELECT s.physical, COALESCE(s.minStock, a.minStock, 0) AS minStock, a.designation, a.code
      FROM Stock s JOIN Article a ON a.id = s.articleId
      WHERE s.variantId IS NULL
        AND a.isActive = 1
        AND s.physical <= COALESCE(s.minStock, a.minStock, 0)
        AND COALESCE(s.minStock, a.minStock, 0) > 0
      ORDER BY s.physical ASC LIMIT 5
    `,
    prisma.sale.findMany({
      orderBy: { createdAt: "desc" },
      take:    5,
      include: {
        customer: { select: { firstName: true, lastName: true } },
        lines:    { select: { id: true } },
      },
    }),
    prisma.transfer.groupBy({
      by:    ["status"],
      where: { status: { in: ["DRAFT", "VALIDATED", "SHIPPED"] } },
      _count: { _all: true },
    }),
    prisma.creditInstallment.count({
      where: { status: "PENDING", dueDate: { lt: new Date() } },
    }),
  ]);

  const valeurStock = Number(valeurStockRaw[0]?.total ?? 0);

  const transfertCounts: Record<string, number> = {};
  for (const r of transfertsParStatut) {
    transfertCounts[r.status] = r._count._all;
  }

  const kpis = [
    { label: "Articles actifs",    value: String(articlesActifs),  icon: Package,        color: "bg-blue-500",   href: "/articles" },
    { label: "Transferts en cours", value: String(transfertsPending), icon: ArrowLeftRight, color: "bg-green-500",  href: "/transferts" },
    { label: "Utilisateurs actifs", value: String(utilisateurs),    icon: Users,          color: "bg-purple-500", href: "/admin/utilisateurs" },
    ...(canViewPurchasePrice ? [{ label: "Valeur stock (€)", value: valeurStock.toLocaleString("fr-FR", { maximumFractionDigits: 0 }), icon: Warehouse, color: "bg-orange-500", href: "/stocks" }] : []),
  ];

  return (
    <>
      <Header title="Tableau de bord" />
      <div className="p-6 space-y-6">

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map(({ label, value, icon: Icon, color, href }) => (
            <Link key={label} href={href} className="bg-white rounded-xl border border-gray-200 p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className={`${color} text-white p-3 rounded-lg`}>
                <Icon size={22} />
              </div>
              <div>
                <p className="text-sm text-gray-500">{label}</p>
                <p className="text-2xl font-bold text-gray-800">{value}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Alertes stock */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <AlertTriangle size={16} className="text-orange-500" />
                Alertes stock
              </h3>
              <Link href="/stocks" className="text-xs text-blue-600 hover:underline">Voir tout</Link>
            </div>
            <div className="divide-y divide-gray-50">
              {stockAlertes.length === 0 ? (
                <p className="px-5 py-6 text-sm text-gray-400 text-center">Aucune alerte</p>
              ) : (
                stockAlertes.map((s, i) => {
                  const phys = Number(s.physical);
                  return (
                    <div key={i} className="px-5 py-3 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-800 truncate max-w-[160px]">{s.designation}</p>
                        <p className="text-xs text-gray-400 font-mono">{s.code}</p>
                      </div>
                      {phys === 0 ? (
                        <span className="flex items-center gap-1 text-red-600 text-xs font-medium">
                          <AlertCircle size={12} /> Rupture
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-orange-600 text-xs font-medium">
                          <AlertTriangle size={12} /> {phys} restant
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Dernières ventes */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                <ShoppingCart size={16} className="text-blue-500" />
                Dernières ventes
              </h3>
            </div>
            <div className="divide-y divide-gray-50">
              {derniereVentes.length === 0 ? (
                <p className="px-5 py-6 text-sm text-gray-400 text-center">Aucune vente</p>
              ) : (
                derniereVentes.map((v) => (
                  <div key={v.id} className="px-5 py-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-mono font-medium text-gray-800">{v.reference}</p>
                      <p className="text-xs text-gray-400">
                        {v.customer ? `${v.customer.firstName} ${v.customer.lastName}` : "Client anonyme"}
                        {" · "}{v.lines.length} article{v.lines.length > 1 ? "s" : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">{Number(v.total).toFixed(2)} €</p>
                      <p className="text-xs text-gray-400">{format(new Date(v.createdAt), "dd/MM HH:mm", { locale: fr })}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Transferts + crédits en retard */}
          <div className="space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-3">
                <ArrowLeftRight size={16} className="text-green-500" />
                Transferts de stock
              </h3>
              <div className="space-y-2">
                {[
                  { key: "DRAFT",     label: "Brouillons",  color: "text-gray-500" },
                  { key: "VALIDATED", label: "Validés",     color: "text-blue-600" },
                  { key: "SHIPPED",   label: "Expédiés",    color: "text-orange-600" },
                ].map(({ key, label, color }) => (
                  <Link key={key} href={`/transferts?status=${key}`} className="flex justify-between items-center hover:bg-gray-50 rounded px-1 py-0.5">
                    <span className="text-sm text-gray-600">{label}</span>
                    <span className={`text-sm font-bold ${color}`}>{transfertCounts[key] ?? 0}</span>
                  </Link>
                ))}
              </div>
            </div>

            {creditsEnRetard > 0 && (
              <Link href="/credits?overdue=1" className="block bg-red-50 border border-red-200 rounded-xl p-4 hover:bg-red-100 transition-colors">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-red-500" />
                  <p className="text-sm font-semibold text-red-700">
                    {creditsEnRetard} mensualité{creditsEnRetard > 1 ? "s" : ""} en retard
                  </p>
                </div>
                <p className="text-xs text-red-500 mt-1">Cliquez pour voir les crédits</p>
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
