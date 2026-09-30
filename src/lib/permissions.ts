// ---------- RBAC statique basé sur SystemRole ----------

export type SystemRoleType = "ADMIN" | "MANAGER" | "WAREHOUSE" | "CASHIER" | "VIEWER";

export type Permission =
  | "articles:view" | "articles:create" | "articles:edit" | "articles:delete"
  | "articles:view_purchase_price"
  | "stocks:view" | "stocks:adjust"
  | "transfers:view" | "transfers:create" | "transfers:validate" | "transfers:ship" | "transfers:receive"
  | "users:view" | "users:create" | "users:edit" | "users:delete"
  | "purchases:view" | "purchases:create"
  | "inventory:view" | "inventory:create" | "inventory:validate"
  | "clients:view" | "clients:create" | "clients:edit"
  | "garanties:view" | "garanties:create"
  | "credits:view" | "credits:create" | "credits:manage"
  | "pos:access" | "pos:sell"
  | "caisse:open" | "caisse:close" | "caisse:manage"
  | "dashboard:view";

const ALL_PERMISSIONS: Permission[] = [
  "articles:view", "articles:create", "articles:edit", "articles:delete",
  "articles:view_purchase_price",
  "stocks:view", "stocks:adjust",
  "transfers:view", "transfers:create", "transfers:validate", "transfers:ship", "transfers:receive",
  "users:view", "users:create", "users:edit", "users:delete",
  "purchases:view", "purchases:create",
  "inventory:view", "inventory:create", "inventory:validate",
  "clients:view", "clients:create", "clients:edit",
  "garanties:view", "garanties:create",
  "credits:view", "credits:create", "credits:manage",
  "pos:access", "pos:sell",
  "caisse:open", "caisse:close", "caisse:manage",
  "dashboard:view",
];

const ROLE_PERMISSIONS: Record<SystemRoleType, Permission[]> = {
  ADMIN: ALL_PERMISSIONS,
  MANAGER: ALL_PERMISSIONS.filter(
    (p) => !["users:create", "users:edit", "users:delete", "articles:delete"].includes(p)
  ),
  WAREHOUSE: [
    "articles:view",
    "stocks:view", "stocks:adjust",
    "transfers:view", "transfers:create", "transfers:ship", "transfers:receive",
    "inventory:view", "inventory:create",
    "dashboard:view",
  ],
  CASHIER: [
    "articles:view", "stocks:view",
    "clients:view", "clients:create",
    "garanties:view", "garanties:create",
    "credits:view",
    "pos:access", "pos:sell",
    "caisse:open", "caisse:close",
    "dashboard:view",
  ],
  VIEWER: ["articles:view", "stocks:view", "transfers:view", "dashboard:view"],
};

export function hasPermission(
  role: string | null | undefined,
  permission: Permission
): boolean {
  if (!role || !(role in ROLE_PERMISSIONS)) return false;
  return ROLE_PERMISSIONS[role as SystemRoleType].includes(permission);
}

export function assertPermission(
  role: string | null | undefined,
  permission: Permission
): void {
  if (!hasPermission(role, permission)) {
    throw new Error("Accès refusé");
  }
}

