"use server";

import { revalidatePath } from "next/cache";
import { UserCreateSchema } from "@/schemas/user.schema";
import { createUser, toggleUserActive, resetUserPassword } from "@/services/user.service";
import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";

export type UserActionResult =
  | { error: string }
  | { success: true; plainPassword: string; userName: string };

export async function createUserAction(data: unknown): Promise<UserActionResult> {
  const session = await auth();
  try { await requirePermission("users:create"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const parsed = UserCreateSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "Données invalides : " + parsed.error.issues[0].message };
  }

  try {
    const { user, plainPassword } = await createUser(parsed.data, session?.user?.id);
    revalidatePath("/admin/utilisateurs");
    return {
      success: true,
      plainPassword,
      userName: `${user.firstName} ${user.lastName}`,
    };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}

export async function toggleUserAction(id: string): Promise<{ error: string } | { success: true }> {
  const session = await auth();
  try { await requirePermission("users:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    await toggleUserActive(id, session?.user?.id);
    revalidatePath("/admin/utilisateurs");
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}

export type ResetPasswordResult =
  | { error: string }
  | { success: true; plainPassword: string };

export async function resetPasswordAction(id: string): Promise<ResetPasswordResult> {
  const session = await auth();
  try { await requirePermission("users:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  try {
    const { plainPassword } = await resetUserPassword(id, session?.user?.id);
    return { success: true, plainPassword };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}
