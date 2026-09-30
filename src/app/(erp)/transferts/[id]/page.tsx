import { notFound } from "next/navigation";
import { requirePermission } from "@/lib/require-permission";
import Link from "next/link";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Header } from "@/components/layout/header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ArrowLeft, ArrowRight, FileText } from "lucide-react";
import { getTransferById } from "@/services/transfer.service";
import { STATUS_META } from "@/lib/transfer-meta";
import { TransferActionsBar } from "./transfer-actions-bar";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function TransferDetailPage({ params }: PageProps) {
  const { id } = await params;
  await requirePermission("transfers:view");
  const [transfer, session] = await Promise.all([getTransferById(id), auth()]);
  if (!transfer) notFound();

  const role = session?.user?.systemRole ?? "VIEWER";
  const meta = STATUS_META[transfer.status] ?? STATUS_META.DRAFT;

  const canAct =
    (transfer.status === "DRAFT" && hasPermission(role, "transfers:validate")) ||
    (transfer.status === "VALIDATED" && (hasPermission(role, "transfers:ship") || hasPermission(role, "transfers:validate"))) ||
    (transfer.status === "SHIPPED" && hasPermission(role, "transfers:receive"));

  const steps = [
    { key: "DRAFT",     label: "Demande",    done: true,                         date: transfer.requestedAt },
    { key: "VALIDATED", label: "Validation", done: transfer.validatedAt != null, date: transfer.validatedAt },
    { key: "SHIPPED",   label: "Expédition", done: transfer.shippedAt != null,   date: transfer.shippedAt   },
    { key: "RECEIVED",  label: "Réception",  done: transfer.receivedAt != null,  date: transfer.receivedAt  },
  ];

  return (
    <>
      <Header title={`Transfert : ${transfer.fromLocation.name} → ${transfer.toLocation.name}`} />
      <div className="p-6 max-w-4xl space-y-6">

        <div className="flex items-center gap-3">
          <Link href="/transferts" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}>
            <ArrowLeft size={16} /> Retour aux transferts
          </Link>
          <Link href={`/transferts/${transfer.id}/bon-preparation`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2 text-blue-600 border-blue-300 hover:bg-blue-50")}>
            <FileText size={16} /> Bon de préparation
          </Link>
        </div>

        {/* En-tête */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 text-lg font-semibold text-gray-900">
                <span>{transfer.fromLocation.name}</span>
                <ArrowRight size={18} className="text-gray-400" />
                <span>{transfer.toLocation.name}</span>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-1">{transfer.id}</p>
            </div>
            <Badge className={meta.badge}>{meta.label}</Badge>
          </div>

          {transfer.notes && (
            <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{transfer.notes}</p>
          )}

          {/* Timeline des étapes */}
          <div className="flex items-center gap-0 pt-2">
            {steps.map((step, i) => (
              <div key={step.key} className="flex items-center flex-1 last:flex-none">
                <div className="flex flex-col items-center gap-1 min-w-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 ${
                    step.done
                      ? "bg-green-500 border-green-500 text-white"
                      : "bg-white border-gray-300 text-gray-400"
                  }`}>
                    {step.done ? "✓" : i + 1}
                  </div>
                  <p className={`text-xs font-medium ${step.done ? "text-green-700" : "text-gray-400"}`}>
                    {step.label}
                  </p>
                  {step.date && (
                    <p className="text-xs text-gray-400">
                      {format(new Date(step.date), "dd/MM HH:mm")}
                    </p>
                  )}
                </div>
                {i < steps.length - 1 && (
                  <div className={`flex-1 h-0.5 mx-2 mb-5 ${step.done ? "bg-green-400" : "bg-gray-200"}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Lignes */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <h3 className="font-semibold text-gray-800">Articles ({transfer.lines.length})</h3>
          </div>
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Article</TableHead>
                <TableHead className="font-semibold text-right">Demandé</TableHead>
                <TableHead className="font-semibold text-right">Expédié</TableHead>
                <TableHead className="font-semibold text-right">Reçu</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transfer.lines.map((line) => (
                <TableRow key={line.id}>
                  <TableCell>
                    <p className="font-medium text-gray-900">{line.article.designation}</p>
                    <p className="text-xs text-gray-400 font-mono">{line.article.code}</p>
                  </TableCell>
                  <TableCell className="text-right font-mono">{Number(line.requested).toFixed(2)}</TableCell>
                  <TableCell className="text-right font-mono text-gray-500">
                    {line.shipped != null ? Number(line.shipped).toFixed(2) : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-gray-500">
                    {line.received != null ? Number(line.received).toFixed(2) : "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Boutons d'action selon le statut */}
        {canAct && (
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <h3 className="font-semibold text-gray-800 mb-4">Actions</h3>
            <TransferActionsBar id={transfer.id} status={transfer.status} />
          </div>
        )}
        {transfer.status === "RECEIVED" && (
          <div className="bg-green-50 border border-green-200 rounded-xl p-5">
            <p className="text-sm text-green-700 font-medium">✓ Transfert terminé — les stocks ont été mis à jour.</p>
          </div>
        )}
        {transfer.status === "CANCELLED" && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-5">
            <p className="text-sm text-red-600">✗ Transfert annulé.</p>
          </div>
        )}

      </div>
    </>
  );
}
