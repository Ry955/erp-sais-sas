import { Header } from "@/components/layout/header";
import { TransferForm } from "@/components/forms/transfer-form";
import { createTransferAction } from "../actions";
import { requirePermission } from "@/lib/require-permission";
import { prisma } from "@/lib/prisma";

async function getFormData() {
  const [locations, articles, stocks] = await Promise.all([
    prisma.location.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.article.findMany({
      where:   { isActive: true },
      select:  { id: true, code: true, designation: true },
      orderBy: { code: "asc" },
    }),
    prisma.stock.findMany({
      where:   { variantId: null },
      select:  { articleId: true, locationId: true, available: true },
    }),
  ]);

  return {
    locations,
    articles,
    stocks: stocks.map((s) => ({
      articleId:  s.articleId,
      locationId: s.locationId,
      available:  Number(s.available),
    })),
  };
}

export default async function NewTransferPage() {
  await requirePermission("transfers:create");
  const { locations, articles, stocks } = await getFormData();

  return (
    <>
      <Header title="Nouveau transfert de stock" />
      <div className="p-6 max-w-4xl">
        <TransferForm
          locations={locations}
          articles={articles}
          stocks={stocks}
          onSubmit={createTransferAction}
        />
      </div>
    </>
  );
}
