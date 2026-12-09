/**
 * Membuat password baru untuk semua akun staff, menyimpannya ke database,
 * ke private/akun-staff.json, dan ke dokumen Word private/Akun-Staff-AzyCoffee.docx.
 *   npm run staff:passwords
 */
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { Pool } from "pg";
import bcrypt from "bcryptjs";
import path from "node:path";
import { ACCOUNTS_DOC, ACCOUNTS_FILE, loadOrCreateAccounts, newPassword, saveAccounts } from "./staff-accounts";
import { writeStaffDoc, loginUrls } from "./staff-doc";

async function main() {
  const url = new URL(process.env.DATABASE_URL!);
  url.searchParams.delete("sslmode");
  url.searchParams.delete("channel_binding");
  const pool = new Pool({ connectionString: url.toString(), ssl: true });

  const { accounts } = loadOrCreateAccounts();
  const updated = accounts.map((a) => ({ ...a, password: newPassword() }));
  try {
    for (const a of updated) {
      const hash = await bcrypt.hash(a.password, 10);
      await pool.query(
        `INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4)
         ON CONFLICT (email) DO UPDATE SET password_hash=EXCLUDED.password_hash`,
        [a.name, a.email, hash, a.role]
      );
    }
  } finally {
    await pool.end();
  }
  saveAccounts(updated);
  await writeStaffDoc(updated, ACCOUNTS_DOC, loginUrls());

  console.log(`✓ Password baru untuk ${updated.length} akun tersimpan di database.`);
  console.log(`  • ${path.relative(process.cwd(), ACCOUNTS_FILE)}`);
  console.log(`  • ${path.relative(process.cwd(), ACCOUNTS_DOC)}`);
  console.log("  (folder private/ tidak ikut git)");
}

main().catch((e) => {
  console.error("✗", e instanceof Error ? e.message : e);
  process.exit(1);
});
