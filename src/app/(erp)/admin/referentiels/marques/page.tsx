import { Header } from "@/components/layout/header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listBrands } from "@/services/masterdata.service";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { RefItemForm } from "../ref-item-form";
import { createBrandAction, updateBrandAction } from "../actions";
import { requirePermission } from "@/lib/require-permission";

export default async function MarquesPage() {
  await requirePermission("articles:edit");
  const brands = await listBrands();

  return (
    <>
      <Header title="Marques" />
      <div className="p-6 max-w-4xl space-y-6">

        <Link href="/admin/referentiels" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Référentiels
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Nouvelle marque</h3>
          <RefItemForm action={createBrandAction} label="Nom de la marque" placeholder="Ex: Apple" />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Marques ({brands.length})</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {brands.length === 0 ? (
              <div className="p-8 text-center text-gray-400">Aucune marque</div>
            ) : (
              brands.map((brand) => (
                <div key={brand.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{brand.name}</p>
                      <p className="text-xs text-gray-400">{brand._count.articles} article(s)</p>
                    </div>
                    <RefItemForm
                      action={updateBrandAction.bind(null, brand.id)}
                      label=""
                      placeholder={brand.name}
                      defaultValue={brand.name}
                      submitLabel="Renommer"
                      compact
                    />
                  </div>
                  {brand.history.length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-gray-400 hover:text-gray-600">
                        Historique ({brand.history.length} version(s))
                      </summary>
                      <div className="mt-2 pl-3 border-l-2 border-gray-200 space-y-1">
                        {brand.history.map((h) => (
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
