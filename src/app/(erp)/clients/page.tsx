import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { listCustomers } from "@/services/customer.service";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Plus, User, Star, ChevronLeft, ChevronRight } from "lucide-react";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";

const SEGMENT_LABELS: Record<string, string> = {
  INDIVIDUAL:   "Particulier",
  PROFESSIONAL: "Professionnel",
  RESELLER:     "Revendeur",
  VIP:          "VIP",
};

const SEGMENT_COLORS: Record<string, string> = {
  INDIVIDUAL:   "bg-gray-100 text-gray-600",
  PROFESSIONAL: "bg-blue-100 text-blue-700",
  RESELLER:     "bg-purple-100 text-purple-700",
  VIP:          "bg-amber-100 text-amber-700",
};

interface PageProps {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function ClientsPage({ searchParams }: PageProps) {
  const session = await auth();
  await requirePermission("clients:view");

  const { search: rawSearch, page: pageStr } = await searchParams;
  const search = rawSearch?.slice(0, 200);
  const page = Math.max(1, Math.min(10000, parseInt(pageStr ?? "1") || 1));
  const canCreate = hasPermission(session?.user?.systemRole, "clients:create");

  const { customers, total, totalPages } = await listCustomers(search, page);

  return (
    <>
      <Header title="Clients" />
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{total} client(s)</p>
          {canCreate && (
            <Link href="/clients/new" className={buttonVariants({ size: "sm" })}>
              <Plus size={16} className="mr-2" />
              Nouveau client
            </Link>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <form method="GET">
              <input
                name="search"
                defaultValue={search}
                placeholder="Rechercher par nom, téléphone, code..."
                className="w-full max-w-sm px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </form>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Code</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Client</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Téléphone</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Segment</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Points fidélité</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Achats</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Statut</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-gray-400">
                    Aucun client trouvé
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{c.code}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                          <User size={14} className="text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{c.firstName} {c.lastName}</p>
                          {c.email && <p className="text-xs text-gray-400">{c.email}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{c.phone ?? "—"}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${SEGMENT_COLORS[c.segment]}`}>
                        {SEGMENT_LABELS[c.segment]}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {c.loyaltyCard ? (
                        <span className="flex items-center gap-1 text-amber-600 font-medium">
                          <Star size={13} />
                          {c.loyaltyCard.points} pts
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{c._count.sales}</td>
                    <td className="px-4 py-3">
                      <Badge variant={c.isActive ? "default" : "secondary"}>
                        {c.isActive ? "Actif" : "Inactif"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/clients/${c.id}`} className="text-xs text-blue-600 hover:underline">
                        Voir
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Page {page} / {totalPages} — {total} client(s)
              </p>
              <div className="flex items-center gap-2">
                {page > 1 && (
                  <Link
                    href={`/clients?${new URLSearchParams({ ...(search ? { search } : {}), page: String(page - 1) })}`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <ChevronLeft size={16} />
                  </Link>
                )}
                {page < totalPages && (
                  <Link
                    href={`/clients?${new URLSearchParams({ ...(search ? { search } : {}), page: String(page + 1) })}`}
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
