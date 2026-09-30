import { NextRequest, NextResponse } from "next/server";
import { ArticleCreateSchema, ArticleListQuerySchema } from "@/schemas/article.schema";
import { listArticles, createArticle } from "@/services/article.service";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import type { SystemRoleType } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

// GET /api/articles — liste paginée avec filtres
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, systemRole: true } });
  if (!dbUser?.isActive) return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });

  try {
    const { searchParams } = new URL(request.url);
    const queryParams = Object.fromEntries(searchParams.entries());

    const parsed = ArticleListQuerySchema.safeParse(queryParams);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Paramètres invalides", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const result = await listArticles(parsed.data);

    if (!hasPermission(dbUser.systemRole as SystemRoleType, "articles:view_purchase_price")) {
      return NextResponse.json({
        ...result,
        data: result.data.map(({ purchasePrice: _p, ...rest }) => rest),
      });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("[GET /api/articles]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// POST /api/articles — créer un article
export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, systemRole: true } });
  if (!dbUser?.isActive) return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });
  if (!hasPermission(dbUser.systemRole as SystemRoleType, "articles:create")) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  try {
    const body = await request.json();

    const parsed = ArticleCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides", details: parsed.error.flatten() },
        { status: 422 }
      );
    }

    const userId = session.user.id;
    const article = await createArticle(parsed.data, userId);

    return NextResponse.json(article, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("existe déjà")) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("[POST /api/articles]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
