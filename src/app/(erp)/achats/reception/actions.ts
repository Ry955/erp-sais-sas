"use server";

import { redirect } from "next/navigation";
import { ReceptionCreateSchema } from "@/schemas/reception.schema";
import { createReception } from "@/services/reception.service";
import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";
import { createNotificationsForRole } from "@/services/notification.service";

export type ActionResult = { error: string } | { success: true };

export async function createReceptionAction(data: unknown): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("purchases:create"); } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Accès refusé" };
  }

  const parsed = ReceptionCreateSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "Données invalides : " + parsed.error.issues[0].message };
  }

  let receptionId: string;
  try {
    const result = await createReception(parsed.data, session?.user?.id);
    receptionId = result.id;
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }

  await createNotificationsForRole(["ADMIN", "MANAGER"], {
    type:    "RECEPTION_PENDING",
    title:   "Nouvelle réception",
    message: "Une réception a été créée et attend validation",
    data:    { receptionId },
  });

  redirect("/achats/reception");
}
