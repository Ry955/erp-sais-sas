import { Header } from "@/components/layout/header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listFamilies } from "@/services/masterdata.service";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { RefItemForm } from "../ref-item-form";
import { createFamilyAction, updateFamilyAction } from "../actions";
import { requirePermission } from "@/lib/require-permission";

export default async function FamillesPage() {
  await requirePermission("articles:edit");
  const families = await listFamilies();

  return (
    <>
      <Header title="Familles" />
      <div className="p-6 max-w-4xl space-y-6">

        <Link href="/admin/referentiels" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Référentiels
        </Link>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Nouvelle famille</h3>
          <RefItemForm action={createFamilyAction} label="Nom de la famille" placeholder="Ex: Informatique" />
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Familles ({families.length})</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {families.length === 0 ? (
              <div className="p-8 text-center text-gray-400">Aucune famille</div>
            ) : (
              families.map((fam) => (
                <div key={fam.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{fam.name}</p>
                      <p className="text-xs text-gray-400">{fam._count.articles} article(s)</p>
                    </div>
                    <RefItemForm
                      action={updateFamilyAction.bind(null, fam.id)}
                      label=""
                      placeholder={fam.name}
                      defaultValue={fam.name}
                      submitLabel="Renommer"
                      compact
                    />
                  </div>
                  {fam.history.length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-gray-400 hover:text-gray-600">
                        Historique ({fam.history.length} version(s))
                      </summary>
                      <div className="mt-2 pl-3 border-l-2 border-gray-200 space-y-1">
                        {fam.history.map((h) => (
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
