"use client";

import { useForm, useFieldArray, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { TransferCreateSchema } from "@/schemas/transfer.schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle, Loader2, Plus, Save, Trash2, X } from "lucide-react";
import type { ActionResult } from "@/app/(erp)/transferts/actions";

type FormValues = z.infer<typeof TransferCreateSchema>;
type Location   = { id: string; name: string; code: string };
type Article    = { id: string; code: string; designation: string };
type StockInfo  = { articleId: string; locationId: string; available: number };

interface TransferFormProps {
  locations: Location[];
  articles:  Article[];
  stocks:    StockInfo[];
  onSubmit:  (data: FormValues) => Promise<ActionResult>;
}

export function TransferForm({ locations, articles, stocks, onSubmit }: TransferFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [fromLocationId, setFromLocationId] = useState<string>("");
  const [toLocationId, setToLocationId]     = useState<string>("");

  const { register, handleSubmit, setValue, watch, control, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(TransferCreateSchema) as unknown as Resolver<FormValues>,
    defaultValues: { lines: [{ articleId: "", quantity: 1 }] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const selectedLines = watch("lines");

  // Articles disponibles dans le dépôt source
  const availableAtSource = stocks
    .filter((s) => s.locationId === fromLocationId && s.available > 0)
    .map((s) => s.articleId);

  const sourceArticles = fromLocationId
    ? articles.filter((a) => availableAtSource.includes(a.id))
    : articles;

  const getAvailable = (articleId: string) => {
    const s = stocks.find((s) => s.articleId === articleId && s.locationId === fromLocationId);
    return s?.available ?? 0;
  };

  const hasOverStock = fields.some((_, index) => {
    const selectedArticleId = selectedLines?.[index]?.articleId;
    const qty = selectedLines?.[index]?.quantity ?? 0;
    const available = selectedArticleId ? getAvailable(selectedArticleId) : 0;
    return Boolean(selectedArticleId) && Number(qty) > available;
  });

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
        <h3 className="font-semibold text-gray-800">Dépôts</h3>
        <Separator />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Dépôt source (départ) <span className="text-red-500">*</span></Label>
            <Select onValueChange={(v) => { const val = (v as string | null) ?? ""; setValue("fromLocationId", val); setFromLocationId(val); }}>
              <SelectTrigger className={errors.fromLocationId ? "border-red-400" : ""}>
                <SelectValue placeholder="D'où part le stock ?">
                  {fromLocationId
                    ? (() => { const l = locations.find((x) => x.id === fromLocationId); return l ? `${l.name} (${l.code})` : undefined; })()
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {locations.map((l) => (
                  <SelectItem key={l.id} value={l.id}>{l.name} ({l.code})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.fromLocationId && <p className="text-xs text-red-600">{errors.fromLocationId.message}</p>}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label>Dépôt destination (arrivée) <span className="text-red-500">*</span></Label>
            <Select onValueChange={(v) => { const val = (v as string | null) ?? ""; setValue("toLocationId", val); setToLocationId(val); }}>
              <SelectTrigger className={errors.toLocationId ? "border-red-400" : ""}>
                <SelectValue placeholder="Où va le stock ?">
                  {toLocationId
                    ? (() => { const l = locations.find((x) => x.id === toLocationId); return l ? `${l.name} (${l.code})` : undefined; })()
                    : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {locations.map((l) => (
                  <SelectItem key={l.id} value={l.id}>{l.name} ({l.code})</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.toLocationId && <p className="text-xs text-red-600">{errors.toLocationId.message}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label>Notes</Label>
          <Textarea {...register("notes")} placeholder="Motif du transfert..." rows={2} />
        </div>
      </div>

      {/* Lignes */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-800">Articles à transférer</h3>
          <Button
            type="button" variant="outline" size="sm"
            onClick={() => append({ articleId: "", quantity: 1 })}
            className="gap-2"
          >
            <Plus size={14} /> Ajouter une ligne
          </Button>
        </div>
        <Separator />

        {!fromLocationId && (
          <p className="text-sm text-gray-400 text-center py-4">
            Sélectionnez d&apos;abord un dépôt source pour voir les articles disponibles.
          </p>
        )}

        {fromLocationId && sourceArticles.length === 0 && (
          <p className="text-sm text-orange-600 text-center py-4">
            Aucun stock disponible dans ce dépôt.
          </p>
        )}

        {fromLocationId && sourceArticles.length > 0 && (
          <div className="space-y-3">
            <div className="grid grid-cols-12 gap-3 px-2 text-xs font-semibold text-gray-500 uppercase tracking-wide">
              <div className="col-span-6">Article</div>
              <div className="col-span-2 text-center">Disponible</div>
              <div className="col-span-3">Quantité</div>
              <div className="col-span-1" />
            </div>

            {fields.map((field, index) => {
              const selectedArticleId = selectedLines?.[index]?.articleId;
              const available = selectedArticleId ? getAvailable(selectedArticleId) : 0;
              const qty = selectedLines?.[index]?.quantity ?? 0;
              const overStock = selectedArticleId && qty > available;

              return (
                <div key={field.id} className="grid grid-cols-12 gap-3 items-start bg-gray-50 p-3 rounded-lg">
                  <div className="col-span-6">
                    <Select onValueChange={(v) => setValue(`lines.${index}.articleId`, (v as string | null) ?? "")}>
                      <SelectTrigger className={errors.lines?.[index]?.articleId ? "border-red-400" : ""}>
                        <SelectValue placeholder="Sélectionner...">
                          {selectedArticleId
                            ? (() => { const a = sourceArticles.find((x) => x.id === selectedArticleId); return a ? `${a.code} — ${a.designation}` : undefined; })()
                            : undefined}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {sourceArticles.map((a) => (
                          <SelectItem key={a.id} value={a.id}>{a.code} — {a.designation}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="col-span-2 text-center pt-2">
                    {selectedArticleId ? (
                      <span className={`text-sm font-semibold ${available === 0 ? "text-red-600" : "text-green-600"}`}>
                        {available}
                      </span>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </div>

                  <div className="col-span-3">
                    <Input
                      type="number" min="0.001" step="0.001"
                      {...register(`lines.${index}.quantity`, { valueAsNumber: true })}
                      className={overStock ? "border-red-400" : ""}
                    />
                    {overStock && (
                      <p className="text-xs text-red-600 mt-1">Dépasse le stock disponible ({available})</p>
                    )}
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
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-3 pb-6">
        {hasOverStock && (
          <p className="text-red-600 text-sm text-right">
            Quantité demandée supérieure au stock disponible
          </p>
        )}
        <div className="flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => router.push("/transferts")} disabled={isPending} className="gap-2">
            <X size={16} /> Annuler
          </Button>
          <Button type="submit" disabled={isPending || hasOverStock} className="gap-2">
            {isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Valider le transfert
          </Button>
        </div>
      </div>
    </form>
  );
}
