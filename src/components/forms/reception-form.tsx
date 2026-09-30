"use client";

import { useForm, useFieldArray, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { ReceptionCreateSchema } from "@/schemas/reception.schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import type { ActionResult } from "@/app/(erp)/achats/reception/actions";

type FormValues = z.infer<typeof ReceptionCreateSchema>;
type Supplier   = { id: string; name: string; code: string };
type Location   = { id: string; name: string };
type Article    = { id: string; code: string; designation: string };

interface ReceptionFormProps {
  suppliers: Supplier[];
  locations: Location[];
  articles:  Article[];
  onSubmit:  (data: FormValues) => Promise<ActionResult>;
}

export function ReceptionForm({ suppliers, locations, articles, onSubmit }: ReceptionFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [supplierId, setSupplierId]   = useState<string>("");
  const [locationId, setLocationId]   = useState<string>("");

  const { register, handleSubmit, setValue, watch, control, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(ReceptionCreateSchema) as unknown as Resolver<FormValues>,
    defaultValues: { lines: [{ articleId: "", quantity: 1, unitPrice: 0 }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const selectedLines = watch("lines");

  const handleFormSubmit = (data: FormValues) => {
    setServerError(null);
    startTransition(async () => {
      const result = await onSubmit(data);
      if ("error" in result) setServerError(result.error);
    });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {serverError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm">
          <AlertCircle size={16} /> {serverError}
        </div>
      )}

      {/* En-tête */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-gray-800">Informations générales</h3>
        <Separator />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Fournisseur <span className="text-red-500">*</span></Label>
            <Select onValueChange={(v) => { const val = (v as string | null) ?? ""; setValue("supplierId", val); setSupplierId(val); }}>
              <SelectTrigger className={errors.supplierId ? "border-red-400" : ""}>
                <SelectValue placeholder="Sélectionner un fournisseur...">
                  {supplierId
                    ? (() => { const s = suppliers.find((x) => x.id === supplierId); return s ? `${s.name} (${s.code})` : undefined; })()
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.supplierId && <p className="text-xs text-red-600">{errors.supplierId.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Dépôt de réception <span className="text-red-500">*</span></Label>
            <Select onValueChange={(v) => { const val = (v as string | null) ?? ""; setValue("locationId", val); setLocationId(val); }}>
              <SelectTrigger className={errors.locationId ? "border-red-400" : ""}>
                <SelectValue placeholder="Sélectionner un dépôt...">
                  {locationId
                    ? (() => { const l = locations.find((x) => x.id === locationId); return l ? l.name : undefined; })()
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {locations.map((l) => (
                  <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.locationId && <p className="text-xs text-red-600">{errors.locationId.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Référence (optionnel)</Label>
            <Input {...register("reference")} placeholder="Ex: BL-2024-001" />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Notes</Label>
          <Textarea {...register("notes")} placeholder="Observations sur la réception..." rows={2} />
        </div>
      </div>

      {/* Lignes */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">Articles reçus</h3>
          <Button
            type="button" variant="outline" size="sm"
            onClick={() => append({ articleId: "", quantity: 1, unitPrice: 0 })}
            className="gap-2"
          >
            <Plus size={14} /> Ajouter une ligne
          </Button>
        </div>
        <Separator />

        {errors.lines?.root && (
          <p className="text-sm text-red-600">{errors.lines.root.message}</p>
        )}

        <div className="space-y-3">
          {/* En-tête tableau */}
          <div className="grid grid-cols-12 gap-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            <div className="col-span-5">Article</div>
            <div className="col-span-3">Quantité reçue</div>
            <div className="col-span-3">Prix unitaire (€)</div>
            <div className="col-span-1" />
          </div>

          {fields.map((field, index) => {
            const selectedArticleId = selectedLines?.[index]?.articleId;
            return (
            <div key={field.id} className="grid grid-cols-12 gap-3 items-start bg-gray-50 p-3 rounded-lg">
              <div className="col-span-5">
                <Select onValueChange={(v) => setValue(`lines.${index}.articleId`, (v as string | null) ?? "")}>
                  <SelectTrigger className={errors.lines?.[index]?.articleId ? "border-red-400" : ""}>
                    <SelectValue placeholder="Sélectionner...">
                      {selectedArticleId
                        ? (() => { const a = articles.find((x) => x.id === selectedArticleId); return a ? `${a.code} — ${a.designation}` : undefined; })()
                        : undefined}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {articles.map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.code} — {a.designation}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.lines?.[index]?.articleId && (
                  <p className="text-xs text-red-600 mt-1">{errors.lines[index].articleId?.message}</p>
                )}
              </div>

              <div className="col-span-3">
                <Input
                  type="number" min="0.001" step="0.001"
                  {...register(`lines.${index}.quantity`, { valueAsNumber: true })}
                  className={errors.lines?.[index]?.quantity ? "border-red-400" : ""}
                />
                {errors.lines?.[index]?.quantity && (
                  <p className="text-xs text-red-600 mt-1">{errors.lines[index].quantity?.message}</p>
                )}
              </div>

              <div className="col-span-3">
                <Input
                  type="number" min="0" step="0.01"
                  {...register(`lines.${index}.unitPrice`, { valueAsNumber: true })}
                />
              </div>

              <div className="col-span-1 flex justify-center pt-2">
                {fields.length > 1 && (
                  <button type="button" onClick={() => remove(index)} className="text-red-400 hover:text-red-600">
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 pb-6">
        <Button type="button" variant="outline" onClick={() => router.push("/achats/reception")} disabled={isPending} className="gap-2">
          <X size={16} /> Annuler
        </Button>
        <Button type="submit" disabled={isPending} className="gap-2">
          {isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Valider la réception
        </Button>
      </div>
    </form>
  );
}
