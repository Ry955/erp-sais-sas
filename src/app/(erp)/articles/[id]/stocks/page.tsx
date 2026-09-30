import { requirePermission } from "@/lib/require-permission";
import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ArticleStocksPage({ params }: PageProps) {
  await requirePermission("articles:view");
  const { id } = await params;

  const article = await prisma.article.findUnique({
    where: { id },
    select: { id: true, code: true, designation: true },
  });

  if (!article) notFound();

  const stocks = await prisma.stock.findMany({
    where: { articleId: id },
    include: { location: { select: { name: true, type: true, code: true } } },
    orderBy: { location: { name: "asc" } },
  });

  const totalPhysical   = stocks.reduce((s, r) => s + Number(r.physical), 0);
  const totalAvailable  = stocks.reduce((s, r) => s + Number(r.available), 0);

  function statusBadge(available: number, minStock: number) {
    if (available <= 0)          return <Badge variant="destructive">Rupture</Badge>;
    if (available <= minStock)   return <Badge variant="secondary">Stock bas</Badge>;
    return <Badge variant="default">OK</Badge>;
  }

  function locationLabel(type: string) {
    const labels: Record<string, string> = {
      CENTRAL_DEPOT:       "Dépôt central",
      REGIONAL_WAREHOUSE:  "Entrepôt régional",
      STORE:               "Magasin",
      STORAGE_ZONE:        "Zone de stockage",
    };
    return labels[type] ?? type;
  }

  return (
    <>
      <Header title={`Stocks — ${article.designation}`} />
      <div className="p-6 max-w-5xl space-y-6">

        {/* Retour */}
        <Link href="/articles" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} />
          Retour aux articles
        </Link>

        {/* Info article */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs text-gray-400 font-mono mb-1">{article.code}</p>
          <h2 className="text-xl font-semibold text-gray-900">{article.designation}</h2>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className="text-2xl font-bold text-gray-900">{stocks.length}</p>
            <p className="text-sm text-gray-500 mt-1">Dépôts concernés</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className="text-2xl font-bold text-blue-600">{totalPhysical.toFixed(2)}</p>
            <p className="text-sm text-gray-500 mt-1">Stock physique total</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className="text-2xl font-bold text-green-600">{totalAvailable.toFixed(2)}</p>
            <p className="text-sm text-gray-500 mt-1">Disponible total</p>
          </div>
        </div>

        {/* Tableau détail par dépôt */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Détail par dépôt</h3>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Dépôt</TableHead>
                <TableHead className="font-semibold">Type</TableHead>
                <TableHead className="font-semibold text-right">Physique</TableHead>
                <TableHead className="font-semibold text-right">Disponible</TableHead>
                <TableHead className="font-semibold text-right">Réservé</TableHead>
                <TableHead className="font-semibold text-right">En transit</TableHead>
                <TableHead className="font-semibold text-right">Stock min</TableHead>
                <TableHead className="font-semibold text-center">Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stocks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                    Aucun stock enregistré pour cet article
                  </TableCell>
                </TableRow>
              ) : (
                stocks.map((s) => {
                  const available = Number(s.available);
                  const minStock  = Number(s.minStock);
                  return (
                    <TableRow key={s.id} className="hover:bg-gray-50">
                      <TableCell>
                        <p className="font-medium text-gray-900">{s.location.name}</p>
                        <p className="text-xs text-gray-400 font-mono">{s.location.code}</p>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {locationLabel(s.location.type)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {Number(s.physical).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm font-semibold">
                        {available.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-orange-600">
                        {Number(s.reserved) > 0 ? Number(s.reserved).toFixed(2) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-blue-600">
                        {Number(s.inTransit) > 0 ? Number(s.inTransit).toFixed(2) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-gray-400">
                        {minStock.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center">
                        {statusBadge(available, minStock)}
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
