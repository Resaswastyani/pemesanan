import { requirePage } from "@/lib/auth";
import { q } from "@/lib/db";
import { manageableRoles } from "@/lib/rbac";
import type { Role } from "@/lib/types";
import UsersManager from "./UsersManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Pengguna" };

export type UserRow = { id: number; name: string; email: string; role: Role; active: boolean; created_at: string };

export default async function PenggunaPage() {
  const s = await requirePage("users");
  const users = await q<UserRow>("SELECT id,name,email,role,active,created_at FROM users ORDER BY array_position(ARRAY['superadmin','owner','manager','kasir'], role), name");
  return <UsersManager initial={users} me={s.id} roles={manageableRoles(s.role)} />;
}
