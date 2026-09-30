import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import type { UserCreateInput } from "@/schemas/user.schema";
import { writeAuditLog } from "@/lib/audit";

export function generatePassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$";
  const bytes = randomBytes(12);
  let pwd = Array.from(bytes).map((b) => chars[b % chars.length]).join("");
  // Garantir au moins 1 majuscule, 1 chiffre, 1 spécial
  if (!/[A-Z]/.test(pwd)) pwd = "A" + pwd.slice(1);
  if (!/[0-9]/.test(pwd)) pwd = pwd.slice(0, -2) + "4" + pwd.slice(-1);
  if (!/[!@#$]/.test(pwd)) pwd = pwd.slice(0, -1) + "!";
  return pwd;
}

export async function listUsers() {
  return prisma.user.findMany({
    where:   { email: { not: "system@erp.local" } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, firstName: true, lastName: true,
      email: true, username: true, systemRole: true,
      isActive: true, mustChangePassword: true, createdAt: true,
    },
  });
}

export async function createUser(data: UserCreateInput, auditUserId?: string) {
  const plainPassword  = generatePassword();
  const hashedPassword = await bcrypt.hash(plainPassword, 12);

  let user: Awaited<ReturnType<typeof prisma.user.create>>;
  try {
    user = await prisma.user.create({
      data: {
        firstName:          data.firstName,
        lastName:           data.lastName,
        email:              data.email,
        username:           data.username ?? null,
        password:           hashedPassword,
        systemRole:         data.systemRole,
        mustChangePassword: true,
        isActive:           true,
      },
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      const fields = (err.meta?.target ?? []) as string[];
      if (fields.some((f) => f.includes("email")))    throw new Error(`L'email "${data.email}" est déjà utilisé`);
      if (fields.some((f) => f.includes("username"))) throw new Error(`Le pseudo "${data.username}" est déjà pris`);
    }
    throw err;
  }

  // plainPassword is never audit-logged — only metadata is recorded
  await writeAuditLog({ userId: auditUserId, action: "CREATE", resource: "User", resourceId: user.id,
    newValue: { email: user.email, systemRole: user.systemRole } });

  // returned in plaintext only once, never stored again
  return { user, plainPassword };
}

export async function toggleUserActive(id: string, auditUserId?: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new Error("Utilisateur introuvable");
  const updated = await prisma.user.update({
    where: { id },
    data:  { isActive: !user.isActive },
  });
  await writeAuditLog({ userId: auditUserId, action: user.isActive ? "DEACTIVATE" : "ACTIVATE",
    resource: "User", resourceId: id, newValue: { isActive: updated.isActive } });
  return updated;
}

export async function resetUserPassword(id: string, auditUserId?: string): Promise<{ plainPassword: string }> {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new Error("Utilisateur introuvable");
  if (user.email === "system@erp.local") throw new Error("Impossible de réinitialiser le compte système");

  const plainPassword  = generatePassword();
  const hashedPassword = await bcrypt.hash(plainPassword, 12);

  await prisma.user.update({
    where: { id },
    data:  { password: hashedPassword, mustChangePassword: true },
  });

  // Password hash is never included in the audit log
  await writeAuditLog({ userId: auditUserId, action: "RESET_PASSWORD", resource: "User", resourceId: id });

  return { plainPassword };
}
