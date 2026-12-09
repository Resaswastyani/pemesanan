"use client";
import { useState } from "react";
import { Plus, Pencil, Trash2, ShieldCheck } from "lucide-react";
import { Badge, Btn, Field, Modal, PageHeader, api, inputCls } from "@/components/admin/ui";
import { ROLE_LABEL } from "@/lib/rbac";
import type { Role } from "@/lib/types";
import type { UserRow } from "./page";
import PasswordInput from "@/components/PasswordInput";

const ROLE_DESC: Record<Role, string> = {
  superadmin: "Akses penuh, termasuk kelola owner & super admin",
  owner: "Laporan, menu, meja, pengaturan, kelola manager & kasir",
  manager: "Kasir, pesanan, menu, meja & laporan",
  kasir: "Kasir (POS) & proses pesanan",
};

type Form = { id?: number; name: string; email: string; role: Role; password: string; active: boolean };

export default function UsersManager({ initial, me, roles }: { initial: UserRow[]; me: number; roles: Role[] }) {
  const [users, setUsers] = useState(initial);
  const [form, setForm] = useState<Form | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (!form) return;
    setBusy(true);
    setErr(null);
    try {
      if (form.id) {
        const { user } = await api<{ user: UserRow }>(`/api/users/${form.id}`, "PATCH", { name: form.name, role: form.role, active: form.active, password: form.password || undefined });
        setUsers((us) => us.map((u) => (u.id === user.id ? user : u)));
      } else {
        const { user } = await api<{ user: UserRow }>("/api/users", "POST", form);
        setUsers((us) => [...us, user]);
      }
      setForm(null);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(u: UserRow) {
    if (!confirm(`Hapus akun ${u.name}?`)) return;
    try {
      await api(`/api/users/${u.id}`, "DELETE");
      setUsers((us) => us.filter((x) => x.id !== u.id));
    } catch (e) {
      alert((e as Error).message);
    }
  }

  return (
    <div>
      <PageHeader title="Pengguna" subtitle="Akun staff & hak akses">
        <Btn onClick={() => { setErr(null); setForm({ name: "", email: "", role: roles.at(-1) ?? "kasir", password: "", active: true }); }}>
          <Plus size={15} /> Tambah pengguna
        </Btn>
      </PageHeader>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {(Object.keys(ROLE_DESC) as Role[]).map((r) => (
          <div key={r} className="rounded-2xl border border-line bg-white p-4">
            <div className="flex items-center gap-2 font-semibold"><ShieldCheck size={16} className="text-caramel" /> {ROLE_LABEL[r]}</div>
            <p className="mt-1 text-xs text-muted">{ROLE_DESC[r]}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="label border-b border-line text-left text-muted">
            <tr><th className="px-5 py-3 font-normal">Nama</th><th className="px-5 py-3 font-normal">Email</th><th className="px-5 py-3 font-normal">Role</th><th className="px-5 py-3 font-normal">Status</th><th /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users.map((u) => {
              const editable = roles.includes(u.role);
              return (
                <tr key={u.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-cream font-bold">{u.name.charAt(0)}</span>
                      <span className="font-medium">{u.name}{u.id === me && <span className="ml-2 text-xs text-muted">(Anda)</span>}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-muted">{u.email}</td>
                  <td className="px-5 py-3"><Badge tone={u.role === "superadmin" ? "dark" : "neutral"}>{ROLE_LABEL[u.role]}</Badge></td>
                  <td className="px-5 py-3"><Badge tone={u.active ? "green" : "red"}>{u.active ? "Aktif" : "Nonaktif"}</Badge></td>
                  <td className="px-5 py-3 text-right">
                    {editable && (
                      <span className="inline-flex gap-1">
                        <button onClick={() => { setErr(null); setForm({ id: u.id, name: u.name, email: u.email, role: u.role, password: "", active: u.active }); }} className="grid h-8 w-8 place-items-center rounded-full hover:bg-cream" aria-label="Ubah"><Pencil size={14} /></button>
                        {u.id !== me && <button onClick={() => remove(u)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-red-50 hover:text-red-600" aria-label="Hapus"><Trash2 size={14} /></button>}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? "Ubah pengguna" : "Pengguna baru"}>
        {form && (
          <div className="space-y-3">
            <Field label="Nama"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputCls} /></Field>
            <Field label="Email"><input type="email" disabled={!!form.id} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={`${inputCls} disabled:opacity-60`} /></Field>
            <Field label="Role">
              <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })} className={inputCls}>
                {roles.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              </select>
            </Field>
            <Field label={form.id ? "Password baru (kosongkan jika tidak diganti)" : "Password (min. 8 karakter)"}>
              <PasswordInput autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputCls} />
            </Field>
            {form.id && form.id !== me && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="accent-espresso" /> Akun aktif
              </label>
            )}
            {err && <div className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
            <Btn onClick={save} disabled={busy} className="w-full">{busy ? "Menyimpan…" : "Simpan"}</Btn>
          </div>
        )}
      </Modal>
    </div>
  );
}
