import { Header } from "@/components/layout/header";
import { ReceptionForm } from "@/components/forms/reception-form";
import { createReceptionAction } from "../actions";
import { requirePermission } from "@/lib/require-permission";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";

async function getFormData() {
  const [suppliers, locations, articles] = await Promise.all([
    prisma.supplier.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.location.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
    prisma.article.findMany({
      where:   { isActive: true },
      select:  { id: true, code: true, designation: true },
      orderBy: { code: "asc" },
    }),
  ]);
  return { suppliers, locations, articles };
}

export default async function NewReceptionPage() {
  await requirePermission("purchases:create");
  const { suppliers, locations, articles } = await getFormData();

  return (
    <>
      <Header title="Nouvelle réception" />
      <div className="p-6 max-w-4xl">
        <div className="mb-4">
          <Link href="/achats/reception" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
            <ArrowLeft size={16} /> Retour aux réceptions
          </Link>
        </div>
        <ReceptionForm
          suppliers={suppliers}
          locations={locations}
          articles={articles}
          onSubmit={createReceptionAction}
        />
      </div>
    </>
  );
}
