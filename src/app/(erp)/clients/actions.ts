"use server";

import { revalidatePath } from "next/cache";
import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";
import {
  createCustomer,
  updateCustomer,
  toggleCustomerActive,
} from "@/services/customer.service";
import { CustomerCreateSchema, CustomerUpdateSchema } from "@/schemas/customer.schema";

export async function createCustomerAction(_prev: unknown, formData: FormData) {
  const session = await auth();
  try { await requirePermission("clients:create"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const raw = {
    firstName: formData.get("firstName"),
    lastName:  formData.get("lastName"),
    phone:     formData.get("phone") || undefined,
    email:     formData.get("email") || undefined,
    address:   formData.get("address") || undefined,
    birthDate: formData.get("birthDate") || undefined,
    segment:   formData.get("segment"),
  };
  const result = CustomerCreateSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Données invalides" };
  }

  try {
    const customer = await createCustomer(result.data, session!.user!.id!);
    revalidatePath("/clients");
    return { success: true, id: customer.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function updateCustomerAction(id: string, _prev: unknown, formData: FormData) {
  const session = await auth();
  try { await requirePermission("clients:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const raw = {
    firstName: formData.get("firstName"),
    lastName:  formData.get("lastName"),
    phone:     formData.get("phone") || undefined,
    email:     formData.get("email") || undefined,
    address:   formData.get("address") || undefined,
    birthDate: formData.get("birthDate") || undefined,
    segment:   formData.get("segment"),
  };
  const result = CustomerUpdateSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Données invalides" };
  }

  try {
    await updateCustomer(id, result.data, session!.user!.id!);
    revalidatePath("/clients");
    revalidatePath(`/clients/${id}`);
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function toggleCustomerAction(id: string): Promise<{ error: string } | { success: true }> {
  const session = await auth();
  try { await requirePermission("clients:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    await toggleCustomerActive(id, session?.user?.id);
    revalidatePath("/clients");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}
