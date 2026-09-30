import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { getCustomerById } from "@/services/customer.service";
import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { Star, ShoppingBag, User, Phone, Mail, MapPin, Calendar, CreditCard, ShieldCheck } from "lucide-react";

const SEGMENT_LABELS: Record<string, string> = {
  INDIVIDUAL:   "Particulier",
  PROFESSIONAL: "Professionnel",
  RESELLER:     "Revendeur",
  VIP:          "VIP",
};

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function CustomerDetailPage({ params }: PageProps) {
  const { id } = await params;
  const session = await auth();
  await requirePermission("clients:view");

  const customer = await getCustomerById(id);
  if (!customer) notFound();

  const canEdit = hasPermission(session?.user?.systemRole, "clients:edit");

  const totalSpent = customer.sales.reduce(
    (sum, sale) => sum + Number(sale.total),
    0
  );

  const totalCreditBalance = customer.credits
    .filter((c) => c.status === "ACTIVE")
    .reduce((sum, c) => sum + Number(c.totalAmount) - Number(c.paidAmount), 0);

  return (
    <>
      <Header title={`${customer.firstName} ${customer.lastName}`} />
      <div className="p-6 max-w-5xl space-y-6">
        {/* Info card */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center">
                <User size={24} className="text-blue-600" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  {customer.firstName} {customer.lastName}
                </h2>
                <p className="text-sm text-gray-400 font-mono">{customer.code}</p>
                <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-xs font-medium ${
                  customer.segment === "VIP" ? "bg-amber-100 text-amber-700" :
                  customer.segment === "PROFESSIONAL" ? "bg-blue-100 text-blue-700" :
                  customer.segment === "RESELLER" ? "bg-purple-100 text-purple-700" :
                  "bg-gray-100 text-gray-600"
                }`}>
                  {SEGMENT_LABELS[customer.segment]}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              {canEdit && (
                <Link href={`/clients/${id}/edit`} className={buttonVariants({ variant: "outline", size: "sm" })}>
                  Modifier
                </Link>
              )}
              <Badge variant={customer.isActive ? "default" : "secondary"}>
                {customer.isActive ? "Actif" : "Inactif"}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            {customer.phone && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Phone size={14} className="text-gray-400" />
                {customer.phone}
              </div>
            )}
            {customer.email && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Mail size={14} className="text-gray-400" />
                {customer.email}
              </div>
            )}
            {customer.address && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <MapPin size={14} className="text-gray-400" />
                {customer.address}
              </div>
            )}
            {customer.birthDate && (
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar size={14} className="text-gray-400" />
                {new Date(customer.birthDate).toLocaleDateString("fr-FR")}
              </div>
            )}
          </div>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Achats</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{customer.sales.length}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Total dépensé</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{totalSpent.toFixed(2)} €</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Points fidélité</p>
            <p className="text-2xl font-bold text-amber-600 mt-1 flex items-center gap-2">
              <Star size={20} />
              {customer.loyaltyCard?.points ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide">Solde crédit dû</p>
            <p className={`text-2xl font-bold mt-1 ${totalCreditBalance > 0 ? "text-red-600" : "text-gray-400"}`}>
              {totalCreditBalance.toFixed(2)} €
            </p>
          </div>
        </div>

        {/* Loyalty card */}
        {customer.loyaltyCard && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Star size={16} className="text-amber-500" />
              Carte fidélité — {customer.loyaltyCard.cardNumber}
            </h3>
            {customer.loyaltyCard.transactions.length === 0 ? (
              <p className="text-sm text-gray-400">Aucune transaction</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Date</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Type</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Points</th>
                    <th className="px-3 py-2 text-left font-medium text-gray-600">Référence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {customer.loyaltyCard.transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="px-3 py-2 text-gray-500">
                        {new Date(tx.createdAt).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          tx.type === "EARN" ? "bg-green-100 text-green-700" :
                          tx.type === "REDEEM" ? "bg-blue-100 text-blue-700" :
                          "bg-gray-100 text-gray-600"
                        }`}>
                          {tx.type === "EARN" ? "Gain" : tx.type === "REDEEM" ? "Utilisation" : tx.type}
                        </span>
                      </td>
                      <td className={`px-3 py-2 font-medium ${tx.type === "EARN" ? "text-green-600" : "text-red-600"}`}>
                        {tx.type === "EARN" ? "+" : "-"}{tx.points}
                      </td>
                      <td className="px-3 py-2 text-gray-400 text-xs">{tx.reference ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Purchase history */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <ShoppingBag size={16} />
            Historique des achats
          </h3>
          {customer.sales.length === 0 ? (
            <p className="text-sm text-gray-400">Aucun achat enregistré</p>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Référence</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Date</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Articles</th>
                  <th className="px-3 py-2 text-right font-medium text-gray-600">Total</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customer.sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 font-mono text-xs">{sale.reference}</td>
                    <td className="px-3 py-2 text-gray-500">
                      {new Date(sale.createdAt).toLocaleDateString("fr-FR")}
                    </td>
                    <td className="px-3 py-2 text-gray-600">
                      {sale.lines.map((l) => l.article?.designation ?? "—").join(", ")}
                    </td>
                    <td className="px-3 py-2 text-right font-semibold">
                      {Number(sale.total).toFixed(2)} €
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={sale.status === "COMPLETED" ? "default" : "secondary"}>
                        {sale.status === "COMPLETED" ? "Complété" :
                         sale.status === "CANCELLED" ? "Annulé" : sale.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Credits */}
        {customer.credits.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <CreditCard size={16} />
              Crédits
            </h3>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Référence</th>
                  <th className="px-3 py-2 text-right font-medium text-gray-600">Montant total</th>
                  <th className="px-3 py-2 text-right font-medium text-gray-600">Payé</th>
                  <th className="px-3 py-2 text-right font-medium text-gray-600">Restant dû</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Statut</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customer.credits.map((credit) => {
                  const total = Number(credit.totalAmount);
                  const paid  = Number(credit.paidAmount);
                  return (
                    <tr key={credit.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-mono text-xs">
                        <Link href={`/credits/${credit.id}`} className="text-blue-600 hover:underline">
                          {credit.reference}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-right">{total.toFixed(2)} €</td>
                      <td className="px-3 py-2 text-right text-green-600">{paid.toFixed(2)} €</td>
                      <td className="px-3 py-2 text-right text-red-600">{(total - paid).toFixed(2)} €</td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          credit.status === "ACTIVE"    ? "bg-orange-100 text-orange-700" :
                          credit.status === "PAID"      ? "bg-green-100 text-green-700"  :
                          credit.status === "DEFAULTED" ? "bg-red-100 text-red-700"      :
                          "bg-gray-100 text-gray-600"
                        }`}>
                          {credit.status === "ACTIVE"    ? "Actif"    :
                           credit.status === "PAID"      ? "Soldé"    :
                           credit.status === "DEFAULTED" ? "Défaut"   :
                           "Annulé"}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-gray-500">
                        {new Date(credit.createdAt).toLocaleDateString("fr-FR")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Guarantees */}
        {customer.guarantees.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <ShieldCheck size={16} />
              Garanties
            </h3>
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">N° Série</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Marque</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Article</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Date achat</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Durée</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Expire le</th>
                  <th className="px-3 py-2 text-left font-medium text-gray-600">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customer.guarantees.map((cert) => {
                  const isValid = cert.expiresAt > new Date();
                  return (
                    <tr key={cert.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-mono text-xs">
                        <Link href={`/garanties/${cert.id}`} className="text-blue-600 hover:underline">
                          {cert.serialNumber}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-gray-700">{cert.brand}</td>
                      <td className="px-3 py-2 text-gray-600">
                        {cert.article?.designation ?? "—"}
                        {cert.article?.code && (
                          <span className="ml-1 text-xs text-gray-400 font-mono">({cert.article.code})</span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-gray-500">
                        {new Date(cert.purchaseDate).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-3 py-2 text-gray-500">{cert.durationMonths} mois</td>
                      <td className="px-3 py-2 text-gray-500">
                        {new Date(cert.expiresAt).toLocaleDateString("fr-FR")}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                          isValid ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                        }`}>
                          {isValid ? "Valide" : "Expiré"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
