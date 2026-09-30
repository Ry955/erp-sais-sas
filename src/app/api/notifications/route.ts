import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { listForUser, getUnreadCount, markAllRead } from "@/services/notification.service";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  const [items, count] = await Promise.all([
    listForUser(session.user.id, 20),
    getUnreadCount(session.user.id),
  ]);

  return NextResponse.json({ count, items });
}

export async function POST() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });

  await markAllRead(session.user.id);
  return NextResponse.json({ success: true });
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });
  const { id } = await req.json() as { id: string };
  if (!id) return NextResponse.json({ error: "id requis" }, { status: 400 });
  await prisma.notification.updateMany({
    where: { id, userId: session.user.id },
    data:  { read: true },
  });
  return NextResponse.json({ ok: true });
}
