"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Search, MoreHorizontal, Pencil, EyeOff, Eye, ChevronLeft, ChevronRight, Warehouse, History, BarChart2, TrendingUp } from "lucide-react";
import Link from "next/link";
import { deleteArticleAction, toggleArticleAction } from "./actions";
import { hasPermission } from "@/lib/permissions";

type Article = {
  id: string;
  code: string;
  designation: string;
  isActive: boolean;
  photoUrl: string | null;
  salePrice: unknown;
  purchasePrice: unknown;
  taxRate: unknown;
  category: { name: string } | null;
  brand: { name: string } | null;
  unit: { symbol: string } | null;
};

interface ArticlesTableProps {
  data: Article[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  currentSearch: string;
  showPurchasePrice?: boolean;
  role?: string;
}

export function ArticlesTable({
  data,
  total,
  page,
  pageSize,
  totalPages,
  currentSearch,
  showPurchasePrice = false,
  role = "VIEWER",
}: ArticlesTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchValue, setSearchValue] = useState(currentSearch);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSearchValue(currentSearch); }, [currentSearch]);

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      if (key !== "page") params.set("page", "1");
      startTransition(() => router.push(`${pathname}?${params.toString()}`));
    },
    [router, pathname, searchParams]
  );

  const formatPrice = (val: unknown) =>
    typeof val === "object" && val !== null && "toString" in val
      ? parseFloat(val.toString()).toFixed(2)
      : String(val);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Filtres */}
      <div className="p-4 border-b border-gray-100 flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Rechercher par code ou désignation..."
            value={searchValue}
            className="pl-9"
            onChange={(e) => {
              const val = e.target.value;
              setSearchValue(val);
              if (searchTimer.current) clearTimeout(searchTimer.current);
              searchTimer.current = setTimeout(() => updateParam("search", val), 400);
            }}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => updateParam("isActive", searchParams.get("isActive") === "true" ? "" : "true")}
          className={searchParams.get("isActive") === "true" ? "border-blue-500 text-blue-600" : ""}
        >
          Actifs seulement
        </Button>
      </div>

      {/* Tableau */}
      <div className={isPending ? "opacity-60 transition-opacity" : ""}>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="w-12"></TableHead>
              <TableHead className="font-semibold">Code</TableHead>
              <TableHead className="font-semibold">Désignation</TableHead>
              <TableHead className="font-semibold">Catégorie</TableHead>
              <TableHead className="font-semibold">Marque</TableHead>
              {showPurchasePrice && (
                <TableHead className="font-semibold text-right">Prix achat</TableHead>
              )}
              <TableHead className="font-semibold text-right">Prix vente</TableHead>
              <TableHead className="font-semibold text-center">TVA</TableHead>
              <TableHead className="font-semibold text-center">Statut</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={showPurchasePrice ? 9 : 8} className="text-center py-12 text-gray-400">
                  Aucun article trouvé
                </TableCell>
              </TableRow>
            ) : (
              data.map((article) => (
                <TableRow key={article.id} className="hover:bg-gray-50">
                  <TableCell>
                    {article.photoUrl ? (
                      <img src={article.photoUrl} alt="" className="w-9 h-9 rounded-lg object-cover border border-gray-200" />
                    ) : (
                      <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200" />
                    )}
                  </TableCell>
                  <TableCell className="font-mono text-sm font-medium">{article.code}</TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium text-gray-900">{article.designation}</p>
                    </div>
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm">
                    {article.category?.name ?? "—"}
                  </TableCell>
                  <TableCell className="text-gray-500 text-sm">
                    {article.brand?.name ?? "—"}
                  </TableCell>
                  {showPurchasePrice && (
                    <TableCell className="text-right text-sm">
                      {formatPrice(article.purchasePrice)} €
                    </TableCell>
                  )}
                  <TableCell className="text-right font-semibold text-sm">
                    {formatPrice(article.salePrice)} €
                  </TableCell>
                  <TableCell className="text-center text-sm text-gray-500">
                    {formatPrice(article.taxRate)}%
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={article.isActive ? "default" : "secondary"}>
                      {article.isActive ? "Actif" : "Inactif"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "h-8 w-8")}>
                        <MoreHorizontal size={16} />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => router.push(`/articles/${article.id}/edit`)}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Pencil size={14} />
                          Modifier
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => router.push(`/articles/${article.id}/stocks`)}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <Warehouse size={14} />
                          Voir les stocks
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => router.push(`/articles/${article.id}/mouvements`)}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <History size={14} />
                          Historique mouvements
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => router.push(`/articles/${article.id}/ventes`)}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <BarChart2 size={14} />
                          Rapport ventes
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => router.push(`/articles/${article.id}/prix`)}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <TrendingUp size={14} />
                          Historique des prix
                        </DropdownMenuItem>
                        {hasPermission(role, "articles:edit") && (
                          <DropdownMenuItem
                            className={`flex items-center gap-2 cursor-pointer ${article.isActive ? "text-red-600" : "text-green-600"}`}
                            onClick={async () => {
                              const label = article.isActive ? "Désactiver" : "Réactiver";
                              if (!confirm(`${label} "${article.designation}" ?`)) return;
                              await toggleArticleAction(article.id, article.isActive);
                              router.refresh();
                            }}
                          >
                            {article.isActive ? <EyeOff size={14} /> : <Eye size={14} />}
                            {article.isActive ? "Désactiver" : "Réactiver"}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="p-4 border-t border-gray-100 flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {total === 0 ? "0" : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)}`} sur {total}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => updateParam("page", String(page - 1))}
          >
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm text-gray-600">
            Page {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => updateParam("page", String(page + 1))}
          >
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
