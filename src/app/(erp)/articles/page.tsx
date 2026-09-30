import { Header } from "@/components/layout/header";
import { ArticlesTable } from "./articles-table";
import { listArticles } from "@/services/article.service";
import { ArticleListQuerySchema } from "@/schemas/article.schema";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Plus, Upload } from "lucide-react";
import Link from "next/link";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

export default async function ArticlesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = ArticleListQuerySchema.parse(params);

  const [result, session] = await Promise.all([listArticles(query), auth()]);
  const role = session?.user?.systemRole ?? "VIEWER";
  const canViewPurchasePrice = hasPermission(role, "articles:view_purchase_price");

  return (
    <>
      <Header title="Articles" />
      <div className="p-6 flex flex-col gap-4">
        {/* Barre d'action */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            {result.total} article{result.total > 1 ? "s" : ""} au total
          </p>
          <div className="flex gap-2">
            {hasPermission(role, "articles:create") && (
              <Link href="/articles/import" className={cn(buttonVariants({ variant: "outline" }), "gap-2")}>
                <Upload size={16} /> Importer
              </Link>
            )}
            {hasPermission(role, "articles:create") && (
              <Link href="/articles/new" className={cn(buttonVariants(), "gap-2")}>
                <Plus size={16} /> Nouvel article
              </Link>
            )}
          </div>
        </div>

        {/* Tableau */}
        <ArticlesTable
          data={result.data.map((a) => ({
            ...a,
            purchasePrice: canViewPurchasePrice ? Number(a.purchasePrice) : 0,
            salePrice:     Number(a.salePrice),
            taxRate:       Number(a.taxRate),
            promoPrice:    a.promoPrice ? Number(a.promoPrice) : null,
          }))}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          totalPages={result.totalPages}
          currentSearch={params.search ?? ""}
          showPurchasePrice={canViewPurchasePrice}
          role={role}
        />
      </div>
    </>
  );
}
