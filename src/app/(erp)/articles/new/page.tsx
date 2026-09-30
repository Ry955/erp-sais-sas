import { Header } from "@/components/layout/header";
import { ArticleForm } from "@/components/forms/article-form";
import { createArticleAction } from "../actions";
import { prisma } from "@/lib/prisma";
import { requirePermission } from "@/lib/require-permission";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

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

export default async function NewArticlePage() {
  await requirePermission("articles:create");
  const { categories, brands, families, units, subCategories, subFamilies } = await getFormData();

  return (
    <>
      <Header title="Nouvel article" />
      <div className="p-6 max-w-4xl">
        <div className="mb-4">
          <Link href="/articles" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
            <ArrowLeft size={16} /> Retour aux articles
          </Link>
        </div>
        <ArticleForm
          categories={categories}
          brands={brands}
          families={families}
          units={units}
          subCategories={subCategories}
          subFamilies={subFamilies}
          onSubmit={createArticleAction}
        />
      </div>
    </>
  );
}
