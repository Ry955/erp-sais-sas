import { NextRequest, NextResponse } from "next/server";
import { ArticleUpdateSchema } from "@/schemas/article.schema";
import { getArticleById, updateArticle, deleteArticle } from "@/services/article.service";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import type { SystemRoleType } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";

type Params = { params: Promise<{ id: string }> };

// GET /api/articles/:id — récupérer un article
export async function GET(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, systemRole: true } });
  if (!dbUser?.isActive) return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });

  try {
    const { id } = await params;
    const article = await getArticleById(id);
    if (!article) {
      return NextResponse.json({ error: "Article introuvable" }, { status: 404 });
    }

    // Masquer le prix d'achat — utilise le rôle BDD, pas le rôle JWT (évite le role forgery)
    if (!hasPermission(dbUser.systemRole as SystemRoleType, "articles:view_purchase_price")) {
      const { purchasePrice: _purchasePrice, ...rest } = article as typeof article & { purchasePrice?: unknown };
      return NextResponse.json(rest);
    }

    return NextResponse.json(article);
  } catch (error) {
    console.error("[GET /api/articles/:id]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// PUT /api/articles/:id — modifier un article
export async function PUT(request: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, systemRole: true } });
  if (!dbUser?.isActive) return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });
  if (!hasPermission(dbUser.systemRole as SystemRoleType, "articles:edit")) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const parsed = ArticleUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Données invalides", details: parsed.error.flatten() },
        { status: 422 }
      );
    }

    const userId = session.user.id;
    const article = await updateArticle(id, parsed.data, userId);
    return NextResponse.json(article);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "Article introuvable") {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }
      if (error.message.includes("existe déjà")) {
        return NextResponse.json({ error: error.message }, { status: 409 });
      }
    }
    console.error("[PUT /api/articles/:id]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}

// DELETE /api/articles/:id — désactiver un article (soft delete)
export async function DELETE(_req: NextRequest, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "Non authentifié" }, { status: 401 });

  const dbUser = await prisma.user.findUnique({ where: { id: session.user.id }, select: { isActive: true, systemRole: true } });
  if (!dbUser?.isActive) return NextResponse.json({ error: "Compte désactivé" }, { status: 403 });
  if (!hasPermission(dbUser.systemRole as SystemRoleType, "articles:delete")) {
    return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
  }

  try {
    const { id } = await params;
    const userId = session.user.id;
    const article = await deleteArticle(id, userId);
    return NextResponse.json(article);
  } catch (error) {
    if (error instanceof Error && error.message === "Article introuvable") {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    console.error("[DELETE /api/articles/:id]", error);
    return NextResponse.json({ error: "Erreur serveur" }, { status: 500 });
  }
}
