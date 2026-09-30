import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/require-permission";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { getReceptionById } from "@/services/reception.service";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "./print-button";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function BonReceptionPage({ params }: PageProps) {
  const { id }     = await params;
  await requirePermission("purchases:view");
  const reception  = await getReceptionById(id);
  if (!reception) notFound();

  const now = new Date();

  // Map articleId → quantité réellement reçue (GoodsReceiptLine)
  const receivedByArticle = new Map(
    reception.lines.map((l) => [l.articleId, Number(l.received)])
  );

  const totalHT = reception.order.lines.reduce(
    (s, l) => s + Number(l.unitPrice) * (receivedByArticle.get(l.articleId) ?? 0),
    0
  );

  return (
    <>
      {/* Barre de navigation (cachée à l'impression) */}
      <div className="print:hidden p-4 flex items-center gap-3 border-b border-gray-200 bg-white">
        <Link
          href={`/achats/reception/${id}`}
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}
        >
          <ArrowLeft size={16} /> Retour à la réception
        </Link>
        <PrintButton />
      </div>

      {/* Document imprimable */}
      <div className="p-8 max-w-3xl mx-auto space-y-6 bg-white min-h-screen">

        {/* En-tête */}
        <div className="border-b-2 border-gray-800 pb-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">BON DE RÉCEPTION</h1>
              <p className="text-sm text-gray-500 mt-1">Réception fournisseur</p>
            </div>
            <div className="text-right text-sm text-gray-600 space-y-1">
              <p className="font-mono text-xs text-gray-400">{reception.id}</p>
              <p>Référence commande : <strong>{reception.order.reference}</strong></p>
              <p>Reçu le : <strong>{format(new Date(reception.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}</strong></p>
            </div>
          </div>
        </div>

        {/* Infos fournisseur + dépôt */}
        <div className="grid grid-cols-2 gap-4 bg-gray-50 rounded-lg p-4 text-sm">
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Fournisseur</p>
            <p className="font-semibold text-gray-900">{reception.order.supplier.name}</p>
            <p className="text-xs text-gray-400 font-mono">{reception.order.supplier.code}</p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Dépôt de réception</p>
            <p className="font-semibold text-gray-900">{reception.order.location.name}</p>
            <p className="text-xs text-gray-400">
              Réceptionné par : {reception.user.firstName} {reception.user.lastName}
            </p>
          </div>
        </div>

        {reception.notes && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
            <strong>Note :</strong> {reception.notes}
          </div>
        )}

        {/* Tableau articles */}
        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
            Articles reçus ({reception.lines.length})
          </h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-3 py-2 text-left font-semibold">Code</th>
                <th className="border border-gray-300 px-3 py-2 text-left font-semibold">Désignation</th>
                <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">Commandé</th>
                <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">Reçu</th>
                <th className="border border-gray-300 px-3 py-2 text-right font-semibold w-28">P.U. HT</th>
                <th className="border border-gray-300 px-3 py-2 text-right font-semibold w-28">Total HT</th>
              </tr>
            </thead>
            <tbody>
              {reception.order.lines.map((line) => (
                <tr key={line.id}>
                  <td className="border border-gray-300 px-3 py-2 font-mono text-xs">{line.article.code}</td>
                  <td className="border border-gray-300 px-3 py-2">{line.article.designation}</td>
                  <td className="border border-gray-300 px-3 py-2 text-center font-mono">
                    {Number(line.quantity).toFixed(2)}
                  </td>
                  <td className="border border-gray-300 px-3 py-2 text-center font-mono font-semibold">
                    {(receivedByArticle.get(line.articleId) ?? 0).toFixed(2)}
                  </td>
                  <td className="border border-gray-300 px-3 py-2 text-right font-mono">
                    {Number(line.unitPrice).toFixed(2)} €
                  </td>
                  <td className="border border-gray-300 px-3 py-2 text-right font-mono font-semibold">
                    {(Number(line.unitPrice) * Number(line.quantity)).toFixed(2)} €
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50">
                <td colSpan={5} className="border border-gray-300 px-3 py-2 text-right font-semibold text-gray-700">
                  Total HT
                </td>
                <td className="border border-gray-300 px-3 py-2 text-right font-bold text-gray-900">
                  {totalHT.toFixed(2)} €
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Zone signatures */}
        <div className="mt-12 grid grid-cols-2 gap-8">
          <div className="border border-gray-300 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
              Signature — Livreur / Fournisseur
            </p>
            <p className="text-sm text-gray-500">{reception.order.supplier.name}</p>
            <div className="h-20 border-b border-gray-300" />
            <p className="text-xs text-gray-400">Nom &amp; signature</p>
          </div>
          <div className="border border-gray-300 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
              Signature — Réceptionnaire
            </p>
            <p className="text-sm text-gray-500">{reception.order.location.name}</p>
            <div className="h-20 border-b border-gray-300" />
            <p className="text-xs text-gray-400">
              {reception.user.firstName} {reception.user.lastName} — Nom &amp; signature
            </p>
          </div>
        </div>

        {/* Pied de page */}
        <div className="mt-8 pt-4 border-t border-gray-200 text-xs text-gray-400 text-center">
          Document généré le {format(now, "dd/MM/yyyy à HH:mm", { locale: fr })} — ERP System
        </div>
      </div>

      <style>{`
        @media print {
          aside, header, .print\\:hidden { display: none !important; }
          body { background: white; }
        }
      `}</style>
    </>
  );
}
