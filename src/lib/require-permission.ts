import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { assertPermission, Permission } from "./permissions";

export async function requirePermission(permission: Permission): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié");

  // Re-check isActive, systemRole, and mustChangePassword from DB on every action —
  // JWT cannot reflect real-time changes (up to 8h stale)
  const user = await prisma.user.findUnique({
    where:  { id: session.user.id },
    select: { isActive: true, systemRole: true, mustChangePassword: true },
  });
  if (!user?.isActive) throw new Error("Compte désactivé");
  if (user.mustChangePassword) throw new Error("Changement de mot de passe requis");

  assertPermission(user.systemRole, permission);
}
