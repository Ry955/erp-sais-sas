"use server";

import { z } from "zod";
import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { revalidatePath } from "next/cache";
import {
  createCategory, updateCategory,
  createBrand,    updateBrand,
  createFamily,   updateFamily,
  createSupplier, updateSupplier,
} from "@/services/masterdata.service";

type Result = { success: true } | { error: string } | null;

const NameSchema = z.object({ name: z.string().trim().min(1, "Nom requis").max(200) });

const SupplierCreateSchema = z.object({
  code:         z.string().min(1, "Code requis").max(50).trim(),
  name:         z.string().min(1, "Nom requis").max(200).trim(),
  phone:        z.string().max(30).optional(),
  email:        z.string().email("Email invalide").max(200).optional().or(z.literal("")),
  address:      z.string().max(500).optional(),
  paymentTerms: z.number().int().min(0).max(365).default(30),
});

const SupplierUpdateSchema = z.object({
  name:         z.string().max(200).trim().optional(),
  phone:        z.string().max(30).optional(),
  email:        z.string().email("Email invalide").max(200).optional().or(z.literal("")),
  address:      z.string().max(500).optional(),
  paymentTerms: z.number().int().min(0).max(365).default(30),
});

async function getUid(): Promise<string> {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Non authentifié");
  return session.user.id;
}

// ── CATÉGORIES ──────────────────────────────────────────────────────────────

export async function createCategoryAction(_: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const parsed = NameSchema.safeParse({ name: formData.get("name") });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await createCategory(parsed.data.name, uid);
    revalidatePath("/admin/referentiels/categories");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}

export async function updateCategoryAction(id: string, _: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const parsed = NameSchema.safeParse({ name: formData.get("name") });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await updateCategory(id, parsed.data.name, uid);
    revalidatePath("/admin/referentiels/categories");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}

// ── MARQUES ─────────────────────────────────────────────────────────────────

export async function createBrandAction(_: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const parsed = NameSchema.safeParse({ name: formData.get("name") });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await createBrand(parsed.data.name, uid);
    revalidatePath("/admin/referentiels/marques");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}

export async function updateBrandAction(id: string, _: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const parsed = NameSchema.safeParse({ name: formData.get("name") });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await updateBrand(id, parsed.data.name, uid);
    revalidatePath("/admin/referentiels/marques");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}

// ── FAMILLES ─────────────────────────────────────────────────────────────────

export async function createFamilyAction(_: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const parsed = NameSchema.safeParse({ name: formData.get("name") });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await createFamily(parsed.data.name, uid);
    revalidatePath("/admin/referentiels/familles");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}

export async function updateFamilyAction(id: string, _: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const parsed = NameSchema.safeParse({ name: formData.get("name") });
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await updateFamily(id, parsed.data.name, uid);
    revalidatePath("/admin/referentiels/familles");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}

// ── FOURNISSEURS ────────────────────────────────────────────────────────────

export async function createSupplierAction(_: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const raw = {
      code:         formData.get("code") as string,
      name:         formData.get("name") as string,
      phone:        (formData.get("phone") as string) || undefined,
      email:        (formData.get("email") as string) || undefined,
      address:      (formData.get("address") as string) || undefined,
      paymentTerms: parseInt(formData.get("paymentTerms") as string) || 30,
    };
    const parsed = SupplierCreateSchema.safeParse(raw);
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await createSupplier(parsed.data, uid);
    revalidatePath("/admin/referentiels/fournisseurs");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}

export async function updateSupplierAction(id: string, _: Result, formData: FormData): Promise<Result> {
  try { await requirePermission("articles:edit"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }
  try {
    const raw = {
      name:         (formData.get("name") as string)?.trim() || undefined,
      phone:        (formData.get("phone") as string) || undefined,
      email:        (formData.get("email") as string) || undefined,
      address:      (formData.get("address") as string) || undefined,
      paymentTerms: parseInt(formData.get("paymentTerms") as string) || 30,
    };
    const parsed = SupplierUpdateSchema.safeParse(raw);
    if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Données invalides" };
    const uid = await getUid();
    await updateSupplier(id, parsed.data, uid);
    revalidatePath("/admin/referentiels/fournisseurs");
    return { success: true };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Erreur inconnue" };
  }
}
