import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/require-permission";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { getTransferById } from "@/services/transfer.service";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { PrintButton } from "./print-button";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function BonPreparationPage({ params }: PageProps) {
  const { id }    = await params;
  await requirePermission("transfers:view");
  const transfer  = await getTransferById(id);
  if (!transfer) notFound();

  const now = new Date();

  return (
    <>
      {/* Barre de navigation (cachée à l'impression) */}
      <div className="print:hidden p-4 flex items-center gap-3 border-b border-gray-200 bg-white">
        <Link href={`/transferts/${id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Retour au transfert
        </Link>
        <PrintButton />
      </div>

      {/* ─── Document imprimable ─────────────────────────────────────────────── */}
      <div className="p-8 max-w-3xl mx-auto space-y-6 bg-white min-h-screen">

        {/* En-tête */}
        <div className="border-b-2 border-gray-800 pb-4">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900">BON DE PRÉPARATION</h1>
              <p className="text-sm text-gray-500 mt-1">Transfert de stock</p>
            </div>
            <div className="text-right text-sm text-gray-600 space-y-1">
              <p className="font-mono text-xs text-gray-400">{transfer.id}</p>
              <p>
                Demandé le :{" "}
                <strong>{format(new Date(transfer.requestedAt), "dd/MM/yyyy HH:mm", { locale: fr })}</strong>
              </p>
              {transfer.validatedAt && (
                <p>
                  Validé le :{" "}
                  <strong>{format(new Date(transfer.validatedAt), "dd/MM/yyyy HH:mm", { locale: fr })}</strong>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Dépôts */}
        <div className="flex items-center gap-4 bg-gray-50 rounded-lg p-4">
          <div className="flex-1">
            <p className="text-xs text-gray-400 uppercase tracking-wide">Dépôt source</p>
            <p className="text-lg font-semibold text-gray-900">{transfer.fromLocation.name}</p>
            <p className="text-xs text-gray-400 font-mono">{transfer.fromLocation.code}</p>
          </div>
          <ArrowRight size={24} className="text-gray-400 flex-shrink-0" />
          <div className="flex-1 text-right">
            <p className="text-xs text-gray-400 uppercase tracking-wide">Dépôt destination</p>
            <p className="text-lg font-semibold text-gray-900">{transfer.toLocation.name}</p>
            <p className="text-xs text-gray-400 font-mono">{transfer.toLocation.code}</p>
          </div>
        </div>

        {transfer.notes && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800">
            <strong>Note :</strong> {transfer.notes}
          </div>
        )}

        {/* Tableau articles */}
        <div>
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
            Articles ({transfer.lines.length})
          </h2>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-300 px-3 py-2 text-left font-semibold">Code</th>
                <th className="border border-gray-300 px-3 py-2 text-left font-semibold">Désignation</th>
                <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">Demandé</th>
                <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">Expédié</th>
                <th className="border border-gray-300 px-3 py-2 text-center font-semibold w-24">Reçu</th>
              </tr>
            </thead>
            <tbody>
              {transfer.lines.map((line) => (
                <tr key={line.id}>
                  <td className="border border-gray-300 px-3 py-2 font-mono text-xs">{line.article.code}</td>
                  <td className="border border-gray-300 px-3 py-2">{line.article.designation}</td>
                  <td className="border border-gray-300 px-3 py-2 text-center font-mono font-semibold">
                    {Number(line.requested).toFixed(2)}
                  </td>
                  <td className="border border-gray-300 px-3 py-2 text-center font-mono text-gray-500">
                    {line.shipped != null ? Number(line.shipped).toFixed(2) : "—"}
                  </td>
                  <td className="border border-gray-300 px-3 py-2 text-center font-mono text-gray-500">
                    {line.received != null ? Number(line.received).toFixed(2) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Zone signatures */}
        <div className="mt-12 grid grid-cols-2 gap-8">
          <div className="border border-gray-300 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
              Signature — Expéditeur
            </p>
            <p className="text-sm text-gray-500">{transfer.fromLocation.name}</p>
            <div className="h-20 border-b border-gray-300" />
            <p className="text-xs text-gray-400">Nom &amp; signature</p>
          </div>
          <div className="border border-gray-300 rounded-lg p-4 space-y-2">
            <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
              Signature — Récepteur
            </p>
            <p className="text-sm text-gray-500">{transfer.toLocation.name}</p>
            <div className="h-20 border-b border-gray-300" />
            <p className="text-xs text-gray-400">Nom &amp; signature</p>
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
