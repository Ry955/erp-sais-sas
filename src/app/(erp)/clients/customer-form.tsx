"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SEGMENTS = [
  { value: "INDIVIDUAL",   label: "Particulier" },
  { value: "PROFESSIONAL", label: "Professionnel" },
  { value: "RESELLER",     label: "Revendeur" },
  { value: "VIP",          label: "VIP" },
];

interface CustomerFormProps {
  action: (prev: unknown, formData: FormData) => Promise<{ error?: string; success?: boolean; id?: string }>;
  defaultValues?: {
    firstName?: string;
    lastName?:  string;
    phone?:     string;
    email?:     string;
    address?:   string;
    birthDate?: string;
    segment?:   string;
  };
  redirectTo?: string;
}

export function CustomerForm({ action, defaultValues, redirectTo = "/clients" }: CustomerFormProps) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(action, null);

  useEffect(() => {
    if (state?.success) {
      router.push(state.id ? `/clients/${state.id}` : redirectTo);
    }
  }, [state, router, redirectTo]);

  return (
    <form action={formAction} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      {state?.error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {state.error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="firstName">Prénom *</Label>
          <Input id="firstName" name="firstName" defaultValue={defaultValues?.firstName} required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName">Nom *</Label>
          <Input id="lastName" name="lastName" defaultValue={defaultValues?.lastName} required />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="phone">Téléphone</Label>
          <Input id="phone" name="phone" type="tel" defaultValue={defaultValues?.phone} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" defaultValue={defaultValues?.email} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="address">Adresse</Label>
        <Input id="address" name="address" defaultValue={defaultValues?.address} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="birthDate">Date de naissance</Label>
          <Input id="birthDate" name="birthDate" type="date" defaultValue={defaultValues?.birthDate} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="segment">Segment</Label>
          <select
            id="segment"
            name="segment"
            defaultValue={defaultValues?.segment ?? "INDIVIDUAL"}
            className="w-full h-9 px-3 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {SEGMENTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex gap-3 pt-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Enregistrement..." : "Enregistrer"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push(redirectTo)}>
          Annuler
        </Button>
      </div>
    </form>
  );
}
