import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { NewGuaranteeForm } from "./new-guarantee-form";
import { prisma } from "@/lib/prisma";

export default async function NewGarantiePage() {
  await requirePermission("garanties:create");

  const [customers, articles] = await Promise.all([
    prisma.customer.findMany({
      where:   { isActive: true },
      select:  { id: true, firstName: true, lastName: true, code: true },
      orderBy: { lastName: "asc" },
    }),
    prisma.article.findMany({
      where:   { isActive: true },
      select:  { id: true, designation: true, code: true },
      orderBy: { code: "asc" },
      take: 3500,
    }),
  ]);

  return (
    <>
      <Header title="Nouveau certificat de garantie" />
      <div className="p-6 max-w-2xl">
        <NewGuaranteeForm customers={customers} articles={articles} />
      </div>
    </>
  );
}
