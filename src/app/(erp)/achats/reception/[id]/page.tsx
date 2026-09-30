import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/require-permission";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { getReceptionById } from "@/services/reception.service";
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
import { ArrowLeft, Truck, FileText } from "lucide-react";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ReceptionDetailPage({ params }: PageProps) {
  const { id }      = await params;
  await requirePermission("purchases:view");
  const reception   = await getReceptionById(id);
  if (!reception) notFound();

  const totalHT = reception.order.lines.reduce(
    (s, l) => s + Number(l.unitPrice) * Number(l.quantity),
    0
  );

  return (
    <>
      <Header title="Détail de la réception" />
      <div className="p-6 max-w-4xl space-y-6">

        <Link href="/achats/reception" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Retour aux réceptions
        </Link>
        <Link href={`/achats/reception/${reception.id}/bon-reception`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <FileText size={16} /> Bon de réception
        </Link>

        {/* En-tête */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                <Truck size={20} className="text-blue-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900 text-lg">{reception.order.reference}</p>
                <p className="text-xs text-gray-400 font-mono">{reception.id}</p>
              </div>
            </div>
            <Badge className="bg-green-100 text-green-700">Reçu</Badge>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-2 text-sm">
            <div>
              <p className="text-gray-400">Fournisseur</p>
              <p className="font-medium text-gray-900">{reception.order.supplier.name}</p>
              <p className="text-xs text-gray-400 font-mono">{reception.order.supplier.code}</p>
            </div>
            <div>
              <p className="text-gray-400">Dépôt de réception</p>
              <p className="font-medium text-gray-900">{reception.order.location.name}</p>
            </div>
            <div>
              <p className="text-gray-400">Reçu le</p>
              <p className="font-medium text-gray-900">
                {format(new Date(reception.createdAt), "dd MMMM yyyy à HH:mm", { locale: fr })}
              </p>
              <p className="text-xs text-gray-400">
                par {reception.user.firstName} {reception.user.lastName}
              </p>
            </div>
          </div>
        </div>

        {/* Lignes avec prix snapshottés */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-semibold text-gray-800">
              Articles reçus ({reception.order.lines.length})
            </h3>
            <p className="text-xs text-gray-400 bg-blue-50 text-blue-600 px-2 py-1 rounded">
              Prix capturés au moment de la réception
            </p>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Code</TableHead>
                <TableHead className="font-semibold">Article</TableHead>
                <TableHead className="font-semibold text-right">Quantité</TableHead>
                <TableHead className="font-semibold text-right">Prix unitaire HT</TableHead>
                <TableHead className="font-semibold text-right">Total HT</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reception.order.lines.map((line) => (
                <TableRow key={line.id} className="hover:bg-gray-50">
                  <TableCell className="font-mono text-sm">{line.article.code}</TableCell>
                  <TableCell className="font-medium">{line.article.designation}</TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {Number(line.quantity).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm font-semibold text-blue-700">
                    {Number(line.unitPrice).toFixed(2)} €
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm font-semibold">
                    {(Number(line.unitPrice) * Number(line.quantity)).toFixed(2)} €
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="p-4 border-t border-gray-100 flex justify-end">
            <div className="text-right">
              <p className="text-sm text-gray-500">Total HT</p>
              <p className="text-xl font-bold text-gray-900">{totalHT.toFixed(2)} €</p>
            </div>
          </div>
        </div>

      </div>
    </>
  );
}
