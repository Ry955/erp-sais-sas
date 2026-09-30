import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import type { SystemRoleType } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

const MAX_SIZE = 5 * 1024 * 1024; // 5 Mo

// Client-provided Content-Type is spoofable — MIME type is detected from magic bytes
function detectMimeType(buf: Buffer): string | null {
  if (buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return "image/jpeg";
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4E && buf[3] === 0x47) return "image/png";
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return "image/gif";
  if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
      buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50) return "image/webp";
  return null;
}
const EXT_MAP: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  // Re-check isActive and systemRole from DB — JWT alone cannot reflect deactivation or role changes
  const dbUser = await prisma.user.findUnique({
    where:  { id: session.user.id },
    select: { isActive: true, systemRole: true },
  });
  if (!dbUser?.isActive) return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });

  if (!hasPermission(dbUser.systemRole as SystemRoleType, "articles:edit")) {
    return NextResponse.json({ error: "Permission refusée" }, { status: 403 });
  }

  const formData = await req.formData();
  const file     = formData.get("file") as File | null;

  if (!file) return NextResponse.json({ error: "Aucun fichier" }, { status: 400 });
  if (file.size > MAX_SIZE) return NextResponse.json({ error: "Fichier trop grand (max 5 Mo)" }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());

  // Validate against real file content, not client-declared type
  const detectedType = detectMimeType(buffer);
  if (!detectedType) {
    return NextResponse.json({ error: "Format non supporté (JPG, PNG, WebP, GIF)" }, { status: 400 });
  }

  // Extension derived from actual content — never from client filename
  const ext      = EXT_MAP[detectedType];
  const filename = `${randomBytes(12).toString("hex")}.${ext}`;
  const path     = join(process.cwd(), "public", "uploads", "articles", filename);

  await writeFile(path, buffer);

  return NextResponse.json({ url: `/uploads/articles/${filename}` });
}
