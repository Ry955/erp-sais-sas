"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Warehouse,
  TrendingUp,
  Users,
  Truck,
  LogOut,
  Database,
  KeyRound,
  ClipboardList,
  UserRound,
  ShieldCheck,
  CreditCard,
  ShoppingCart,
  Banknote,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/actions";
import { ROLE_LABELS } from "@/schemas/user.schema";

const BASE_NAVIGATION = [
  { label: "Dashboard",    href: "/dashboard",          icon: LayoutDashboard, roles: null },
  { label: "Articles",     href: "/articles",           icon: Package,         roles: null },
  { label: "Stocks",       href: "/stocks",             icon: Warehouse,       roles: null },
  { label: "Réceptions",   href: "/achats/reception",   icon: Truck,           roles: ["ADMIN", "MANAGER"] as string[] },
  { label: "Transferts",   href: "/transferts",         icon: TrendingUp,      roles: ["ADMIN", "MANAGER", "WAREHOUSE", "VIEWER"] as string[] },
  { label: "Inventaires",  href: "/inventaire",         icon: ClipboardList,   roles: ["ADMIN", "MANAGER", "WAREHOUSE"] as string[] },
  { label: "Clients",      href: "/clients",            icon: UserRound,       roles: ["ADMIN", "MANAGER", "CASHIER"] as string[] },
  { label: "Garanties",    href: "/garanties",          icon: ShieldCheck,     roles: ["ADMIN", "MANAGER", "CASHIER"] as string[] },
  { label: "Crédits",      href: "/credits",            icon: CreditCard,      roles: ["ADMIN", "MANAGER"] as string[] },
  { label: "Point de vente", href: "/pos",              icon: ShoppingCart,    roles: ["ADMIN", "MANAGER", "CASHIER"] as string[] },
  { label: "Caisse",       href: "/caisse",             icon: Banknote,        roles: ["ADMIN", "MANAGER", "CASHIER"] as string[] },
  { label: "Utilisateurs", href: "/admin/utilisateurs", icon: Users,           roles: ["ADMIN"] as string[] },
  { label: "Référentiels", href: "/admin/referentiels", icon: Database,        roles: ["ADMIN"] as string[] },
];

interface SidebarProps {
  userName?:   string;
  systemRole?: string;
}

export function Sidebar({ userName, systemRole }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="w-64 min-h-screen bg-gray-900 text-white flex flex-col">
      {/* Logo */}
      <div className="px-6 py-5 border-b border-gray-700">
        <h1 className="text-xl font-bold tracking-tight">ERP System</h1>
        <p className="text-xs text-gray-400 mt-0.5">Gestion commerciale</p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {BASE_NAVIGATION
          .filter(({ roles }) => roles === null || (systemRole ? roles.includes(systemRole) : false))
          .map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-blue-600 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                )}
              >
                <Icon size={18} />
                {label}
              </Link>
            );
          })}
      </nav>

      {/* Utilisateur + déconnexion */}
      <div className="px-4 py-4 border-t border-gray-700 space-y-3">
        {userName && (
          <div className="px-1">
            <p className="text-sm font-medium text-white truncate">{userName}</p>
            {systemRole && (
              <p className="text-xs text-gray-400">{ROLE_LABELS[systemRole] ?? systemRole}</p>
            )}
          </div>
        )}
        <Link
          href="/changer-mot-de-passe"
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
        >
          <KeyRound size={16} />
          Mon mot de passe
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition-colors"
          >
            <LogOut size={16} />
            Déconnexion
          </button>
        </form>
        <p className="text-xs text-gray-500 px-1">v1.0.0</p>
      </div>
    </aside>
  );
}
