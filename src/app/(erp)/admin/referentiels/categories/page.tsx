import { Header } from "@/components/layout/header";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { listCategories } from "@/services/masterdata.service";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { RefItemForm } from "../ref-item-form";
import { createCategoryAction, updateCategoryAction } from "../actions";
import { requirePermission } from "@/lib/require-permission";

export default async function CategoriesPage() {
  await requirePermission("articles:edit");
  const categories = await listCategories();

  return (
    <>
      <Header title="Catégories" />
      <div className="p-6 max-w-4xl space-y-6">

        <Link href="/admin/referentiels" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
          <ArrowLeft size={16} /> Référentiels
        </Link>

        {/* Formulaire de création */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <h3 className="font-semibold text-gray-800 mb-4">Nouvelle catégorie</h3>
          <RefItemForm action={createCategoryAction} label="Nom de la catégorie" placeholder="Ex: Électronique" />
        </div>

        {/* Liste des catégories */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">
              Catégories ({categories.length})
            </h3>
          </div>
          <div className="divide-y divide-gray-100">
            {categories.length === 0 ? (
              <div className="p-8 text-center text-gray-400">Aucune catégorie</div>
            ) : (
              categories.map((cat) => (
                <div key={cat.id} className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-gray-900">{cat.name}</p>
                      <p className="text-xs text-gray-400">{cat._count.articles} article(s)</p>
                    </div>
                    <RefItemForm
                      action={updateCategoryAction.bind(null, cat.id)}
                      label=""
                      placeholder={cat.name}
                      defaultValue={cat.name}
                      submitLabel="Renommer"
                      compact
                    />
                  </div>
                  {/* Historique */}
                  {cat.history.length > 0 && (
                    <details className="text-xs">
                      <summary className="cursor-pointer text-gray-400 hover:text-gray-600">
                        Historique ({cat.history.length} version(s))
                      </summary>
                      <div className="mt-2 pl-3 border-l-2 border-gray-200 space-y-1">
                        {cat.history.map((h) => (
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
