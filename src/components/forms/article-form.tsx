"use client";

import { useForm, type SubmitHandler, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { ArticleCreateSchema } from "@/schemas/article.schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AlertCircle, Loader2, Save, X } from "lucide-react";
import type { ActionResult } from "@/app/(erp)/articles/actions";

type ArticleFormValues = z.infer<typeof ArticleCreateSchema>;

type SelectOption    = { id: string; name: string };
type UnitOption      = { id: string; name: string; symbol: string };
type SubCatOption    = { id: string; name: string; categoryId: string };
type SubFamilyOption = { id: string; name: string; familyId: string };

interface ArticleFormProps {
  article?: Partial<ArticleFormValues> & { id?: string };
  categories:          SelectOption[];
  brands:              SelectOption[];
  families:            SelectOption[];
  units:               UnitOption[];
  subCategories:       SubCatOption[];
  subFamilies:         SubFamilyOption[];
  onSubmit:            (data: ArticleFormValues) => Promise<ActionResult>;
  showPurchasePrice?:  boolean;
}

function FormField({
  label,
  error,
  required,
  children,
}: {
  label: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      {children}
      {error && (
        <p className="text-xs text-red-600 flex items-center gap-1">
          <AlertCircle size={12} />
          {error}
        </p>
      )}
    </div>
  );
}

export function ArticleForm({
  article,
  categories,
  brands,
  families,
  units,
  subCategories,
  subFamilies,
  onSubmit,
  showPurchasePrice = true,
}: ArticleFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const isEditing = !!article?.id;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ArticleFormValues>({
    resolver: zodResolver(ArticleCreateSchema) as unknown as Resolver<ArticleFormValues>,
    defaultValues: {
      code:             article?.code ?? "",
      designation:      article?.designation ?? "",
      shortDesignation: article?.shortDesignation ?? "",
      description:      article?.description ?? "",
      categoryId:       article?.categoryId,
      subCategoryId:    article?.subCategoryId,
      brandId:          article?.brandId,
      familyId:         article?.familyId,
      subFamilyId:      article?.subFamilyId,
      unitId:           article?.unitId,
      taxRate:          article?.taxRate ?? 20,
      purchasePrice:    article?.purchasePrice ?? 0,
      salePrice:        article?.salePrice ?? 0,
      promoPrice:       article?.promoPrice,
      minStock:         article?.minStock ?? 0,
      maxStock:         article?.maxStock ?? 0,
      isActive:         article?.isActive ?? true,
    },
  });

  const isActive      = watch("isActive");
  const categoryId    = watch("categoryId");
  const familyId      = watch("familyId");
  const brandId       = watch("brandId");
  const unitId        = watch("unitId");
  const subCategoryId = watch("subCategoryId");
  const subFamilyId   = watch("subFamilyId");

  const filteredSubCategories = categoryId
    ? subCategories.filter((s) => s.categoryId === categoryId)
    : subCategories;
  const filteredSubFamilies = familyId
    ? subFamilies.filter((s) => s.familyId === familyId)
    : subFamilies;

  const handleFormSubmit: SubmitHandler<ArticleFormValues> = (data) => {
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
          <AlertCircle size={16} />
          {serverError}
        </div>
      )}

      {/* ── Identification ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-gray-800">Identification</h3>
        <Separator />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Code article" error={errors.code?.message} required>
            <Input
              {...register("code")}
              placeholder="Ex: ART-001"
              className={errors.code ? "border-red-400" : ""}
            />
          </FormField>

          <FormField label="Désignation" error={errors.designation?.message} required>
            <Input
              {...register("designation")}
              placeholder="Nom complet du produit"
              className={errors.designation ? "border-red-400" : ""}
            />
          </FormField>

          <FormField label="Désignation courte">
            <Input
              {...register("shortDesignation")}
              placeholder="Nom abrégé (affiché sur tickets)"
            />
          </FormField>

          <FormField label="Statut">
            <div className="flex items-center gap-3 h-10">
              <Switch
                checked={isActive ?? true}
                onCheckedChange={(val) => setValue("isActive", val)}
              />
              <span className="text-sm text-gray-600">
                {isActive ? "Article actif" : "Article inactif"}
              </span>
            </div>
          </FormField>
        </div>

        <FormField label="Description">
          <Textarea
            {...register("description")}
            placeholder="Description détaillée du produit..."
            rows={3}
          />
        </FormField>
      </div>

      {/* ── Classification ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-gray-800">Classification</h3>
        <Separator />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField label="Catégorie">
            <Select
              defaultValue={article?.categoryId ?? undefined}
              onValueChange={(v) => {
                setValue("categoryId", v ?? undefined);
                setValue("subCategoryId", undefined);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner...">
                  {categoryId ? categories.find((c) => c.id === categoryId)?.name : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Sous-catégorie">
            <Select
              key={categoryId}
              defaultValue={article?.subCategoryId ?? undefined}
              onValueChange={(v) => setValue("subCategoryId", v ?? undefined)}
              disabled={filteredSubCategories.length === 0}
            >
              <SelectTrigger>
                <SelectValue placeholder={filteredSubCategories.length === 0 ? "Aucune disponible" : "Sélectionner..."}>
                  {subCategoryId ? filteredSubCategories.find((s) => s.id === subCategoryId)?.name : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {filteredSubCategories.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Marque">
            <Select
              defaultValue={article?.brandId ?? undefined}
              onValueChange={(v) => setValue("brandId", v ?? undefined)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner...">
                  {brandId ? brands.find((b) => b.id === brandId)?.name : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {brands.map((b) => (
                  <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Famille">
            <Select
              defaultValue={article?.familyId ?? undefined}
              onValueChange={(v) => {
                setValue("familyId", v ?? undefined);
                setValue("subFamilyId", undefined);
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner...">
                  {familyId ? families.find((f) => f.id === familyId)?.name : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {families.map((f) => (
                  <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Sous-famille">
            <Select
              key={familyId}
              defaultValue={article?.subFamilyId ?? undefined}
              onValueChange={(v) => setValue("subFamilyId", v ?? undefined)}
              disabled={filteredSubFamilies.length === 0}
            >
              <SelectTrigger>
                <SelectValue placeholder={filteredSubFamilies.length === 0 ? "Aucune disponible" : "Sélectionner..."}>
                  {subFamilyId ? filteredSubFamilies.find((s) => s.id === subFamilyId)?.name : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {filteredSubFamilies.map((s) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>

          <FormField label="Unité de mesure">
            <Select
              defaultValue={article?.unitId ?? undefined}
              onValueChange={(v) => setValue("unitId", v ?? undefined)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sélectionner...">
                  {unitId ? (() => { const u = units.find((x) => x.id === unitId); return u ? `${u.name} (${u.symbol})` : undefined; })() : undefined}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {units.map((u) => (
                  <SelectItem key={u.id} value={u.id}>{u.name} ({u.symbol})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </div>

      {/* ── Prix & TVA ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-gray-800">Prix & TVA</h3>
        <Separator />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {showPurchasePrice && (
            <FormField label="Prix d'achat (€)" error={errors.purchasePrice?.message} required>
              <Input
                type="number" step="0.01" min="0"
                {...register("purchasePrice", { valueAsNumber: true })}
                className={errors.purchasePrice ? "border-red-400" : ""}
              />
            </FormField>
          )}

          <FormField label="Prix de vente (€)" error={errors.salePrice?.message} required>
            <Input
              type="number" step="0.01" min="0"
              {...register("salePrice", { valueAsNumber: true })}
              className={errors.salePrice ? "border-red-400" : ""}
            />
          </FormField>

          <FormField label="Prix promo (€)">
            <Input
              type="number" step="0.01" min="0"
              placeholder="Optionnel"
              {...register("promoPrice", {
                setValueAs: (v) => (v === "" || v === null) ? undefined : parseFloat(v),
              })}
            />
          </FormField>

          <FormField label="TVA (%)" error={errors.taxRate?.message} required>
            <Input
              type="number" step="0.1" min="0" max="100"
              {...register("taxRate", { valueAsNumber: true })}
              className={errors.taxRate ? "border-red-400" : ""}
            />
          </FormField>
        </div>
      </div>

      {/* ── Stock ── */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h3 className="font-semibold text-gray-800">Gestion du stock</h3>
        <Separator />
        <div className="grid grid-cols-2 gap-4 max-w-sm">
          <FormField label="Stock minimum" error={errors.minStock?.message}>
            <Input
              type="number" min="0"
              {...register("minStock", { valueAsNumber: true })}
              className={errors.minStock ? "border-red-400" : ""}
            />
          </FormField>

          <FormField label="Stock maximum" error={errors.maxStock?.message}>
            <Input
              type="number" min="0"
              {...register("maxStock", { valueAsNumber: true })}
              className={errors.maxStock ? "border-red-400" : ""}
            />
          </FormField>
        </div>
      </div>

      {/* ── Boutons ── */}
      <div className="flex items-center justify-end gap-3 pb-6">
        <Button
          type="button" variant="outline"
          onClick={() => router.push("/articles")}
          disabled={isPending}
          className="gap-2"
        >
          <X size={16} /> Annuler
        </Button>
        <Button type="submit" disabled={isPending} className="gap-2">
          {isPending
            ? <Loader2 size={16} className="animate-spin" />
            : <Save size={16} />}
          {isEditing ? "Enregistrer les modifications" : "Créer l'article"}
        </Button>
      </div>
    </form>
  );
}
