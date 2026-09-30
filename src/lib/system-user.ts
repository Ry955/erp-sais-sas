import { prisma } from "@/lib/prisma";

let cachedId: string | null = null;

export async function getSystemUserId(): Promise<string> {
  if (cachedId) return cachedId;
  const user = await prisma.user.findUniqueOrThrow({
    where:  { email: "system@erp.local" },
    select: { id: true },
  });
  cachedId = user.id;
  return user.id;
}
