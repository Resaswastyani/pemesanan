/**
 * Akun staff disimpan di private/akun-staff.json. Folder private/ di-gitignore,
 * jadi email & password staff tidak pernah ikut ke GitHub.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomInt } from "node:crypto";
import path from "node:path";

export type StaffRole = "superadmin" | "owner" | "manager" | "kasir";
export type StaffAccount = { name: string; email: string; role: StaffRole; password: string };

export const PRIVATE_DIR = path.resolve("private");
export const ACCOUNTS_FILE = path.join(PRIVATE_DIR, "akun-staff.json");
export const ACCOUNTS_DOC = path.join(PRIVATE_DIR, "Akun-Staff-AzyCoffee.docx");

/** Kerangka akun bawaan; password selalu dibuat acak, tidak pernah ditulis di kode. */
const DEFAULT_STAFF: Omit<StaffAccount, "password">[] = [
  { name: "Super Admin", email: "superadmin@azycoffee.id", role: "superadmin" },
  { name: "Owner Azy", email: "owner@azycoffee.id", role: "owner" },
  { name: "Manager Azy", email: "manager@azycoffee.id", role: "manager" },
  { name: "Kasir Azy", email: "kasir@azycoffee.id", role: "kasir" },
];

// tanpa huruf yang mirip (0/O, 1/l/I) agar mudah diketik dari kertas
const ALPHABET = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function newPassword() {
  const group = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  return `${group()}-${group()}-${group()}`;
}

export function loadAccounts(): StaffAccount[] | null {
  if (!existsSync(ACCOUNTS_FILE)) return null;
  return JSON.parse(readFileSync(ACCOUNTS_FILE, "utf8")) as StaffAccount[];
}

export function saveAccounts(list: StaffAccount[]) {
  mkdirSync(PRIVATE_DIR, { recursive: true });
  writeFileSync(ACCOUNTS_FILE, JSON.stringify(list, null, 2) + "\n");
}

/** Pakai akun di private/akun-staff.json; jika belum ada, buat akun bawaan dengan password acak. */
export function loadOrCreateAccounts() {
  const existing = loadAccounts();
  if (existing) return { accounts: existing, created: false };
  const accounts = DEFAULT_STAFF.map((a) => ({ ...a, password: newPassword() }));
  saveAccounts(accounts);
  return { accounts, created: true };
}
