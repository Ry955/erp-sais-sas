import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { getCustomerById } from "@/services/customer.service";
import { notFound } from "next/navigation";
import { CustomerForm } from "../../customer-form";
import { updateCustomerAction } from "../../actions";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditCustomerPage({ params }: PageProps) {
  const { id } = await params;
  await requirePermission("clients:edit");

  const customer = await getCustomerById(id);
  if (!customer) notFound();

  const boundAction = async (prev: unknown, formData: FormData) => {
    "use server";
    return updateCustomerAction(id, prev, formData);
  };

  return (
    <>
      <Header title={`Modifier — ${customer.firstName} ${customer.lastName}`} />
      <div className="p-6 max-w-2xl">
        <CustomerForm
          action={boundAction}
          defaultValues={{
            firstName: customer.firstName,
            lastName:  customer.lastName,
            phone:     customer.phone ?? undefined,
            email:     customer.email ?? undefined,
            address:   customer.address ?? undefined,
            birthDate: customer.birthDate
              ? new Date(customer.birthDate).toISOString().split("T")[0]
              : undefined,
            segment: customer.segment,
          }}
          redirectTo={`/clients/${id}`}
        />
      </div>
    </>
  );
}
