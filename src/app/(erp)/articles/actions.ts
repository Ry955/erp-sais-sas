"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { ArticleCreateSchema, ArticleUpdateSchema } from "@/schemas/article.schema";
import { createArticle, updateArticle, deleteArticle } from "@/services/article.service";
import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/audit";

const UPLOAD_URL_RE = /^\/uploads\/articles\/[a-f0-9]{24}\.(jpg|png|webp|gif)$/;

export type ActionResult = { error: string } | { success: true };

export async function createArticleAction(data: unknown): Promise<ActionResult> {
  // Session userId required — getSystemUserId() would attribute audit entries to the system actor
  const session = await auth();
  try { await requirePermission("articles:create"); } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Accès refusé" };
  }

  const parsed = ArticleCreateSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "Données invalides : " + parsed.error.issues[0].message };
  }

  const uid = session?.user?.id;
  if (!uid) return { error: "Session invalide" };

  let article: { id: string };
  try {
    article = await createArticle(parsed.data, uid);
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }

  redirect(`/articles/${article.id}/edit`);
}

export async function updateArticleAction(id: string, data: unknown): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("articles:edit"); } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Accès refusé" };
  }

  const parsed = ArticleUpdateSchema.safeParse(data);
  if (!parsed.success) {
    return { error: "Données invalides : " + parsed.error.issues[0].message };
  }

  const uid = session?.user?.id;
  if (!uid) return { error: "Session invalide" };

  try {
    await updateArticle(id, parsed.data, uid);
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }

  redirect("/articles");
}

export async function deleteArticleAction(id: string): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("articles:delete"); } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Accès refusé" };
  }

  const uid = session?.user?.id;
  if (!uid) return { error: "Session invalide" };

  try {
    await deleteArticle(id, uid);
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}

export async function updateArticlePhotoAction(
  id: string,
  photoUrl: string | null
): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("articles:edit"); } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Accès refusé" };
  }
  if (photoUrl !== null && !UPLOAD_URL_RE.test(photoUrl)) {
    return { error: "URL de photo invalide" };
  }

  try {
    await prisma.article.update({ where: { id }, data: { photoUrl } });
    revalidatePath(`/articles/${id}`);
    await writeAuditLog({ userId: session?.user?.id, action: "UPDATE", resource: "Article", resourceId: id, newValue: { photoUrl } });
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}

export async function toggleArticleAction(id: string, currentlyActive: boolean): Promise<ActionResult> {
  const session = await auth();
  try { await requirePermission("articles:edit"); } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Accès refusé" };
  }

  const uid = session?.user?.id;
  if (!uid) return { error: "Session invalide" };

  try {
    await updateArticle(id, { isActive: !currentlyActive }, uid);
    return { success: true };
  } catch (err) {
    if (err instanceof Error) return { error: err.message };
    return { error: "Erreur serveur" };
  }
}
