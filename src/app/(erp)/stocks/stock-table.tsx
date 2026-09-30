"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Search, ChevronLeft, ChevronRight, AlertTriangle, AlertCircle } from "lucide-react";
import type { StockRow } from "@/services/stock.service";

type Location = { id: string; code: string; name: string; type: string };

interface StockTableProps {
  data: StockRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  locations: Location[];
  currentSearch: string;
  currentLocation: string;
  currentAlert: string;
}

function stockStatus(physical: number, minStock: number) {
  if (physical === 0)             return "out";
  if (physical < minStock)        return "low";
  return "ok";
}

function StockBadge({ physical, minStock }: { physical: number; minStock: number }) {
  const status = stockStatus(physical, minStock);
  if (status === "out") return (
    <Badge className="bg-red-100 text-red-700 border-red-200 gap-1">
      <AlertCircle size={11} /> Rupture
    </Badge>
  );
  if (status === "low") return (
    <Badge className="bg-orange-100 text-orange-700 border-orange-200 gap-1">
      <AlertTriangle size={11} /> Stock bas
    </Badge>
  );
  return <Badge className="bg-green-100 text-green-700 border-green-200">OK</Badge>;
}

export function StockTable({
  data, total, page, pageSize, totalPages,
  locations, currentSearch, currentLocation, currentAlert,
}: StockTableProps) {
  const router   = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchValue, setSearchValue] = useState(currentSearch);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSearchValue(currentSearch); }, [currentSearch]);

  const updateParam = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value); else params.delete(key);
    if (key !== "page") params.set("page", "1");
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }, [router, pathname, searchParams]);

  const locationTypeName: Record<string, string> = {
    CENTRAL_DEPOT:      "Dépôt central",
    REGIONAL_WAREHOUSE: "Entrepôt",
    STORE:              "Magasin",
    STORAGE_ZONE:       "Zone de stockage",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      {/* Filtres */}
      <div className="p-4 border-b border-gray-100 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Rechercher un article..."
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

        <Select
          value={currentLocation || "all"}
          onValueChange={(v) => updateParam("locationId", v === "all" ? "" : (v ?? ""))}
        >
          <SelectTrigger className="w-52">
            <SelectValue placeholder="Tous les dépôts">
              {currentLocation
                ? locations.find((l) => l.id === currentLocation)?.name
                : undefined}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les dépôts</SelectItem>
            {locations.map((l) => (
              <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={currentAlert || "all"}
          onValueChange={(v) => updateParam("alert", v === "all" ? "" : (v ?? ""))}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="Toutes alertes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes alertes</SelectItem>
            <SelectItem value="low">Stock bas</SelectItem>
            <SelectItem value="out">Rupture</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tableau */}
      <div className={isPending ? "opacity-60 transition-opacity" : ""}>
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-50">
              <TableHead className="font-semibold">Code</TableHead>
              <TableHead className="font-semibold">Article</TableHead>
              <TableHead className="font-semibold">Dépôt</TableHead>
              <TableHead className="font-semibold text-right">Physique</TableHead>
              <TableHead className="font-semibold text-right">Disponible</TableHead>
              <TableHead className="font-semibold text-right">Réservé</TableHead>
              <TableHead className="font-semibold text-right">En transit</TableHead>
              <TableHead className="font-semibold text-center">Statut</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-gray-400">
                  Aucun stock trouvé
                </TableCell>
              </TableRow>
            ) : (
              data.map((row) => {
                const status = stockStatus(row.physical, row.minStock);
                return (
                  <TableRow
                    key={row.id}
                    className={`hover:bg-gray-50 ${status === "out" ? "bg-red-50/40" : status === "low" ? "bg-orange-50/40" : ""}`}
                  >
                    <TableCell className="font-mono text-sm font-medium">{row.articleCode}</TableCell>
                    <TableCell>
                      <p className="font-medium text-gray-900">{row.designation}</p>
                    </TableCell>
                    <TableCell>
                      <div>
                        <p className="font-medium text-sm">{row.locationName}</p>
                        <p className="text-xs text-gray-400">{locationTypeName[row.locationType] ?? row.locationType}</p>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {row.physical} <span className="text-xs text-gray-400">{row.unit}</span>
                    </TableCell>
                    <TableCell className="text-right text-sm">
                      {row.available} <span className="text-xs text-gray-400">{row.unit}</span>
                    </TableCell>
                    <TableCell className="text-right text-sm text-orange-600">
                      {row.reserved > 0 ? `${row.reserved} ${row.unit}` : "—"}
                    </TableCell>
                    <TableCell className="text-right text-sm text-blue-600">
                      {row.inTransit > 0 ? `${row.inTransit} ${row.unit}` : "—"}
                    </TableCell>
                    <TableCell className="text-center">
                      <StockBadge physical={row.physical} minStock={row.minStock} />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="p-4 border-t border-gray-100 flex items-center justify-between">
        <p className="text-sm text-gray-500">
          {total} entrée{total > 1 ? "s" : ""} au total
        </p>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => updateParam("page", String(page - 1))}>
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm text-gray-600">Page {page} / {totalPages}</span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => updateParam("page", String(page + 1))}>
            <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
