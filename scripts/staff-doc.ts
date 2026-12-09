/** Membuat dokumen Word daftar akun staff (disimpan di private/, tidak ikut git). */
import { writeFileSync } from "node:fs";
import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import type { StaffAccount, StaffRole } from "./staff-accounts";

const ROLE_LABEL: Record<StaffRole, string> = { superadmin: "Super Admin", owner: "Owner", manager: "Manager", kasir: "Kasir" };
const ROLE_ACCESS: Record<StaffRole, string> = {
  superadmin: "Semua menu, termasuk kelola semua pengguna & pengaturan",
  owner: "Semua menu; bisa mengelola akun manager & kasir",
  manager: "Dashboard, kasir, pesanan, menu, meja & QR, laporan",
  kasir: "Dashboard, kasir (POS), pesanan",
};

const ESPRESSO = "2B1A12";
const CARAMEL = "C08552";
const MUTED = "8A7462";
const CREAM = "F6EFE6";
const LINE = "E8DCCD";

const FONT = "Arial";
const MONO = "Consolas";
// A4, margin 2 cm → lebar isi 11906 − 2×1134 = 9638 DXA
const COLS = [1500, 2900, 2100, 3138];
const TABLE_W = COLS.reduce((a, b) => a + b, 0);

const border = { style: BorderStyle.SINGLE, size: 4, color: LINE };
const borders = { top: border, bottom: border, left: border, right: border };

function cell(children: TextRun[], width: number, header = false) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders,
    shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: ESPRESSO } : undefined,
    margins: { top: 100, bottom: 100, left: 120, right: 120 },
    children: [new Paragraph({ children })],
  });
}

const p = (text: string, opts: { size?: number; color?: string; bold?: boolean; italics?: boolean; after?: number; before?: number } = {}) =>
  new Paragraph({
    spacing: { before: opts.before ?? 0, after: opts.after ?? 120 },
    children: [new TextRun({ text, font: FONT, size: opts.size ?? 22, color: opts.color, bold: opts.bold, italics: opts.italics })],
  });

const bullet = (runs: TextRun[]) => new Paragraph({ numbering: { reference: "bullets", level: 0 }, spacing: { after: 80 }, children: runs });
const t = (text: string, o: { bold?: boolean; mono?: boolean } = {}) => new TextRun({ text, font: o.mono ? MONO : FONT, size: 22, bold: o.bold });

export async function writeStaffDoc(accounts: StaffAccount[], file: string, loginUrls: string[]) {
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });

  const header = new TableRow({
    tableHeader: true,
    children: ["Peran", "Email (username)", "Password", "Hak akses"].map((h, i) =>
      cell([new TextRun({ text: h, font: FONT, size: 20, bold: true, color: "FFFFFF" })], COLS[i], true)
    ),
  });
  const rows = accounts.map(
    (a) =>
      new TableRow({
        children: [
          cell([new TextRun({ text: ROLE_LABEL[a.role], font: FONT, size: 20, bold: true, color: ESPRESSO })], COLS[0]),
          cell([new TextRun({ text: a.email, font: FONT, size: 20 })], COLS[1]),
          cell([new TextRun({ text: a.password, font: MONO, size: 21, bold: true })], COLS[2]),
          cell([new TextRun({ text: ROLE_ACCESS[a.role], font: FONT, size: 18, color: MUTED })], COLS[3]),
        ],
      })
  );

  const doc = new Document({
    creator: "AzyCoffee",
    title: "Akun Staff AzyCoffee",
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    numbering: {
      config: [
        {
          reference: "bullets",
          levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }],
        },
      ],
    },
    sections: [
      {
        properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: "RAHASIA · AzyCoffee · halaman ", font: FONT, size: 16, color: MUTED }),
                  new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16, color: MUTED }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: "azy", font: "Georgia", size: 44, italics: true, color: CARAMEL }),
              new TextRun({ text: "coffee", font: "Georgia", size: 44, bold: true, color: ESPRESSO }),
            ],
          }),
          new Paragraph({
            spacing: { after: 60 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: CARAMEL, space: 6 } },
            children: [new TextRun({ text: "Akun Staff & Password", font: FONT, size: 36, bold: true, color: ESPRESSO })],
          }),
          p(`Dibuat ${today}. Dokumen rahasia: simpan baik-baik dan jangan dibagikan ke luar tim.`, { size: 20, color: MUTED, italics: true, before: 120, after: 240 }),

          p("Alamat login", { bold: true, size: 24, color: ESPRESSO, after: 80 }),
          ...loginUrls.map((u) => bullet([t(u, { mono: true })])),

          p("Daftar akun", { bold: true, size: 24, color: ESPRESSO, before: 240, after: 120 }),
          new Table({ width: { size: TABLE_W, type: WidthType.DXA }, columnWidths: COLS, rows: [header, ...rows] }),

          p("Catatan", { bold: true, size: 24, color: ESPRESSO, before: 320, after: 80 }),
          bullet([t("Login memakai "), t("email", { bold: true }), t(" sebagai username.")]),
          bullet([t("Setelah login pertama, ganti password lewat menu "), t("Pengguna", { bold: true }), t(" (Super Admin / Owner) dengan password milik sendiri.")]),
          bullet([t("Password lama yang pernah tertulis di kode sudah tidak berlaku.")]),
          bullet([t("Untuk membuat password baru untuk semua akun sekaligus (dokumen ini ikut diperbarui), jalankan "), t("npm run staff:passwords", { mono: true }), t(".")]),
          new Paragraph({
            spacing: { before: 200 },
            shading: { type: ShadingType.CLEAR, color: "auto", fill: CREAM },
            children: [new TextRun({ text: "File ini ada di folder private/ yang tidak ikut ke GitHub.", font: FONT, size: 18, color: MUTED })],
          }),
        ],
      },
    ],
  });

  writeFileSync(file, await Packer.toBuffer(doc));
}

/** Alamat login yang dicantumkan di dokumen: lokal, APP_URL, dan alamat online (Vercel). */
export function loginUrls() {
  const urls = ["http://localhost:3000", process.env.APP_URL, process.env.PUBLIC_APP_URL || "https://azycoffe.vercel.app"]
    .filter((u): u is string => !!u)
    .map((u) => u.replace(/\/+$/, "") + "/login");
  return [...new Set(urls)];
}
