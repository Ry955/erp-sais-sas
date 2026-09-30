import { Header } from "@/components/layout/header";
import { ArticleForm } from "@/components/forms/article-form";
import { updateArticleAction } from "../../actions";
import { getArticleById } from "@/services/article.service";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { ArticlePhotoUpload } from "@/components/forms/article-photo-upload";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface PageProps {
  params: Promise<{ id: string }>;
}

async function getFormData() {
  const [categories, brands, families, units, subCategories, subFamilies] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.brand.findMany({ orderBy: { name: "asc" } }),
    prisma.family.findMany({ orderBy: { name: "asc" } }),
    prisma.unitOfMeasure.findMany({ orderBy: { name: "asc" } }),
    prisma.subCategory.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, categoryId: true } }),
    prisma.subFamily.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, familyId: true } }),
  ]);
  return { categories, brands, families, units, subCategories, subFamilies };
}

export default async function EditArticlePage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();
  const role                = session?.user?.systemRole ?? "VIEWER";
  const canEdit             = hasPermission(role, "articles:edit");
  const canViewPurchasePrice = hasPermission(role, "articles:view_purchase_price");

  const [article, formData, priceHistory] = await Promise.all([
    getArticleById(id),
    getFormData(),
    prisma.articlePriceHistory.findMany({
      where:   { articleId: id },
      orderBy: { validFrom: "desc" },
      take: 20,
    }),
  ]);

  if (!article) notFound();

  const updateAction = async (data: Parameters<typeof updateArticleAction>[1]) => {
    "use server";
    return updateArticleAction(id, data);
  };

  return (
    <>
      <Header title={`Modifier — ${article.designation}`} />
      <div className="p-6 max-w-4xl space-y-8">
        <ArticlePhotoUpload
          articleId={id}
          currentUrl={article.photoUrl ?? null}
          canEdit={canEdit}
        />
        <ArticleForm
          article={{
            id: article.id,
            code: article.code,
            designation: article.designation,
            shortDesignation: article.shortDesignation ?? undefined,
            description: article.description ?? undefined,
            categoryId:    article.categoryId ?? undefined,
            subCategoryId: article.subCategoryId ?? undefined,
            brandId:       article.brandId ?? undefined,
            familyId:      article.familyId ?? undefined,
            subFamilyId:   article.subFamilyId ?? undefined,
            unitId:        article.unitId ?? undefined,
            taxRate:       Number(article.taxRate),
            purchasePrice: canViewPurchasePrice ? Number(article.purchasePrice) : 0,
            salePrice:     Number(article.salePrice),
            promoPrice: article.promoPrice ? Number(article.promoPrice) : undefined,
            minStock: article.minStock,
            maxStock: article.maxStock,
            isActive: article.isActive,
          }}
          {...formData}
          onSubmit={updateAction}
          showPurchasePrice={canViewPurchasePrice}
        />

        {/* Historique des prix */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Historique des prix</h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Chaque modification de prix est enregistrée automatiquement
            </p>
          </div>
          {priceHistory.length === 0 ? (
            <p className="text-center py-8 text-gray-400 text-sm">
              Aucun changement de prix enregistré pour cet article
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead className="font-semibold">Valide du</TableHead>
                  <TableHead className="font-semibold">Au</TableHead>
                  {canViewPurchasePrice && <TableHead className="font-semibold text-right">Prix achat</TableHead>}
                  <TableHead className="font-semibold text-right">Prix vente</TableHead>
                  <TableHead className="font-semibold text-right">Promo</TableHead>
                  <TableHead className="font-semibold text-right">TVA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {priceHistory.map((h) => (
                  <TableRow key={h.id} className="hover:bg-gray-50">
                    <TableCell className="text-sm">
                      {h.validFrom.toLocaleDateString("fr-FR", {
                        day: "2-digit", month: "2-digit", year: "numeric",
                        hour: "2-digit", minute: "2-digit",
                      })}
                    </TableCell>
                    <TableCell className="text-sm text-gray-500">
                      {h.validTo
                        ? h.validTo.toLocaleDateString("fr-FR", {
                            day: "2-digit", month: "2-digit", year: "numeric",
                            hour: "2-digit", minute: "2-digit",
                          })
                        : <span className="text-green-600 font-medium">En cours</span>}
                    </TableCell>
                    {canViewPurchasePrice && (
                      <TableCell className="text-right font-mono text-sm">
                        {Number(h.purchasePrice).toFixed(2)} €
                      </TableCell>
                    )}
                    <TableCell className="text-right font-mono text-sm">
                      {Number(h.salePrice).toFixed(2)} €
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-gray-500">
                      {h.promoPrice ? `${Number(h.promoPrice).toFixed(2)} €` : "—"}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-gray-500">
                      {Number(h.taxRate).toFixed(1)}%
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </div>
    </>
  );
}
