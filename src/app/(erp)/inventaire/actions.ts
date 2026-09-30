"use server";

import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { InventoryCreateSchema, InventoryLineUpdateSchema } from "@/schemas/inventory.schema";
import {
  createInventory,
  validateInventory,
  updateInventoryLine,
} from "@/services/inventory.service";
import { revalidatePath } from "next/cache";

export async function createInventoryAction(_: unknown, formData: FormData) {
  const session = await auth();
  try { await requirePermission("inventory:create"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const raw = {
    locationId: formData.get("locationId"),
    type:       formData.get("type"),
    notes:      formData.get("notes") || undefined,
  };

  const parsed = InventoryCreateSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    const inv = await createInventory(parsed.data, session!.user!.id!);
    revalidatePath("/inventaire");
    return { success: true, id: inv.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function updateLineAction(lineId: string, countedQty: number) {
  const session = await auth();
  try { await requirePermission("inventory:create"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const parsed = InventoryLineUpdateSchema.safeParse({ countedQty });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  try {
    await updateInventoryLine(lineId, parsed.data.countedQty, session!.user!.id!);
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function validateInventoryAction(inventoryId: string) {
  const session = await auth();
  try { await requirePermission("inventory:validate"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await validateInventory(inventoryId, session!.user!.id!);
    revalidatePath("/inventaire");
    revalidatePath(`/inventaire/${inventoryId}`);
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}
