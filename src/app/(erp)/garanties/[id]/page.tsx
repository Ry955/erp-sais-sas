import { requirePermission } from "@/lib/require-permission";
import { getGuaranteeById } from "@/services/guarantee.service";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/header";
import { ShieldCheck } from "lucide-react";
import { PrintButton } from "@/components/ui/print-button";
import { PdfDownloadButton } from "./pdf-download-button";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function GuaranteeDetailPage({ params }: PageProps) {
  const { id } = await params;
  await requirePermission("garanties:view");

  const g = await getGuaranteeById(id);
  if (!g) notFound();

  const now      = new Date();
  const isValid  = g.expiresAt > now;
  const daysLeft = Math.ceil((g.expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

  return (
    <>
      {/* Navigation masquée à l'impression */}
      <style>{`@media print { .no-print { display: none !important; } body { background: white; } }`}</style>

      <div className="no-print">
        <Header title="Certificat de garantie" />
        <div className="p-4 flex gap-3 no-print">
          <PrintButton />
          <PdfDownloadButton
            serialNumber={g.serialNumber}
            brand={g.brand}
            purchaseDate={g.purchaseDate.toISOString()}
            durationMonths={g.durationMonths}
            expiresAt={g.expiresAt.toISOString()}
            isValid={isValid}
            daysLeft={daysLeft}
            customerName={g.customer ? `${g.customer.firstName} ${g.customer.lastName}` : undefined}
            customerPhone={g.customer?.phone ?? undefined}
            customerEmail={g.customer?.email ?? undefined}
            articleDesignation={g.article?.designation ?? undefined}
            articleCode={g.article?.code ?? undefined}
            createdByName={`${g.createdBy.firstName} ${g.createdBy.lastName}`}
            createdAt={g.createdAt.toISOString()}
            notes={g.notes ?? undefined}
          />
        </div>
      </div>

      {/* Certificate — full print layout */}
      <div className="p-8 max-w-2xl mx-auto">
        <div className="border-2 border-gray-800 rounded-xl overflow-hidden">
          {/* Header */}
          <div className="bg-gray-900 text-white px-8 py-6 text-center">
            <div className="flex items-center justify-center gap-3 mb-2">
              <ShieldCheck size={32} />
              <h1 className="text-2xl font-bold tracking-wide">CERTIFICAT DE GARANTIE</h1>
            </div>
            <p className="text-gray-300 text-sm">Document officiel — ERP System</p>
          </div>

          {/* Serial number banner */}
          <div className="bg-blue-50 border-b-2 border-gray-800 px-8 py-4 text-center">
            <p className="text-xs text-gray-500 uppercase tracking-widest mb-1">Numéro de série</p>
            <p className="text-2xl font-mono font-bold text-blue-800 tracking-widest">{g.serialNumber}</p>
          </div>

          {/* Content */}
          <div className="px-8 py-6 space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Marque / Produit</p>
                <p className="text-lg font-bold text-gray-900">{g.brand}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Article</p>
                <p className="text-gray-700">{g.article?.designation ?? "—"}</p>
                {g.article && <p className="text-xs text-gray-400">{g.article.code}</p>}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-gray-200 pt-4">
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Date d&apos;achat</p>
                <p className="font-semibold">{new Date(g.purchaseDate).toLocaleDateString("fr-FR")}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Durée</p>
                <p className="font-semibold">{g.durationMonths} mois</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Expire le</p>
                <p className={`font-semibold ${isValid ? "text-green-700" : "text-red-600"}`}>
                  {new Date(g.expiresAt).toLocaleDateString("fr-FR")}
                </p>
              </div>
            </div>

            {/* Status */}
            <div className={`px-4 py-3 rounded-lg border ${
              isValid
                ? "bg-green-50 border-green-200"
                : "bg-red-50 border-red-200"
            }`}>
              <p className={`font-semibold ${isValid ? "text-green-800" : "text-red-700"}`}>
                {isValid
                  ? `✓ Garantie valide — ${daysLeft} jour(s) restant(s)`
                  : "✗ Garantie expirée"}
              </p>
            </div>

            {/* Customer */}
            {g.customer && (
              <div className="border-t border-gray-200 pt-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Client bénéficiaire</p>
                <p className="font-semibold text-gray-900">
                  {g.customer.firstName} {g.customer.lastName}
                </p>
                {g.customer.phone && <p className="text-sm text-gray-500">{g.customer.phone}</p>}
                {g.customer.email && <p className="text-sm text-gray-500">{g.customer.email}</p>}
              </div>
            )}

            {g.notes && (
              <div className="border-t border-gray-200 pt-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Notes</p>
                <p className="text-sm text-gray-600">{g.notes}</p>
              </div>
            )}

            {/* Signatures */}
            <div className="grid grid-cols-2 gap-8 border-t border-gray-200 pt-6 mt-6">
              <div>
                <p className="text-xs text-gray-500 mb-8">Signature vendeur</p>
                <div className="border-b border-gray-400 pt-8" />
                <p className="text-xs text-gray-400 mt-1">
                  {g.createdBy.firstName} {g.createdBy.lastName} —{" "}
                  {new Date(g.createdAt).toLocaleDateString("fr-FR")}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-8">Signature client</p>
                <div className="border-b border-gray-400 pt-8" />
                <p className="text-xs text-gray-400 mt-1">Lu et approuvé</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 border-t border-gray-200 px-8 py-3 text-center">
            <p className="text-xs text-gray-400">
              Ce certificat est valable uniquement avec une preuve d&apos;achat originale.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
