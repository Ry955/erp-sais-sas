import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { requirePermission } from "@/lib/require-permission";
import { listCategories, listBrands, listFamilies, listSuppliers, backfillMasterdataHistory } from "@/services/masterdata.service";
import { Tag, Bookmark, Layers, Truck } from "lucide-react";

export default async function ReferentielsPage() {
  await requirePermission("articles:edit");
  // backfill des entrées d'historique manquantes
  await backfillMasterdataHistory();

  const [categories, brands, families, suppliers] = await Promise.all([
    listCategories(),
    listBrands(),
    listFamilies(),
    listSuppliers(),
  ]);

  const sections = [
    {
      label:   "Catégories",
      href:    "/admin/referentiels/categories",
      icon:    Tag,
      count:   categories.length,
      color:   "bg-blue-50 border-blue-200 text-blue-700",
      iconBg:  "bg-blue-100",
    },
    {
      label:   "Marques",
      href:    "/admin/referentiels/marques",
      icon:    Bookmark,
      count:   brands.length,
      color:   "bg-purple-50 border-purple-200 text-purple-700",
      iconBg:  "bg-purple-100",
    },
    {
      label:   "Familles",
      href:    "/admin/referentiels/familles",
      icon:    Layers,
      count:   families.length,
      color:   "bg-green-50 border-green-200 text-green-700",
      iconBg:  "bg-green-100",
    },
    {
      label:   "Fournisseurs",
      href:    "/admin/referentiels/fournisseurs",
      icon:    Truck,
      count:   suppliers.length,
      color:   "bg-orange-50 border-orange-200 text-orange-700",
      iconBg:  "bg-orange-100",
    },
  ];

  return (
    <>
      <Header title="Référentiels (Master Data)" />
      <div className="p-6 max-w-4xl space-y-6">

        <p className="text-sm text-gray-500">
          Gérez les données de référence du système. Chaque modification est historisée avec sa date de validité.
        </p>

        <div className="grid grid-cols-2 gap-4">
          {sections.map(({ label, href, icon: Icon, count, color, iconBg }) => (
            <Link key={href} href={href}>
              <div className={`border rounded-xl p-6 hover:shadow-md transition-shadow cursor-pointer ${color}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
                    <Icon size={24} />
                  </div>
                  <span className="text-3xl font-bold">{count}</span>
                </div>
                <h2 className="text-lg font-semibold">{label}</h2>
                <p className="text-sm opacity-75 mt-1">Gérer et historiser →</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
