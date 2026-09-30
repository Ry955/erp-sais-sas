"use server";

import { auth } from "@/auth";
import { requirePermission } from "@/lib/require-permission";
import { createSale, openSession, closeSession, createCashTransfer, createSaleOnCredit } from "@/services/pos.service";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { z } from "zod";

const CartLineSchema = z.object({
  articleId: z.string().max(50),
  quantity:  z.coerce.number().min(0.001).max(10000),
  unitPrice: z.coerce.number().min(0).max(10_000_000),
  discount:  z.coerce.number().min(0).max(10_000_000).default(0),
});

const SaleSchema = z.object({
  sessionId:     z.string().min(1).max(50),
  customerId:    z.string().max(50).optional(),
  lines:         z.array(CartLineSchema).min(1, "Panier vide").max(100, "Maximum 100 lignes par vente"),
  paymentMethod: z.enum(["CASH", "CARD", "CHEQUE", "TRANSFER", "VOUCHER", "LOYALTY_POINTS"]),
  paymentAmount: z.coerce.number().min(0.01).max(10_000_000),
  paymentRef:    z.string().max(100).optional(),
  notes:         z.string().max(500).optional(),
});

export async function createSaleAction(raw: unknown) {
  const authSession = await auth();
  try { await requirePermission("pos:sell"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const result = SaleSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Données invalides" };
  }

  // IDOR guard — session must belong to the calling user
  const cashSession = await prisma.cashSession.findUnique({
    where:  { id: result.data.sessionId },
    select: { userId: true },
  });
  if (!cashSession || cashSession.userId !== authSession!.user!.id!) {
    return { error: "Session de caisse invalide ou accès refusé" };
  }

  try {
    const sale = await createSale(result.data, authSession!.user!.id!);
    revalidatePath("/pos");
    return { success: true, reference: sale.reference };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

const CreditSaleSchema = z.object({
  sessionId:    z.string().min(1).max(50),
  customerId:   z.string().min(1, "Un client est requis pour un crédit").max(50),
  lines:        z.array(CartLineSchema).min(1, "Panier vide").max(100, "Maximum 100 lignes par vente"),
  installments: z.coerce.number().int().min(1).max(12),
  notes:        z.string().max(500).optional(),
});

export async function createSaleCreditAction(raw: unknown) {
  const authSession = await auth();
  try { await requirePermission("pos:sell"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const result = CreditSaleSchema.safeParse(raw);
  if (!result.success) {
    return { error: result.error.issues[0]?.message ?? "Données invalides" };
  }

  // IDOR guard — session must belong to the calling user
  const cashSession = await prisma.cashSession.findUnique({
    where:  { id: result.data.sessionId },
    select: { userId: true },
  });
  if (!cashSession || cashSession.userId !== authSession!.user!.id!) {
    return { error: "Session de caisse invalide ou accès refusé" };
  }

  try {
    const { sale, creditRef } = await createSaleOnCredit(result.data, authSession!.user!.id!);
    revalidatePath("/pos");
    revalidatePath("/credits");
    return { success: true, reference: sale.reference, creditRef };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function openSessionAction(registerId: string, openingAmount: number) {
  const session = await auth();
  try { await requirePermission("caisse:open"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const amountCheck = z.number().min(0).max(1_000_000).safeParse(openingAmount);
  if (!amountCheck.success) return { error: "Montant d'ouverture invalide" };

  try {
    const s = await openSession(registerId, amountCheck.data, session!.user!.id!);
    revalidatePath("/pos");
    revalidatePath("/caisse");
    return { success: true, id: s.id };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function closeSessionAction(sessionId: string, closingAmount: number) {
  const authSession = await auth();
  try { await requirePermission("caisse:close"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const amountCheck = z.number().min(0).max(1_000_000).safeParse(closingAmount);
  if (!amountCheck.success) return { error: "Montant de clôture invalide" };

  // IDOR guard — session must belong to the calling user
  const cashSession = await prisma.cashSession.findUnique({
    where:  { id: sessionId },
    select: { userId: true },
  });
  if (!cashSession || cashSession.userId !== authSession!.user!.id!) {
    return { error: "Session invalide ou accès refusé" };
  }

  try {
    await closeSession(sessionId, amountCheck.data);
    revalidatePath("/pos");
    revalidatePath("/caisse");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}

export async function createTransferAction(sessionId: string, amount: number, notes?: string) {
  const authSession = await auth();
  try { await requirePermission("caisse:close"); } catch (err) {
    return { error: err instanceof Error ? err.message : "Accès refusé" };
  }

  const amountCheck = z.number().positive().max(1_000_000).safeParse(amount);
  if (!amountCheck.success) return { error: "Montant invalide" };

  const notesCheck = z.string().max(500).optional().safeParse(notes);
  if (!notesCheck.success) return { error: "Notes invalides (500 caractères maximum)" };

  // IDOR guard — session must belong to the calling user
  const cashSession = await prisma.cashSession.findUnique({
    where:  { id: sessionId },
    select: { userId: true },
  });
  if (!cashSession || cashSession.userId !== authSession!.user!.id!) {
    return { error: "Session invalide ou accès refusé" };
  }

  try {
    await createCashTransfer(sessionId, amountCheck.data, notesCheck.data);
    revalidatePath("/caisse");
    return { success: true };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Erreur inconnue" };
  }
}
