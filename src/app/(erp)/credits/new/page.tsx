import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { NewCreditForm } from "./new-credit-form";
import { prisma } from "@/lib/prisma";

export default async function NewCreditPage() {
  await requirePermission("credits:create");

  const customers = await prisma.customer.findMany({
    where:   { isActive: true },
    select:  { id: true, firstName: true, lastName: true, code: true },
    orderBy: { lastName: "asc" },
  });

  return (
    <>
      <Header title="Nouveau crédit client" />
      <div className="p-6 max-w-2xl">
        <NewCreditForm customers={customers} />
      </div>
    </>
  );
}
