"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { closeSessionAction, createTransferAction } from "../pos/actions";
import { DollarSign, Lock, Send } from "lucide-react";

interface Session {
  id:            string;
  openingAmount: unknown;
  openedAt:      Date;
  register:      { name: string };
  sales?:        { total: unknown }[];
}

interface Props {
  session: Session;
}

export function CashSessionCard({ session }: Props) {
  const router = useRouter();
  const [showClose,    setShowClose]    = useState(false);
  const [showTransfer, setShowTransfer] = useState(false);
  const [closingAmount, setClosing]     = useState("");
  const [transferAmount, setTransfer]   = useState("");
  const [transferNote,  setNote]        = useState("");
  const [error, setError]               = useState<string | null>(null);
  const [isPending, start]              = useTransition();

  const opening = Number(session.openingAmount);

  function handleClose() {
    start(async () => {
      const res = await closeSessionAction(session.id, parseFloat(closingAmount) || 0);
      if (res.error) setError(res.error);
      else { setShowClose(false); router.refresh(); }
    });
  }

  function handleTransfer() {
    start(async () => {
      const res = await createTransferAction(session.id, parseFloat(transferAmount) || 0, transferNote);
      if (res.error) setError(res.error);
      else { setShowTransfer(false); router.refresh(); }
    });
  }

  return (
    <div className="bg-green-50 border border-green-200 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          <h2 className="font-semibold text-green-900">Session active — {session.register.name}</h2>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => { setShowTransfer(!showTransfer); setShowClose(false); }}>
            <Send size={14} className="mr-1" />
            Transfert caisse
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setShowClose(!showClose); setShowTransfer(false); }}>
            <Lock size={14} className="mr-1" />
            Fermer session
          </Button>
        </div>
      </div>

      <div className="flex gap-6 text-sm">
        <div>
          <p className="text-green-600 text-xs">Ouverte le</p>
          <p className="font-medium text-green-900">
            {new Date(session.openedAt).toLocaleDateString("fr-FR", {
              day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
            })}
          </p>
        </div>
        <div>
          <p className="text-green-600 text-xs">Fond initial</p>
          <p className="font-medium text-green-900">{opening.toFixed(2)} €</p>
        </div>
      </div>

      {error && (
        <div className="mt-3 bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded-lg text-sm">{error}</div>
      )}

      {showClose && (
        <div className="mt-4 border-t border-green-200 pt-4 flex items-end gap-3">
          <div className="flex-1">
            <p className="text-sm font-medium text-green-900 mb-1">Montant en caisse (€)</p>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={closingAmount}
              onChange={(e) => setClosing(e.target.value)}
              placeholder="0.00"
            />
          </div>
          <Button onClick={handleClose} disabled={isPending}>
            {isPending ? "..." : "Confirmer fermeture"}
          </Button>
          <Button variant="outline" onClick={() => setShowClose(false)}>Annuler</Button>
        </div>
      )}

      {showTransfer && (
        <div className="mt-4 border-t border-green-200 pt-4 space-y-3">
          <p className="text-sm font-medium text-green-900">Transfert à la direction</p>
          <div className="flex gap-3">
            <Input
              type="number"
              step="0.01"
              min="0"
              value={transferAmount}
              onChange={(e) => setTransfer(e.target.value)}
              placeholder="Montant (€)"
              className="flex-1"
            />
            <Input
              value={transferNote}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (optionnel)"
              className="flex-1"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={handleTransfer} disabled={isPending || !transferAmount}>
              {isPending ? "..." : "Envoyer le transfert"}
            </Button>
            <Button variant="outline" onClick={() => setShowTransfer(false)}>Annuler</Button>
          </div>
        </div>
      )}
    </div>
  );
}
