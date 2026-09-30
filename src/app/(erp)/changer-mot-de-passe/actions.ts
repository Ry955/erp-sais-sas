"use server";

import { auth, signOut } from "@/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

const ChangePasswordSchema = z.object({
  currentPassword: z.string().max(128).optional(),
  newPassword: z.string()
    .min(8, { error: "8 caractères minimum" })
    .max(128, { error: "128 caractères maximum" })
    .regex(/[A-Z]/, { error: "Au moins 1 majuscule" })
    .regex(/[0-9]/, { error: "Au moins 1 chiffre" }),
  confirm: z.string().max(128),
}).refine((d) => d.newPassword === d.confirm, {
  message: "Les mots de passe ne correspondent pas",
  path:    ["confirm"],
});

export async function changePasswordAction(_prev: unknown, formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Non authentifié" };

  const parsed = ChangePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword:     formData.get("newPassword"),
    confirm:         formData.get("confirm"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const user = await prisma.user.findUnique({ where: { id: session.user.id } });
  if (!user) return { error: "Utilisateur introuvable" };

  // Old password required unless this is a forced first-time change
  if (!user.mustChangePassword) {
    if (!parsed.data.currentPassword) return { error: "Mot de passe actuel requis" };
    const valid = await bcrypt.compare(parsed.data.currentPassword, user.password);
    if (!valid) return { error: "Mot de passe actuel incorrect" };
  }

  const hashed = await bcrypt.hash(parsed.data.newPassword, 12);

  await prisma.user.update({
    where: { id: session.user.id },
    data:  { password: hashed, mustChangePassword: false },
  });

  // Déconnecter pour renouveler le JWT (sans mustChangePassword)
  await signOut({ redirectTo: "/login?changed=1" });
}
