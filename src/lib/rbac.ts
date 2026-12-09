import type { Role } from "./types";

export const ROLE_LABEL: Record<Role, string> = {
  superadmin: "Super Admin",
  owner: "Owner",
  manager: "Manager",
  kasir: "Kasir",
};

export type Permission =
  | "dashboard"
  | "pos"
  | "orders"
  | "menu"
  | "tables"
  | "reports"
  | "users"
  | "settings";

const MATRIX: Record<Role, Permission[]> = {
  superadmin: ["dashboard", "pos", "orders", "menu", "tables", "reports", "users", "settings"],
  owner: ["dashboard", "pos", "orders", "menu", "tables", "reports", "users", "settings"],
  manager: ["dashboard", "pos", "orders", "menu", "tables", "reports"],
  kasir: ["dashboard", "pos", "orders"],
};

export function can(role: Role | undefined | null, perm: Permission) {
  return !!role && MATRIX[role].includes(perm);
}

/** Role yang boleh dikelola oleh role tertentu. */
export function manageableRoles(role: Role): Role[] {
  if (role === "superadmin") return ["superadmin", "owner", "manager", "kasir"];
  if (role === "owner") return ["manager", "kasir"];
  return [];
}
