/** Ekspor laporan ke Excel (.xlsx) dan PDF, dijalankan di browser. Library dimuat saat dibutuhkan. */
import { rupiah } from "./format";
import { fileBase, PDF_TRX_LIMIT, periodText, revenueRows, type ReportData } from "./report-types";

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const ESPRESSO = "FF2B1A12";
const MONEY = '"Rp"#,##0';
// waktu WIB disimpan apa adanya (tanpa geser zona) agar Excel menampilkan jam yang sama
const asUtc = (s: string) => new Date((s.length === 10 ? s + "T00:00:00" : s.replace(" ", "T") + ":00") + "Z");

export async function downloadExcel(d: ReportData) {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = d.store.name;
  wb.created = new Date();

  type Col = { header: string; key: string; width: number; numFmt?: string };
  const sheet = (name: string, cols: Col[]) => {
    const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
    ws.columns = cols.map((c) => ({ header: c.header, key: c.key, width: c.width, style: c.numFmt ? { numFmt: c.numFmt } : {} }));
    const h = ws.getRow(1);
    h.font = { bold: true, color: { argb: "FFFFFFFF" } };
    h.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ESPRESSO } };
    h.height = 20;
    h.alignment = { vertical: "middle" };
    return ws;
  };
  const totalRow = (ws: import("exceljs").Worksheet, values: Record<string, unknown>) => {
    const r = ws.addRow(values);
    r.font = { bold: true };
    r.border = { top: { style: "thin" } };
  };

  // Ringkasan
  const s = wb.addWorksheet("Ringkasan");
  s.columns = [{ width: 30 }, { width: 26 }];
  s.addRow([`Laporan Penjualan ${d.store.name}`]).font = { bold: true, size: 14 };
  s.addRow(["Periode", periodText(d.period)]);
  s.addRow(["Dicetak", `${d.period.printedAt} oleh ${d.period.printedBy}`]);
  s.addRow([]);
  const rows: [string, number, boolean][] = [
    ["Pendapatan", d.summary.revenue, true],
    ["Transaksi lunas", d.summary.paid_orders, false],
    ["Rata-rata per transaksi", d.summary.avg, true],
    ["Item terjual", d.summary.items, false],
    ["Subtotal penjualan", d.summary.subtotal, true],
    ["Service", d.summary.service, true],
    ["Pajak", d.summary.tax, true],
    ["Tunai", d.summary.cash, true],
    ["QRIS / online", d.summary.online, true],
    ["Pesanan belum dibayar", d.summary.unpaid, false],
  ];
  for (const [k, v, money] of rows) {
    const r = s.addRow([k, v]);
    r.getCell(1).font = { bold: true };
    if (money) r.getCell(2).numFmt = MONEY;
  }

  // Harian
  const h = sheet("Harian", [
    { header: "Tanggal", key: "day", width: 16, numFmt: "dd/mm/yyyy" },
    { header: "Transaksi", key: "orders", width: 12 },
    { header: "Pendapatan", key: "revenue", width: 18, numFmt: MONEY },
  ]);
  d.daily.forEach((r) => h.addRow({ ...r, day: asUtc(r.day) }));
  totalRow(h, { day: "Total", orders: d.daily.reduce((a, r) => a + r.orders, 0), revenue: d.daily.reduce((a, r) => a + r.revenue, 0) });

  const rev = revenueRows(d);
  if (rev.unit === "bulanan") {
    const b = sheet("Bulanan", [
      { header: "Bulan", key: "label", width: 18 },
      { header: "Transaksi", key: "orders", width: 12 },
      { header: "Pendapatan", key: "revenue", width: 18, numFmt: MONEY },
    ]);
    rev.rows.forEach((r) => b.addRow(r));
    totalRow(b, { label: "Total", orders: rev.rows.reduce((a, r) => a + r.orders, 0), revenue: rev.rows.reduce((a, r) => a + r.revenue, 0) });
  }

  // Menu
  const m = sheet("Menu terlaris", [
    { header: "Menu", key: "name", width: 30 },
    { header: "Qty", key: "qty", width: 10 },
    { header: "Omzet", key: "revenue", width: 18, numFmt: MONEY },
  ]);
  d.top.forEach((r) => m.addRow(r));

  // Kasir
  const k = sheet("Per kasir", [
    { header: "Kasir", key: "name", width: 26 },
    { header: "Transaksi", key: "orders", width: 12 },
    { header: "Total", key: "revenue", width: 18, numFmt: MONEY },
  ]);
  d.cashiers.forEach((r) => k.addRow(r));

  // Transaksi
  const t = sheet("Transaksi", [
    { header: "Waktu (WIB)", key: "created_at", width: 18, numFmt: "dd/mm/yyyy hh:mm" },
    { header: "Kode", key: "code", width: 18 },
    { header: "Meja", key: "table", width: 11 },
    { header: "Pelanggan", key: "customer_name", width: 20 },
    { header: "Metode", key: "method", width: 10 },
    { header: "Kasir", key: "cashier", width: 18 },
    { header: "Item", key: "items", width: 8 },
    { header: "Subtotal", key: "subtotal", width: 15, numFmt: MONEY },
    { header: "Service", key: "service", width: 13, numFmt: MONEY },
    { header: "Pajak", key: "tax", width: 13, numFmt: MONEY },
    { header: "Total", key: "total", width: 15, numFmt: MONEY },
  ]);
  d.transactions.forEach((r) =>
    t.addRow({
      ...r,
      created_at: asUtc(r.created_at),
      table: r.table_number ? `Meja ${r.table_number}` : "Take away",
      customer_name: r.customer_name || "",
      method: r.payment_method === "cash" ? "Tunai" : "Online",
      cashier: r.cashier || "Mandiri",
    })
  );
  if (d.transactions.length) t.autoFilter = { from: "A1", to: "K1" };
  const sum = (key: "subtotal" | "service" | "tax" | "total" | "items") => d.transactions.reduce((a, r) => a + r[key], 0);
  totalRow(t, { created_at: "Total", items: sum("items"), subtotal: sum("subtotal"), service: sum("service"), tax: sum("tax"), total: sum("total") });

  const buf = await wb.xlsx.writeBuffer();
  save(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${fileBase(d.period)}.xlsx`);
}

export async function downloadPdf(d: ReportData) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210;
  const M = 14;
  const last = () => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  const ink: [number, number, number] = [43, 26, 18];
  const muted: [number, number, number] = [138, 116, 98];

  // kop
  doc.setFont("times", "bolditalic");
  doc.setFontSize(22);
  doc.setTextColor(192, 133, 82);
  doc.text("azy", M, 20);
  const azyW = doc.getTextWidth("azy");
  doc.setFont("times", "bold");
  doc.setTextColor(...ink);
  doc.text("coffee", M + azyW, 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...muted);
  doc.text(d.store.address, M, 26);
  if (d.store.phone) doc.text(d.store.phone, M, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...ink);
  doc.text("Laporan Penjualan", W - M, 18, { align: "right" });
  doc.setFontSize(9);
  doc.text(periodText(d.period), W - M, 24, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...muted);
  doc.text(`Dicetak ${d.period.printedAt} oleh ${d.period.printedBy}`, W - M, 29, { align: "right" });
  doc.setDrawColor(192, 133, 82);
  doc.setLineWidth(0.6);
  doc.line(M, 34, W - M, 34);

  // KPI
  const kpis: [string, string][] = [
    ["PENDAPATAN", rupiah(d.summary.revenue)],
    ["TRANSAKSI LUNAS", d.summary.paid_orders.toLocaleString("id-ID")],
    ["RATA-RATA / TRANSAKSI", rupiah(d.summary.avg)],
    ["ITEM TERJUAL", d.summary.items.toLocaleString("id-ID")],
  ];
  const bw = (W - M * 2 - 9) / 4;
  kpis.forEach(([k, v], i) => {
    const x = M + i * (bw + 3);
    doc.setDrawColor(232, 220, 205);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, 39, bw, 17, 2, 2);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.5);
    doc.setTextColor(...muted);
    doc.text(k, x + 3, 44.5);
    doc.setFontSize(12);
    doc.setTextColor(...ink);
    doc.text(v, x + 3, 52);
  });

  const base = {
    theme: "plain" as const,
    styles: { fontSize: 8.5, cellPadding: 1.6, textColor: ink, lineColor: [232, 220, 205] as [number, number, number], lineWidth: { bottom: 0.2 } },
    headStyles: { fillColor: ink, textColor: 255, fontStyle: "bold" as const, fontSize: 7.5 },
    footStyles: { fontStyle: "bold" as const, textColor: ink },
  };
  // kolom angka rata kanan di semua bagian (judul, isi, total)
  const right = (...cols: number[]) => ({
    columnStyles: Object.fromEntries(cols.map((i) => [i, { halign: "right" as const }])),
    didParseCell: (h: { column: { index: number }; cell: { styles: { halign: string } } }) => {
      if (cols.includes(h.column.index)) h.cell.styles.halign = "right";
    },
  });
  const half = (W - M * 2 - 6) / 2;
  const revenue = revenueRows(d);
  const share = (v: number) => `${d.summary.revenue ? Math.round((v / d.summary.revenue) * 100) : 0}%`;

  let y = 62;
  autoTable(doc, {
    ...base,
    startY: y,
    head: [["Rincian pendapatan", ""]],
    body: [["Subtotal penjualan", rupiah(d.summary.subtotal)], ["Service", rupiah(d.summary.service)], ["Pajak", rupiah(d.summary.tax)]],
    foot: [["Total", rupiah(d.summary.revenue)]],
    ...right(1),
    margin: { left: M },
    tableWidth: half,
  });
  const yA = last();
  autoTable(doc, {
    ...base,
    startY: y,
    head: [["Metode pembayaran", "%", "Total"]],
    body: [["Tunai", share(d.summary.cash), rupiah(d.summary.cash)], ["QRIS / online", share(d.summary.online), rupiah(d.summary.online)], ["Belum dibayar", "", `${d.summary.unpaid} pesanan`]],
    ...right(1, 2),
    margin: { left: M + half + 6 },
    tableWidth: half,
  });
  y = Math.max(yA, last()) + 7;

  autoTable(doc, {
    ...base,
    startY: y,
    head: [["Menu terlaris", "Qty", "Omzet"]],
    body: d.top.length ? d.top.slice(0, 12).map((t) => [t.name, String(t.qty), rupiah(t.revenue)]) : [["Belum ada data", "", ""]],
    ...right(1, 2),
    margin: { left: M },
    tableWidth: half,
  });
  const yB = last();
  autoTable(doc, {
    ...base,
    startY: y,
    head: [["Kasir", "Trx", "Total"]],
    body: d.cashiers.length ? d.cashiers.map((c) => [c.name, String(c.orders), rupiah(c.revenue)]) : [["Belum ada data", "", ""]],
    ...right(1, 2),
    margin: { left: M + half + 6 },
    tableWidth: half,
  });
  y = Math.max(yB, last()) + 7;

  autoTable(doc, {
    ...base,
    startY: y,
    head: [[revenue.unit === "bulanan" ? "Pendapatan bulanan" : "Pendapatan harian", "Transaksi", "Pendapatan"]],
    body: revenue.rows.map((r) => [r.label, String(r.orders), rupiah(r.revenue)]),
    foot: [["Total", String(d.daily.reduce((a, r) => a + r.orders, 0)), rupiah(d.daily.reduce((a, r) => a + r.revenue, 0))]],
    ...right(1, 2),
    margin: { left: M, right: M },
  });

  const trx = d.transactions.slice(0, PDF_TRX_LIMIT);
  let trxY = last() + 7;
  if (trx.length < d.transactions.length) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(`Menampilkan ${trx.length} dari ${d.transactions.length.toLocaleString("id-ID")} transaksi terbaru. Daftar lengkap ada di file Excel.`, M, trxY);
    trxY += 3;
  }
  autoTable(doc, {
    ...base,
    startY: trxY,
    styles: { ...base.styles, fontSize: 7.5 },
    head: [["Waktu", "Kode", "Meja", "Pelanggan", "Metode", "Kasir", "Item", "Total"]],
    body: trx.length
      ? trx.map((t) => [t.created_at, t.code, t.table_number ? `Meja ${t.table_number}` : "Take away", t.customer_name || "-", t.payment_method === "cash" ? "Tunai" : "Online", t.cashier || "Mandiri", String(t.items), rupiah(t.total)])
      : [["Belum ada transaksi lunas pada periode ini", "", "", "", "", "", "", ""]],
    ...right(6, 7),
    margin: { left: M, right: M },
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...muted);
    doc.text(`${d.store.name} · ${periodText(d.period)} · Halaman ${i} dari ${pages}`, W / 2, 290, { align: "center" });
  }
  doc.save(`${fileBase(d.period)}.pdf`);
}
