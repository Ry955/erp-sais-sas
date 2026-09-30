import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { CustomerForm } from "../customer-form";
import { createCustomerAction } from "../actions";

export default async function NewClientPage() {
  await requirePermission("clients:create");

  return (
    <>
      <Header title="Nouveau client" />
      <div className="p-6 max-w-2xl">
        <CustomerForm action={createCustomerAction} />
      </div>
    </>
  );
}
