import { requirePermission } from "@/lib/require-permission";
import { Header } from "@/components/layout/header";
import { listReceptions } from "@/services/reception.service";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Package, Eye } from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default async function ReceptionPage() {
  await requirePermission("purchases:view");
  const receptions = await listReceptions();

  return (
    <>
      <Header title="Réceptions fournisseurs" />
      <div className="p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{receptions.length} réception{receptions.length > 1 ? "s" : ""}</p>
          <Link href="/achats/reception/new" className={cn(buttonVariants(), "gap-2")}>
            <Plus size={16} /> Nouvelle réception
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Référence</TableHead>
                <TableHead className="font-semibold">Fournisseur</TableHead>
                <TableHead className="font-semibold">Dépôt</TableHead>
                <TableHead className="font-semibold text-center">Articles</TableHead>
                <TableHead className="font-semibold text-right">Total HT</TableHead>
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold text-center">Statut</TableHead>
                <TableHead className="w-16" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {receptions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                    <Package size={32} className="mx-auto mb-2 opacity-30" />
                    Aucune réception enregistrée
                  </TableCell>
                </TableRow>
              ) : (
                receptions.map((r) => (
                  <TableRow key={r.id} className="hover:bg-gray-50">
                    <TableCell className="font-mono text-sm font-medium">{r.order.reference}</TableCell>
                    <TableCell>
                      <p className="font-medium">{r.order.supplier.name}</p>
                      <p className="text-xs text-gray-400">{r.order.supplier.code}</p>
                    </TableCell>
                    <TableCell className="text-sm">{r.order.location.name}</TableCell>
                    <TableCell className="text-center text-sm">{r.lines.length}</TableCell>
                    <TableCell className="text-right font-medium">
                      {Number(r.order.totalAmount).toFixed(2)} €
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {format(new Date(r.createdAt), "dd MMM yyyy HH:mm", { locale: fr })}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge className="bg-green-100 text-green-700 border-green-200">Reçu</Badge>
                    </TableCell>
                    <TableCell>
                      <Link href={`/achats/reception/${r.id}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "gap-1 text-blue-600")}>
                        <Eye size={14} /> Détail
                      </Link>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
