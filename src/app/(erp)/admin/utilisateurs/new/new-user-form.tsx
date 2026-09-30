"use client";

import { useState } from "react";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { UserCreateSchema, ROLE_LABELS } from "@/schemas/user.schema";
import { createUserAction } from "../actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Copy, CheckCheck } from "lucide-react";
import Link from "next/link";

type FormValues = z.infer<typeof UserCreateSchema>;

export function NewUserForm() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [createdPassword, setCreatedPassword] = useState<string | null>(null);
  const [createdName, setCreatedName]         = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(UserCreateSchema) as unknown as Resolver<FormValues>,
    defaultValues: { systemRole: "VIEWER" },
  });

  const onSubmit = handleSubmit(async (data) => {
    setServerError(null);
    const result = await createUserAction(data);
    if ("error" in result) {
      setServerError(result.error);
    } else {
      setCreatedPassword(result.plainPassword);
      setCreatedName(result.userName);
    }
  });

  const handleCopy = () => {
    if (!createdPassword) return;
    navigator.clipboard.writeText(createdPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Après la création : afficher le mot de passe généré
  if (createdPassword) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
        <div className="text-center space-y-2">
          <div className="text-4xl">✅</div>
          <h2 className="text-lg font-semibold text-gray-900">
            Utilisateur créé — {createdName}
          </h2>
          <p className="text-sm text-gray-500">
            Communique ce mot de passe temporaire à l&apos;utilisateur. Il devra le changer à sa première connexion.
          </p>
        </div>

        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-xs text-gray-400 mb-2">Mot de passe temporaire</p>
          <div className="flex items-center gap-3">
            <p className="font-mono text-2xl font-bold tracking-widest text-gray-900 flex-1">
              {createdPassword}
            </p>
            <Button type="button" variant="outline" size="sm" onClick={handleCopy}>
              {copied ? <CheckCheck size={16} className="text-green-600" /> : <Copy size={16} />}
            </Button>
          </div>
        </div>

        <p className="text-xs text-center text-red-500">
          ⚠️ Ce mot de passe temporaire ne sera plus affiché après avoir quitté cette page.
        </p>

        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={() => { setCreatedPassword(null); setCreatedName(null); }}>
            Créer un autre utilisateur
          </Button>
          <Link href="/admin/utilisateurs" className={buttonVariants()}>
            Retour à la liste
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      <h2 className="text-lg font-semibold text-gray-900">Informations</h2>

      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="firstName">Prénom *</Label>
          <Input id="firstName" {...register("firstName")} placeholder="Jean" />
          {errors.firstName && <p className="text-red-600 text-xs">{errors.firstName.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="lastName">Nom *</Label>
          <Input id="lastName" {...register("lastName")} placeholder="Dupont" />
          {errors.lastName && <p className="text-red-600 text-xs">{errors.lastName.message}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email *</Label>
        <Input id="email" type="email" {...register("email")} placeholder="jean.dupont@entreprise.fr" />
        {errors.email && <p className="text-red-600 text-xs">{errors.email.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="username">Pseudo (optionnel)</Label>
        <Input id="username" {...register("username")} placeholder="jdupont" />
        <p className="text-xs text-gray-400">Identifiant court pour la connexion</p>
        {errors.username && <p className="text-red-600 text-xs">{errors.username.message}</p>}
      </div>

      <div className="space-y-1.5">
        <Label>Rôle *</Label>
        <Select
          defaultValue="VIEWER"
          onValueChange={(v) => setValue("systemRole", (v as FormValues["systemRole"]) ?? "VIEWER")}
        >
          <SelectTrigger>
            <SelectValue placeholder="Choisir un rôle" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ROLE_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg px-4 py-3 text-sm text-blue-700">
        Un mot de passe temporaire sera généré automatiquement et affiché une seule fois.
      </div>

      <div className="flex gap-3 pt-2">
        <Link href="/admin/utilisateurs" className={cn(buttonVariants({ variant: "outline" }))}>
          Annuler
        </Link>
        <Button type="submit" disabled={isSubmitting} className="flex-1">
          {isSubmitting ? "Création en cours..." : "Créer l'utilisateur"}
        </Button>
      </div>
    </form>
  );
}
