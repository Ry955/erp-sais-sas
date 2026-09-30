import { Header } from "@/components/layout/header";
import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { getInventoryById } from "@/services/inventory.service";
import { notFound } from "next/navigation";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { ArrowLeft, Printer } from "lucide-react";
import { cn } from "@/lib/utils";
import { InventoryCountTable } from "./inventory-count-table";

interface Props { params: Promise<{ id: string }> }

export default async function InventaireDetailPage({ params }: Props) {
  const { id }  = await params;
  const session = await auth();
  await requirePermission("inventory:view");

  const inventory = await getInventoryById(id);
  if (!inventory) notFound();

  const role      = session?.user?.systemRole ?? "VIEWER";
  const canEdit   = inventory.status === "COUNTING" &&
    (role === "ADMIN" || role === "MANAGER" || role === "WAREHOUSE");
  const ecarts    = inventory.lines.filter((l) => Number(l.variance) !== 0).length;

  return (
    <>
      <Header title={`Inventaire — ${inventory.location.name}`} />
      <div className="p-6 flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <Link href="/inventaire" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
            <ArrowLeft size={16} /> Retour
          </Link>
          <Link href={`/inventaire/${id}/fiche`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
            <Printer size={16} /> Fiche imprimable
          </Link>
        </div>

        {/* Infos */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-xs text-gray-500">Dépôt</p>
            <p className="font-semibold">{inventory.location.name}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Type</p>
            <p className="font-semibold">{inventory.type === "FULL" ? "Complet" : "Tournant"}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Statut</p>
            <p className="font-semibold">{inventory.status}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Écarts</p>
            <p className={`font-semibold ${ecarts > 0 ? "text-orange-600" : "text-green-600"}`}>
              {ecarts > 0 ? `${ecarts} article(s)` : "Aucun"}
            </p>
          </div>
        </div>

        {inventory.status === "VALIDATED" && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-4">
            <p className="text-sm text-green-700 font-medium">
              ✓ Inventaire validé le {inventory.closedAt ? new Date(inventory.closedAt).toLocaleDateString("fr-FR") : "—"}
            </p>
          </div>
        )}

        {/* Tableau de comptage */}
        <InventoryCountTable
          lines={inventory.lines.map((l) => ({
            id:          l.id,
            code:        l.article.code,
            designation: l.article.designation,
            systemQty:   Number(l.systemQty),
            countedQty:  Number(l.countedQty),
            variance:    Number(l.variance),
          }))}
          inventoryId={id}
          canEdit={canEdit}
        />
      </div>
    </>
  );
}
