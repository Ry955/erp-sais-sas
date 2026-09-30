import { Header } from "@/components/layout/header";
import { listTransfers, countTransfersByStatus } from "@/services/transfer.service";
import { STATUS_META } from "@/lib/transfer-meta";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, ArrowRight, Truck } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";

interface PageProps {
  searchParams: Promise<{ status?: string }>;
}

export default async function TransfertsPage({ searchParams }: PageProps) {
  await requirePermission("transfers:view");
  const { status } = await searchParams;
  const KPI_STATUSES = ["DRAFT", "VALIDATED", "SHIPPED"] as const;
  const [transfers, statusCounts] = await Promise.all([
    listTransfers(status),
    countTransfersByStatus([...KPI_STATUSES]),
  ]);
  const counts = KPI_STATUSES.map((s) => ({ status: s, count: statusCounts[s] ?? 0 }));

  const session = await auth();
  const role = session?.user?.systemRole ?? "VIEWER";

  return (
    <>
      <Header title="Transferts de stock" />
      <div className="p-6 flex flex-col gap-4">

        {/* KPI en attente */}
        <div className="grid grid-cols-3 gap-4">
          {counts.map(({ status: s, count }) => (
            <Link key={s} href={`/transferts?status=${s}`}>
              <div className={`rounded-xl border p-4 cursor-pointer hover:shadow-sm transition-shadow ${
                status === s ? "border-blue-500 bg-blue-50" : "border-gray-200 bg-white"
              }`}>
                <p className="text-2xl font-bold text-gray-900">{count}</p>
                <p className="text-sm text-gray-500">{STATUS_META[s].label}{count > 1 ? "s" : ""}</p>
              </div>
            </Link>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <p className="text-sm text-gray-500">{transfers.length} transfert{transfers.length > 1 ? "s" : ""}</p>
            {status && (
              <Link href="/transferts" className="text-xs text-blue-600 underline">
                Voir tous
              </Link>
            )}
          </div>
          {hasPermission(role, "transfers:create") && (
            <Link href="/transferts/new" className={cn(buttonVariants(), "gap-2")}>
              <Plus size={16} /> Nouveau transfert
            </Link>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Trajet</TableHead>
                <TableHead className="font-semibold text-center">Lignes</TableHead>
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold text-center">Statut</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfers.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-gray-400">
                    <Truck size={32} className="mx-auto mb-2 opacity-30" />
                    Aucun transfert{status ? ` en statut "${STATUS_META[status]?.label}"` : ""}
                  </TableCell>
                </TableRow>
              ) : (
                transfers.map((t) => {
                  const meta = STATUS_META[t.status] ?? STATUS_META.DRAFT;
                  return (
                    <TableRow key={t.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium">{t.fromLocation.name}</span>
                          <ArrowRight size={14} className="text-gray-400" />
                          <span className="font-medium">{t.toLocation.name}</span>
                        </div>
                        <p className="text-xs text-gray-400 font-mono mt-0.5">{t.id.slice(0, 12)}…</p>
                      </TableCell>
                      <TableCell className="text-center text-sm">{t.lines.length}</TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {format(new Date(t.requestedAt), "dd MMM yyyy HH:mm", { locale: fr })}
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge className={meta.badge}>{meta.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Link href={`/transferts/${t.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                          Détail
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
