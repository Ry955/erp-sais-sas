import { Header } from "@/components/layout/header";
import { ImportForm } from "./import-form";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { redirect } from "next/navigation";

export default async function ImportArticlesPage() {
  const session = await auth();
  if (!hasPermission(session?.user?.systemRole, "articles:create")) {
    redirect("/dashboard");
  }

  return (
    <>
      <Header title="Importer des articles" />
      <div className="p-6 max-w-3xl">
        <ImportForm />
      </div>
    </>
  );
}
