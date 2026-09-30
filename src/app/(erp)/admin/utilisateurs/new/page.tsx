import { Header } from "@/components/layout/header";
import { NewUserForm } from "./new-user-form";
import { requirePermission } from "@/lib/require-permission";

export default async function NewUtilisateurPage() {
  await requirePermission("users:create");
  return (
    <>
      <Header title="Nouvel utilisateur" />
      <div className="p-6 max-w-xl">
        <NewUserForm />
      </div>
    </>
  );
}
