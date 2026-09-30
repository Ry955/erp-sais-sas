import { requirePermission } from "@/lib/require-permission";
import { auth } from "@/auth";
import { getOpenSession } from "@/services/pos.service";
import { prisma } from "@/lib/prisma";
import { PosInterface } from "./pos-interface";
import { OpenSessionForm } from "./open-session-form";
import { Header } from "@/components/layout/header";

export default async function PosPage() {
  const session = await auth();
  await requirePermission("pos:access");

  const cashSession = await getOpenSession(session!.user!.id!);

  if (!cashSession) {
    const registers = await prisma.cashRegister.findMany({
      where:   { isActive: true },
      include: { location: { select: { name: true } } },
    });
    return (
      <>
        <Header title="Point de vente" />
        <div className="p-6 max-w-md">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <p className="text-amber-800 font-medium">Aucune session ouverte</p>
            <p className="text-amber-700 text-sm mt-1">
              Ouvrez une session de caisse pour accéder au POS.
            </p>
          </div>
          <OpenSessionForm registers={registers} />
        </div>
      </>
    );
  }

  const [articles, customers] = await Promise.all([
    prisma.article.findMany({
      where:   { isActive: true },
      select:  {
        id: true, code: true, designation: true, salePrice: true, taxRate: true, photoUrl: true,
        barcodes: { select: { code: true } },
        stocks: {
          where:  { locationId: cashSession.register.locationId },
          select: { physical: true },
        },
      },
      orderBy: { designation: "asc" },
      take:    1000,
    }),
    prisma.customer.findMany({
      where:   { isActive: true },
      select:  { id: true, firstName: true, lastName: true, code: true, loyaltyCard: { select: { points: true } } },
      orderBy: { lastName: "asc" },
      take:    2000,
    }),
  ]);

  return (
    <>
      <Header title="Point de vente" />
      <PosInterface
        sessionId={cashSession.id}
      sessionInfo={{
        registerName:  cashSession.register.name,
        locationName:  cashSession.register.location.name,
        openingAmount: Number(cashSession.openingAmount),
        openedAt:      cashSession.openedAt.toISOString(),
      }}
      articles={articles.map((a) => ({
        id:          a.id,
        code:        a.code,
        designation: a.designation,
        salePrice:   Number(a.salePrice),
        taxRate:     Number(a.taxRate),
        photoUrl:    a.photoUrl,
        barcodes:    a.barcodes.map((b) => b.code),
        stock:       Number(a.stocks[0]?.physical ?? 0),
      }))}
      customers={customers.map((c) => ({
        id:        c.id,
        firstName: c.firstName,
        lastName:  c.lastName,
        code:      c.code,
        points:    c.loyaltyCard?.points ?? 0,
      }))}
      />
    </>
  );
}
