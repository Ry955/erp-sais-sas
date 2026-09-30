import { requirePermission } from "@/lib/require-permission";
import { Header } from "@/components/layout/header";
import { StockTable } from "./stock-table";
import { listStocks, listLocations } from "@/services/stock.service";
import { StockListQuerySchema } from "@/schemas/stock.schema";
import { AlertCircle, AlertTriangle, Package } from "lucide-react";
import Link from "next/link";

interface PageProps {
  searchParams: Promise<Record<string, string>>;
}

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className={`bg-white rounded-xl border p-4 flex items-center gap-4 ${color}`}>
      <div className="p-3 rounded-lg bg-current/10">{icon}</div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </div>
  );
}

export default async function StocksPage({ searchParams }: PageProps) {
  await requirePermission("stocks:view");
  const params   = await searchParams;
  const query    = StockListQuerySchema.parse(params);

  // données globales pour les KPI + données filtrées pour le tableau
  const [result, locations, allStocksResult] = await Promise.all([
    listStocks(query),
    listLocations(),
    query.alert || query.search || query.locationId
      ? listStocks({ page: 1, pageSize: 9999 })
      : Promise.resolve(null),
  ]);

  const kpiSource = allStocksResult ?? result;
  const totalOut  = kpiSource.data.filter((s) => s.physical === 0).length;
  const totalLow  = kpiSource.data.filter((s) => s.physical > 0 && s.physical < s.minStock).length;
  const totalOk   = kpiSource.data.filter((s) => s.physical > 0 && s.physical >= s.minStock).length;

  return (
    <>
      <Header title="Stocks" />
      <div className="p-6 flex flex-col gap-6">
        {/* Cartes de synthèse */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link href="/stocks" className="hover:shadow-md transition-shadow rounded-xl">
            <StatCard
              label="Articles OK"
              value={totalOk}
              icon={<Package size={20} className="text-green-600" />}
              color="border-green-100"
            />
          </Link>
          <Link href="/stocks?alert=low" className="hover:shadow-md transition-shadow rounded-xl">
            <StatCard
              label="Stock bas"
              value={totalLow}
              icon={<AlertTriangle size={20} className="text-orange-500" />}
              color="border-orange-100"
            />
          </Link>
          <Link href="/stocks?alert=out" className="hover:shadow-md transition-shadow rounded-xl">
            <StatCard
              label="Ruptures"
              value={totalOut}
              icon={<AlertCircle size={20} className="text-red-500" />}
              color="border-red-100"
            />
          </Link>
        </div>

        {/* Tableau */}
        <StockTable
          data={result.data}
          total={result.total}
          page={result.page}
          pageSize={result.pageSize}
          totalPages={result.totalPages}
          locations={locations}
          currentSearch={params.search ?? ""}
          currentLocation={params.locationId ?? ""}
          currentAlert={params.alert ?? ""}
        />
      </div>
    </>
  );
}
