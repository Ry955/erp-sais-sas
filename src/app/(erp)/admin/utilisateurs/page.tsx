import Link from "next/link";
import { Header } from "@/components/layout/header";
import { requirePermission } from "@/lib/require-permission";
import { buttonVariants } from "@/components/ui/button";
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
import { listUsers } from "@/services/user.service";
import { ROLE_LABELS } from "@/schemas/user.schema";
import { UserPlus } from "lucide-react";
import { UsersTableActions } from "./users-table-actions";
import { auth } from "@/auth";
import { hasPermission } from "@/lib/permissions";

export default async function UtilisateursPage() {
  await requirePermission("users:view");
  const users = await listUsers();
  const session = await auth();
  const role = session?.user?.systemRole ?? "VIEWER";

  return (
    <>
      <Header title="Gestion des utilisateurs" />
      <div className="p-6 max-w-5xl space-y-6">

        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">{users.length} utilisateur(s)</p>
          {hasPermission(role, "users:create") && (
            <Link href="/admin/utilisateurs/new" className={cn(buttonVariants(), "gap-2")}>
              <UserPlus size={16} />
              Nouvel utilisateur
            </Link>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="font-semibold">Nom</TableHead>
                <TableHead className="font-semibold">Email</TableHead>
                <TableHead className="font-semibold">Pseudo</TableHead>
                <TableHead className="font-semibold">Rôle</TableHead>
                <TableHead className="font-semibold text-center">Statut</TableHead>
                <TableHead className="font-semibold text-center">MDP temp.</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-12 text-gray-400">
                    Aucun utilisateur
                  </TableCell>
                </TableRow>
              ) : (
                users.map((u) => (
                  <TableRow key={u.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium">
                      {u.firstName} {u.lastName}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600">{u.email}</TableCell>
                    <TableCell className="font-mono text-sm text-gray-500">
                      {u.username ?? "—"}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {ROLE_LABELS[u.systemRole] ?? u.systemRole}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={u.isActive ? "default" : "secondary"}>
                        {u.isActive ? "Actif" : "Inactif"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {u.mustChangePassword ? (
                        <Badge variant="secondary" className="text-orange-600">
                          À changer
                        </Badge>
                      ) : (
                        <span className="text-gray-400 text-sm">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <UsersTableActions userId={u.id} isActive={u.isActive} name={`${u.firstName} ${u.lastName}`} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </>
  );
}
