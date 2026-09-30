import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { getInventoryById } from "@/services/inventory.service";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/ui/print-button";

interface Props { params: Promise<{ id: string }> }

export default async function FicheInventairePage({ params }: Props) {
  const { id }  = await params;
  const session = await auth();
  await requirePermission("inventory:view");

  const inventory = await getInventoryById(id);
  if (!inventory) notFound();

  const ecarts = inventory.lines.filter((l) => Number(l.variance) !== 0);

  return (
    <>
      <style>{`@media print { .no-print { display: none !important; } body { font-size: 12px; } }`}</style>

      <div className="no-print fixed top-4 right-4 flex gap-2">
        <PrintButton />
        <a href={`/inventaire/${id}`} className="border border-gray-300 px-4 py-2 rounded-lg text-sm">
          Retour
        </a>
      </div>

      <div className="max-w-4xl mx-auto p-8 font-sans">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold">FICHE D&apos;INVENTAIRE</h1>
          <p className="text-gray-600 mt-1">
            {inventory.type === "FULL" ? "Inventaire complet" : "Inventaire tournant"} —{" "}
            {inventory.location.name}
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Date : {new Date(inventory.createdAt).toLocaleDateString("fr-FR")} |{" "}
            Réalisé par : {inventory.user.firstName} {inventory.user.lastName}
          </p>
        </div>

        {/* Tableau principal */}
        <table className="w-full border-collapse border border-gray-400 text-sm mb-8">
          <thead>
            <tr className="bg-gray-100">
              <th className="border border-gray-400 px-3 py-2 text-left">Code</th>
              <th className="border border-gray-400 px-3 py-2 text-left">Désignation</th>
              <th className="border border-gray-400 px-3 py-2 text-right">Qté système</th>
              <th className="border border-gray-400 px-3 py-2 text-right">Qté comptée</th>
              <th className="border border-gray-400 px-3 py-2 text-right">Écart</th>
            </tr>
          </thead>
          <tbody>
            {inventory.lines.map((line) => {
              const variance = Number(line.variance);
              return (
                <tr key={line.id} style={variance !== 0 ? { backgroundColor: "#fff7ed" } : {}}>
                  <td className="border border-gray-300 px-3 py-2 font-mono text-xs">{line.article.code}</td>
                  <td className="border border-gray-300 px-3 py-2">{line.article.designation}</td>
                  <td className="border border-gray-300 px-3 py-2 text-right">{Number(line.systemQty).toFixed(2)}</td>
                  <td className="border border-gray-300 px-3 py-2 text-right">{Number(line.countedQty).toFixed(2)}</td>
                  <td className={`border border-gray-300 px-3 py-2 text-right font-semibold ${variance > 0 ? "text-green-700" : variance < 0 ? "text-red-700" : ""}`}>
                    {variance > 0 ? `+${variance.toFixed(2)}` : variance.toFixed(2)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Résumé écarts */}
        {ecarts.length > 0 && (
          <div className="mb-8 p-4 border border-orange-300 rounded bg-orange-50">
            <p className="font-semibold text-orange-800 mb-2">Récapitulatif des écarts ({ecarts.length} article(s))</p>
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="text-left pb-1">Article</th>
                  <th className="text-right pb-1">Écart</th>
                </tr>
              </thead>
              <tbody>
                {ecarts.map((l) => (
                  <tr key={l.id}>
                    <td>{l.article.designation}</td>
                    <td className={`text-right font-semibold ${Number(l.variance) > 0 ? "text-green-700" : "text-red-700"}`}>
                      {Number(l.variance) > 0 ? "+" : ""}{Number(l.variance).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Signatures */}
        <div className="grid grid-cols-2 gap-16 mt-12">
          <div>
            <p className="text-sm font-medium mb-16">Responsable inventaire :</p>
            <div className="border-t border-gray-400 pt-2 text-sm text-gray-500">Signature</div>
          </div>
          <div>
            <p className="text-sm font-medium mb-16">Validé par (Admin / Manager) :</p>
            <div className="border-t border-gray-400 pt-2 text-sm text-gray-500">Signature</div>
          </div>
        </div>
      </div>
    </>
  );
}
