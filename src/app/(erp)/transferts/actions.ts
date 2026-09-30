"use server";

import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { TransferCreateSchema } from "@/schemas/transfer.schema";
import {
  createTransfer,
  validateTransfer,
  shipTransfer,
  receiveTransfer,
  cancelTransfer,
} from "@/services/transfer.service";
import { requirePermission } from "@/lib/require-permission";

export type ActionResult = { error: string } | { success: true };

export async function createTransferAction(data: unknown): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("transfers:create"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const parsed = TransferCreateSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "Données invalides : " + parsed.error.issues[0].message };
  }
  try {
    await createTransfer(parsed.data, session?.user?.id);
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
  redirect("/transferts");
}

export async function validateTransferAction(id: string): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("transfers:validate"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await validateTransfer(id, session?.user?.id);
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}

export async function shipTransferAction(id: string): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("transfers:ship"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await shipTransfer(id, session?.user?.id);
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}

export async function receiveTransferAction(id: string): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("transfers:receive"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await receiveTransfer(id, session?.user?.id);
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}

export async function cancelTransferAction(id: string): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("transfers:validate"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await cancelTransfer(id, session?.user?.id);
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}
