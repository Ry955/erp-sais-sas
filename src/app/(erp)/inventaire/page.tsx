import { Header } from "@/components/layout/header";
import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { listInventories } from "@/services/inventory.service";
import { listLocations } from "@/services/stock.service";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Plus, ClipboardList, CheckCircle, AlertTriangle, Clock } from "lucide-react";
import { NewInventoryForm } from "./new-inventory-form";

const STATUS_LABEL: Record<string, string> = {
  OPEN:      "Ouvert",
  COUNTING:  "En cours",
  VALIDATED: "Validé",
  CLOSED:    "Fermé",
};

const STATUS_COLOR: Record<string, string> = {
  OPEN:      "bg-blue-100 text-blue-700",
  COUNTING:  "bg-orange-100 text-orange-700",
  VALIDATED: "bg-green-100 text-green-700",
  CLOSED:    "bg-gray-100 text-gray-600",
};

export default async function InventairePage() {
  const session = await auth();
  await requirePermission("inventory:view");

  const [inventories, locations] = await Promise.all([
    listInventories(),
    listLocations(),
  ]);

  return (
    <>
      <Header title="Inventaires" />
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{inventories.length} inventaire(s)</p>
          <NewInventoryForm locations={locations} />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Dépôt</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Type</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Statut</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Lignes</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Écarts</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Par</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Date</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {inventories.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                    Aucun inventaire
                  </td>
                </tr>
              )}
              {inventories.map((inv) => {
                const ecarts = inv.lines.filter((l) => Number(l.variance) !== 0).length;
                return (
                  <tr key={inv.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{inv.location.name}</td>
                    <td className="px-4 py-3 text-gray-500">{inv.type === "FULL" ? "Complet" : "Tournant"}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLOR[inv.status]}`}>
                        {STATUS_LABEL[inv.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{inv.lines.length}</td>
                    <td className="px-4 py-3">
                      {ecarts > 0 ? (
                        <span className="flex items-center gap-1 text-orange-600 font-medium">
                          <AlertTriangle size={14} /> {ecarts}
                        </span>
                      ) : (
                        <span className="text-green-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {inv.user.firstName} {inv.user.lastName}
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {new Date(inv.createdAt).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/inventaire/${inv.id}`}
                        className="text-xs text-blue-600 hover:underline"
                      >
                        Voir
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
