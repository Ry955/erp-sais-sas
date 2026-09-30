"use server";

import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { validateTransfer, refuseTransfer } from "@/services/pos.service";
import { revalidatePath } from "next/cache";

export async function validateTransferAction(transferId: string, note?: string) {
  const session = await auth();
  try { await requirePermission("caisse:manage"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await validateTransfer(transferId, session!.user!.id!, note);
    revalidatePath("/caisse");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function refuseTransferAction(transferId: string, note?: string) {
  const session = await auth();
  try { await requirePermission("caisse:manage"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await refuseTransfer(transferId, session!.user!.id!, note);
    revalidatePath("/caisse");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}
