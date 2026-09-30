import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { listGuarantees } from "@/services/guarantee.service";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { Plus, ShieldCheck, AlertTriangle } from "lucide-react";

interface PageProps {
  searchParams: Promise<{ search?: string }>;
}

function statusBadge(expiresAt: Date) {
  const now   = new Date();
  const diff  = (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  if (diff < 0)  return <span className="px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700">Expirée</span>;
  if (diff < 30) return <span className="px-2 py-0.5 rounded-full text-xs bg-orange-100 text-orange-700">Expire bientôt</span>;
  return <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700">Valide</span>;
}

export default async function GarantiesPage({ searchParams }: PageProps) {
  const session = await auth();
  await requirePermission("garanties:view");

  const { search: rawSearch } = await searchParams;
  const search     = rawSearch?.slice(0, 200);
  const canCreate  = hasPermission(session?.user?.systemRole, "garanties:create");
  const guarantees = await listGuarantees(search);

  return (
    <>
      <Header title="Certificats de garantie" />
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{guarantees.length} certificat(s)</p>
          {canCreate && (
            <Link href="/garanties/new" className={buttonVariants({ size: "sm" })}>
              <Plus size={16} className="mr-2" />
              Nouveau certificat
            </Link>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <form method="GET">
              <input
                name="search"
                defaultValue={search}
                placeholder="Rechercher par numéro de série, marque, client..."
                className="w-full max-w-sm px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </form>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">N° série</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Marque</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Article</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Client</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Achat</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Durée</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Expire le</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Statut</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {guarantees.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-gray-400">
                    Aucun certificat
                  </td>
                </tr>
              ) : (
                guarantees.map((g) => (
                  <tr key={g.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-blue-700">
                      {g.serialNumber}
                    </td>
                    <td className="px-4 py-3 font-medium">{g.brand}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">
                      {g.article?.designation ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {g.customer ? (
                        <Link href={`/clients/${g.customer.id}`} className="text-blue-600 hover:underline text-sm">
                          {g.customer.firstName} {g.customer.lastName}
                        </Link>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(g.purchaseDate).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{g.durationMonths} mois</td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(g.expiresAt).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-4 py-3">{statusBadge(new Date(g.expiresAt))}</td>
                    <td className="px-4 py-3">
                      <Link href={`/garanties/${g.id}`} className="text-xs text-blue-600 hover:underline">
                        Voir / Imprimer
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
