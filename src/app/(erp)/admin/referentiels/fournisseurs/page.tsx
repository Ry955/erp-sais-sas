import { Header } from "@/components/layout/header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listSuppliers } from "@/services/masterdata.service";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Badge } from "@/components/ui/badge";
import { createSupplierAction } from "../actions";
import { SupplierCreateForm } from "./supplier-create-form";
import { SupplierEditForm } from "./supplier-edit-form";
import { requirePermission } from "@/lib/require-permission";

export default async function FournisseursPage() {
  await requirePermission("articles:edit");
  const suppliers = await listSuppliers();

  return (
    <>
      <Header title="Fournisseurs" />
      <div className="p-6 max-w-5xl space-y-6">

        <Link href="/admin/referentiels" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Référentiels
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Nouveau fournisseur</h3>
          <SupplierCreateForm action={createSupplierAction} />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Fournisseurs ({suppliers.length})</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {suppliers.length === 0 ? (
              <div className="p-8 text-center text-gray-400">Aucun fournisseur</div>
            ) : (
              suppliers.map((sup) => (
                <div key={sup.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900">{sup.name}</p>
                        <Badge variant={sup.isActive ? "default" : "secondary"}>
                          {sup.isActive ? "Actif" : "Inactif"}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-400 font-mono">{sup.code}</p>
                      <p className="text-xs text-gray-500">
                        {sup._count.purchaseOrders} commande(s) · {sup.paymentTerms}j délai paiement
                      </p>
                      {(sup.email || sup.phone) && (
                        <p className="text-xs text-gray-500">
                          {sup.email && <span className="mr-3">{sup.email}</span>}
                          {sup.phone && <span>{sup.phone}</span>}
                        </p>
                      )}
                    </div>
                    <SupplierEditForm supplier={sup} />
                  </div>
                  {/* Historique */}
                  {sup.history.length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-gray-400 hover:text-gray-600">
                        Historique ({sup.history.length} version(s))
                      </summary>
                      <div className="mt-2 pl-3 border-l-2 border-gray-200 space-y-1">
                        {sup.history.map((h) => (
                          <div key={h.id} className="flex items-center gap-2 text-gray-500">
                            <span className="font-medium text-gray-700">{h.name}</span>
                            <span>
                              {format(new Date(h.validFrom), "dd/MM/yyyy", { locale: fr })}
                              {" → "}
                              {h.validTo
                                ? format(new Date(h.validTo), "dd/MM/yyyy", { locale: fr })
                                : <span className="text-green-600 font-medium">en cours</span>}
                            </span>
                          </div>
                        ))}
                      </div>
                    </details>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
