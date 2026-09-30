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

export default async function ArticlePrixPage({ params }: PageProps) {
  await requirePermission("articles:view_purchase_price");
  const { id } = await params;

  const article = await prisma.article.findUnique({
    where:  { id },
    select: { id: true, code: true, designation: true, purchasePrice: true, salePrice: true, taxRate: true },
  });
  if (!article) notFound();

  const history = await prisma.articlePriceHistory.findMany({
    where:   { articleId: id },
    orderBy: { validFrom: "desc" },
  });

  const current = history.find((h) => h.validTo === null);

  return (
    <>
      <Header title={`Historique des prix — ${article.designation}`} />
      <div className="p-6 max-w-4xl space-y-6">

        <Link href="/articles" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Retour aux articles
        </Link>

        {/* Info article */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs text-gray-400 font-mono mb-1">{article.code}</p>
          <h2 className="text-xl font-semibold text-gray-900">{article.designation}</h2>
        </div>

        {/* Prix actuels */}
        {!current && (
          <div className="bg-orange-50 border border-orange-200 rounded-xl p-5">
            <p className="text-sm text-orange-700">Aucun prix actuel enregistré pour cet article. Les prix sont mis à jour lors des modifications de l&apos;article.</p>
          </div>
        )}
        {current && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Prix actuels</h3>
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-blue-50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-blue-700">{Number(current.purchasePrice).toFixed(2)} €</p>
                <p className="text-sm text-gray-500 mt-1">Prix d&apos;achat</p>
              </div>
              <div className="bg-green-50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-green-700">{Number(current.salePrice).toFixed(2)} €</p>
                <p className="text-sm text-gray-500 mt-1">Prix de vente</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4 text-center">
                <p className="text-2xl font-bold text-gray-700">{Number(current.taxRate).toFixed(1)} %</p>
                <p className="text-sm text-gray-500 mt-1">TVA</p>
              </div>
            </div>
            <p className="text-xs text-gray-400 mt-3">
              En vigueur depuis le {format(new Date(current.validFrom), "dd MMMM yyyy à HH:mm", { locale: fr })}
            </p>
          </div>
        )}

        {/* Historique complet */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">
              Historique complet ({history.length} version{history.length > 1 ? "s" : ""})
            </h3>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Valide du</TableHead>
                <TableHead className="font-semibold">Au</TableHead>
                <TableHead className="font-semibold text-right">Prix achat</TableHead>
                <TableHead className="font-semibold text-right">Prix vente</TableHead>
                <TableHead className="font-semibold text-right">Promo</TableHead>
                <TableHead className="font-semibold text-right">TVA</TableHead>
                <TableHead className="font-semibold text-center">Statut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-gray-400">
                    Aucun historique de prix
                  </TableCell>
                </TableRow>
              ) : (
                history.map((h) => (
                  <TableRow key={h.id} className={h.validTo === null ? "bg-green-50" : "hover:bg-gray-50"}>
                    <TableCell className="text-sm">
                      {format(new Date(h.validFrom), "dd/MM/yyyy HH:mm", { locale: fr })}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {h.validTo
                        ? format(new Date(h.validTo), "dd/MM/yyyy HH:mm", { locale: fr })
                        : <span className="text-green-600 font-medium">En cours</span>}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {Number(h.purchasePrice).toFixed(2)} €
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-semibold">
                      {Number(h.salePrice).toFixed(2)} €
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-orange-600">
                      {h.promoPrice ? `${Number(h.promoPrice).toFixed(2)} €` : "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {Number(h.taxRate).toFixed(1)} %
                    </TableCell>
                    <TableCell className="text-center">
                      {h.validTo === null
                        ? <Badge className="bg-green-100 text-green-700">Actuel</Badge>
                        : <Badge variant="secondary">Archivé</Badge>}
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
