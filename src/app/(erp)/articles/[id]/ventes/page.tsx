import { requirePermission } from "@/lib/require-permission";
import { notFound } from "next/navigation";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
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

const SALE_STATUS_META: Record<string, { label: string; color: string }> = {
  COMPLETED:          { label: "Complété",       color: "bg-green-100 text-green-700" },
  CANCELLED:          { label: "Annulé",         color: "bg-red-100 text-red-700" },
  PARTIALLY_RETURNED: { label: "Retour partiel", color: "bg-orange-100 text-orange-700" },
  RETURNED:           { label: "Retourné",       color: "bg-gray-100 text-gray-600" },
};

export default async function ArticleVentesPage({ params }: PageProps) {
  await requirePermission("articles:view");
  const { id } = await params;

  const article = await prisma.article.findUnique({
    where:  { id },
    select: { id: true, code: true, designation: true },
  });
  if (!article) notFound();

  const saleLines = await prisma.saleLine.findMany({
    where:   { articleId: id },
    include: {
      sale: {
        select: {
          reference: true,
          createdAt: true,
          status:    true,
          customer:  { select: { firstName: true, lastName: true } },
        },
      },
    },
    orderBy: { sale: { createdAt: "desc" } },
    take:    200,
  });

  const totalQty = saleLines.reduce((s, l) => s + Number(l.quantity), 0);
  const totalCA  = saleLines.reduce((s, l) => s + Number(l.total), 0);
  const nbVentes = new Set(saleLines.map((l) => l.saleId)).size;

  return (
    <>
      <Header title={`Rapport ventes — ${article.designation}`} />
      <div className="p-6 max-w-5xl space-y-6">

        <Link href="/articles" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Retour aux articles
        </Link>

        {/* Info article */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs text-gray-400 font-mono mb-1">{article.code}</p>
          <h2 className="text-xl font-semibold text-gray-900">{article.designation}</h2>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className="text-2xl font-bold text-gray-900">{nbVentes}</p>
            <p className="text-sm text-gray-500 mt-1">Transactions</p>
          </div>
          <div className="bg-white rounded-xl border border-blue-200 p-5 text-center">
            <p className="text-2xl font-bold text-blue-600">{totalQty.toFixed(2)}</p>
            <p className="text-sm text-gray-500 mt-1">Quantité vendue</p>
          </div>
          <div className="bg-white rounded-xl border border-green-200 p-5 text-center">
            <p className="text-2xl font-bold text-green-600">{totalCA.toFixed(2)} €</p>
            <p className="text-sm text-gray-500 mt-1">Chiffre d&apos;affaires</p>
          </div>
        </div>

        {/* Tableau des ventes */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Détail des ventes (200 dernières)</h3>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold">Référence</TableHead>
                <TableHead className="font-semibold">Client</TableHead>
                <TableHead className="font-semibold text-right">Quantité</TableHead>
                <TableHead className="font-semibold text-right">Prix unit.</TableHead>
                <TableHead className="font-semibold text-right">Remise</TableHead>
                <TableHead className="font-semibold text-right">Total</TableHead>
                <TableHead className="font-semibold">Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {saleLines.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                    Aucune vente enregistrée pour cet article
                  </TableCell>
                </TableRow>
              ) : (
                saleLines.map((line) => {
                  const meta       = SALE_STATUS_META[line.sale.status] ?? { label: line.sale.status, color: "bg-gray-100 text-gray-600" };
                  const clientName = line.sale.customer
                    ? `${line.sale.customer.firstName} ${line.sale.customer.lastName}`
                    : "—";
                  const discount   = Number(line.discount);
                  return (
                    <TableRow key={line.id} className="hover:bg-gray-50">
                      <TableCell className="text-sm text-gray-600">
                        {format(new Date(line.sale.createdAt), "dd MMM yyyy HH:mm", { locale: fr })}
                      </TableCell>
                      <TableCell className="font-mono text-sm">{line.sale.reference}</TableCell>
                      <TableCell className="text-sm text-gray-600">{clientName}</TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {Number(line.quantity).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {Number(line.unitPrice).toFixed(2)} €
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm text-orange-600">
                        {discount > 0 ? `−${discount.toFixed(2)} €` : "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm font-semibold">
                        {Number(line.total).toFixed(2)} €
                      </TableCell>
                      <TableCell>
                        <Badge className={meta.color}>{meta.label}</Badge>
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
