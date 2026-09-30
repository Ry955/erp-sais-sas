import { NextRequest, NextResponse } from "next/server";
import { importArticles } from "@/services/import.service";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import type { SystemRoleType } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

// Augmente le timeout pour les imports volumineux (Vercel / Next.js)
export const maxDuration = 60;

function isValidSpreadsheetBytes(bytes: Uint8Array, filename: string): boolean {
  if (filename.match(/\.csv$/i)) return true; // CSV: plain text, no magic bytes
  // XLSX (ZIP): PK\x03\x04
  const isXLSX = bytes[0] === 0x50 && bytes[1] === 0x4B && bytes[2] === 0x03 && bytes[3] === 0x04;
  // XLS (OLE2): D0 CF 11 E0
  const isXLS  = bytes[0] === 0xD0 && bytes[1] === 0xCF && bytes[2] === 0x11 && bytes[3] === 0xE0;
  return isXLSX || isXLS;
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  // Re-check isActive and systemRole from DB — JWT alone cannot reflect deactivation or role changes
  const dbUser = await prisma.user.findUnique({
    where:  { id: session.user.id },
    select: { isActive: true, systemRole: true },
  });
  if (!dbUser?.isActive) return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });
  if (!hasPermission(dbUser.systemRole as SystemRoleType, "articles:create")) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  try {
    const formData = await req.formData();
    const file     = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "Aucun fichier fourni" }, { status: 400 });
    }

    if (!file.name.match(/\.(xlsx|xls|csv)$/i)) {
      return NextResponse.json({ error: "Format non supporté. Utilisez .xlsx, .xls ou .csv" }, { status: 400 });
    }

    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: "Fichier trop volumineux (max 20 Mo)" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();

    // Validate real content via magic bytes — extension and MIME type are spoofable
    if (!isValidSpreadsheetBytes(new Uint8Array(arrayBuffer), file.name)) {
      return NextResponse.json({ error: "Contenu du fichier invalide" }, { status: 400 });
    }

    const userId = session.user.id;
    const result = await importArticles(arrayBuffer, file.name, userId);

    return NextResponse.json(result);
  } catch (err) {
    console.error("Import error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Erreur serveur" },
      { status: 500 }
    );
  }
}
