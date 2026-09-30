"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Save } from "lucide-react";

type Result = { success: true } | { error: string } | null;

interface RefItemFormProps {
  action:       (prev: Result, data: FormData) => Promise<Result>;
  label:        string;
  placeholder?: string;
  defaultValue?: string;
  submitLabel?: string;
  compact?:     boolean;
}

const INIT: Result = null;

export function RefItemForm({
  action,
  label,
  placeholder,
  defaultValue,
  submitLabel,
  compact = false,
}: RefItemFormProps) {
  const [state, formAction, isPending] = useActionState(action, INIT);

  if (compact) {
    return (
      <form action={formAction} className="flex items-center gap-2">
        <Input
          name="name"
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="h-8 text-sm w-40"
          required
        />
        <Button type="submit" size="sm" disabled={isPending} className="gap-1 h-8">
          {isPending ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
          {submitLabel ?? "Enregistrer"}
        </Button>
        {state && "error" in state && state.error && (
          <span className="text-xs text-red-500">{state.error}</span>
        )}
        {state && "success" in state && (
          <span className="text-xs text-green-600 font-medium">✓ Enregistré</span>
        )}
      </form>
    );
  }

  return (
    <form action={formAction} className="space-y-3">
      {label && (
        <label className="text-sm font-medium text-gray-700 block">{label}</label>
      )}
      <div className="flex items-center gap-3 max-w-sm">
        <Input name="name" placeholder={placeholder} defaultValue={defaultValue} required />
        <Button type="submit" disabled={isPending} className="gap-2 whitespace-nowrap">
          {isPending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          {submitLabel ?? "Ajouter"}
        </Button>
      </div>
      {state && "error" in state && state.error && (
        <p className="text-sm text-red-500">{state.error}</p>
      )}
      {state && "success" in state && defaultValue === undefined && (
        <p className="text-sm text-green-600">Ajouté avec succès.</p>
      )}
    </form>
  );
}
