"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { toggleUserAction, resetPasswordAction } from "./actions";
import { Copy, CheckCheck, KeyRound, X } from "lucide-react";

export function UsersTableActions({
  userId,
  isActive,
  name,
}: {
  userId:   string;
  isActive: boolean;
  name:     string;
}) {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const [copied, setCopied]           = useState(false);

  const handleToggle = async () => {
    const label = isActive ? "Désactiver" : "Réactiver";
    if (!confirm(`${label} l'utilisateur "${name}" ?`)) return;
    const result = await toggleUserAction(userId);
    if ("error" in result) {
      alert(result.error);
      return;
    }
    router.refresh();
  };

  const handleReset = async () => {
    if (!confirm(`Réinitialiser le mot de passe de "${name}" ? L'utilisateur devra le changer à sa prochaine connexion.`)) return;
    const result = await resetPasswordAction(userId);
    if ("error" in result) {
      alert(result.error);
    } else {
      setNewPassword(result.plainPassword);
      router.refresh();
    }
  };

  const handleCopy = () => {
    if (!newPassword) return;
    navigator.clipboard.writeText(newPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Affichage du nouveau mot de passe temporaire
  if (newPassword) {
    return (
      <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-lg px-3 py-2">
        <span className="font-mono text-sm font-bold text-orange-800 tracking-widest">{newPassword}</span>
        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" onClick={handleCopy}>
          {copied ? <CheckCheck size={14} className="text-green-600" /> : <Copy size={14} />}
        </Button>
        <Button
          type="button" variant="ghost" size="icon"
          className="h-6 w-6 text-gray-400"
          onClick={() => setNewPassword(null)}
        >
          <X size={14} />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        variant="ghost" size="sm"
        onClick={handleReset}
        className="text-blue-600 hover:text-blue-700 gap-1 text-xs"
        title="Réinitialiser le mot de passe"
      >
        <KeyRound size={14} />
        MDP
      </Button>
      <Button
        variant="ghost" size="sm"
        onClick={handleToggle}
        className={isActive ? "text-red-600 hover:text-red-700 text-xs" : "text-green-600 hover:text-green-700 text-xs"}
      >
        {isActive ? "Désactiver" : "Réactiver"}
      </Button>
    </div>
  );
}
