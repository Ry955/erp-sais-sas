"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CheckCircle, Package, CheckCheck } from "lucide-react";
import {
  validateTransferAction,
  shipTransferAction,
  receiveTransferAction,
  cancelTransferAction,
} from "../actions";

interface Props {
  id: string;
  status: string;
}

export function TransferActionsBar({ id, status }: Props) {
  const router  = useRouter();
  const [error, setError]     = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async (action: () => Promise<{ error: string } | { success: true }>) => {
    setError(null);
    setLoading(true);
    const result = await action();
    setLoading(false);
    if ("error" in result) {
      setError(result.error);
    } else {
      router.refresh();
    }
  };

  if (status === "RECEIVED" || status === "CANCELLED") return null;

  return (
    <div className="space-y-3">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}
      <div className="flex gap-3 flex-wrap">
        {status === "DRAFT" && (
          <>
            <Button
              disabled={loading}
              onClick={() => {
                if (!confirm("Valider ce transfert ? Les articles seront mis en transit.")) return;
                run(() => validateTransferAction(id));
              }}
              className="bg-blue-600 hover:bg-blue-700 gap-2"
            >
              <CheckCircle size={16} /> Valider le transfert
            </Button>
            <Button
              variant="outline"
              disabled={loading}
              className="text-red-600 border-red-300 hover:bg-red-50"
              onClick={() => {
                if (!confirm("Annuler ce transfert ?")) return;
                run(() => cancelTransferAction(id));
              }}
            >
              Annuler
            </Button>
          </>
        )}

        {status === "VALIDATED" && (
          <>
            <Button
              disabled={loading}
              onClick={() => {
                if (!confirm("Confirmer l'expédition ? Le stock sera marqué en transit.")) return;
                run(() => shipTransferAction(id));
              }}
              className="bg-yellow-500 hover:bg-yellow-600 text-white gap-2"
            >
              <Package size={16} /> Confirmer l&apos;expédition
            </Button>
            <Button
              variant="outline"
              disabled={loading}
              className="text-red-600 border-red-300 hover:bg-red-50"
              onClick={() => {
                if (!confirm("Annuler ce transfert ?")) return;
                run(() => cancelTransferAction(id));
              }}
            >
              Annuler
            </Button>
          </>
        )}

        {status === "SHIPPED" && (
          <Button
            disabled={loading}
            onClick={() => {
              if (!confirm("Confirmer la réception ? Le stock sera mis à jour définitivement.")) return;
              run(() => receiveTransferAction(id));
            }}
            className="bg-green-600 hover:bg-green-700 gap-2"
          >
            <CheckCheck size={16} /> Confirmer la réception
          </Button>
        )}
      </div>
      {loading && <p className="text-sm text-gray-400">Traitement en cours…</p>}
    </div>
  );
}
