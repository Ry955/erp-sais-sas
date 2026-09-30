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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

const TYPE_META: Record<string, { label: string; color: string; sign: string }> = {
  ENTRY:           { label: "Entrée",            color: "bg-green-100 text-green-700",  sign: "+" },
  EXIT:            { label: "Sortie",             color: "bg-red-100 text-red-700",     sign: "−" },
  TRANSFER_OUT:    { label: "Transfert sortie",   color: "bg-orange-100 text-orange-700", sign: "−" },
  TRANSFER_IN:     { label: "Transfert entrée",   color: "bg-blue-100 text-blue-700",   sign: "+" },
  ADJUSTMENT:      { label: "Ajustement",         color: "bg-purple-100 text-purple-700", sign: "±" },
  CORRECTION:      { label: "Correction",         color: "bg-gray-100 text-gray-600",   sign: "±" },
  BREAKAGE:        { label: "Casse",              color: "bg-red-100 text-red-700",     sign: "−" },
  LOSS:            { label: "Perte",              color: "bg-red-100 text-red-700",     sign: "−" },
  SUPPLIER_RETURN: { label: "Retour fournisseur", color: "bg-yellow-100 text-yellow-700", sign: "−" },
  CUSTOMER_RETURN: { label: "Retour client",      color: "bg-green-100 text-green-700", sign: "+" },
};

export default async function MouvementsPage({ params }: PageProps) {
  await requirePermission("articles:view");
  const { id } = await params;

  const article = await prisma.article.findUnique({
    where:  { id },
    select: { id: true, code: true, designation: true },
  });
  if (!article) notFound();

  const mouvements = await prisma.stockMovement.findMany({
    where:   { articleId: id },
    include: { user: { select: { firstName: true, lastName: true, email: true } } },
    orderBy: { createdAt: "desc" },
    take:    200,
  });

  // Récupérer les noms des dépôts séparément (StockMovement n'a pas de relation Location)
  const locationIds = [...new Set(mouvements.map((m) => m.locationId))];
  const locations   = await prisma.location.findMany({
    where:  { id: { in: locationIds } },
    select: { id: true, name: true },
  });
  const locationMap = Object.fromEntries(locations.map((l) => [l.id, l.name]));

  const totalEntrees = mouvements
    .filter((m) => ["ENTRY", "TRANSFER_IN", "CUSTOMER_RETURN"].includes(m.type))
    .reduce((s, m) => s + Number(m.quantity), 0);

  const totalSorties = mouvements
    .filter((m) => ["EXIT", "TRANSFER_OUT", "BREAKAGE", "LOSS", "SUPPLIER_RETURN"].includes(m.type))
    .reduce((s, m) => s + Number(m.quantity), 0);

  return (
    <>
      <Header title={`Mouvements — ${article.designation}`} />
      <div className="p-6 max-w-5xl space-y-6">

        <Link href="/articles" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Retour aux articles
        </Link>

        {/* Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-xs text-gray-400 font-mono mb-1">{article.code}</p>
          <h2 className="text-xl font-semibold text-gray-900">{article.designation}</h2>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 text-center">
            <p className="text-2xl font-bold text-gray-900">{mouvements.length}</p>
            <p className="text-sm text-gray-500 mt-1">Mouvements total</p>
          </div>
          <div className="bg-white rounded-xl border border-green-200 p-5 text-center">
            <p className="text-2xl font-bold text-green-600">+{totalEntrees.toFixed(2)}</p>
            <p className="text-sm text-gray-500 mt-1">Total entré</p>
          </div>
          <div className="bg-white rounded-xl border border-red-200 p-5 text-center">
            <p className="text-2xl font-bold text-red-600">−{totalSorties.toFixed(2)}</p>
            <p className="text-sm text-gray-500 mt-1">Total sorti</p>
          </div>
        </div>

        {/* Tableau */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Date</TableHead>
                <TableHead className="font-semibold">Type</TableHead>
                <TableHead className="font-semibold">Dépôt</TableHead>
                <TableHead className="font-semibold text-right">Quantité</TableHead>
                <TableHead className="font-semibold">Référence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mouvements.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-gray-400">
                    Aucun mouvement enregistré
                  </TableCell>
                </TableRow>
              ) : (
                mouvements.map((m) => {
                  const meta = TYPE_META[m.type] ?? { label: m.type, color: "bg-gray-100 text-gray-600", sign: "" };
                  return (
                    <TableRow key={m.id} className="hover:bg-gray-50">
                      <TableCell className="text-sm text-gray-600">
                        {format(new Date(m.createdAt), "dd MMM yyyy HH:mm", { locale: fr })}
                      </TableCell>
                      <TableCell>
                        <Badge className={meta.color}>{meta.label}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {locationMap[m.locationId] ?? m.locationId}
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold">
                        <span className={meta.sign === "+" ? "text-green-600" : meta.sign === "−" ? "text-red-600" : "text-gray-600"}>
                          {meta.sign}{Number(m.quantity).toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs text-gray-400 font-mono">
                        {m.reference ? m.reference.slice(0, 16) : "—"}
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
