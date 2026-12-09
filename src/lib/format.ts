export const rupiah = (n: number) =>
  "Rp" + Math.round(n).toLocaleString("id-ID");

export const rupiahShort = (n: number) => (n >= 1000 ? `${Math.round(n / 1000)}K` : String(n));

export const dateTime = (d: string | Date) =>
  new Date(d).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  });

export const timeOnly = (d: string | Date) =>
  new Date(d).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

export const STATUS_LABEL: Record<string, string> = {
  pending: "Menunggu",
  preparing: "Diproses",
  ready: "Siap",
  completed: "Selesai",
  cancelled: "Dibatalkan",
};

export const PAY_LABEL: Record<string, string> = {
  unpaid: "Belum bayar",
  paid: "Lunas",
  refunded: "Refund",
};

export const METHOD_LABEL: Record<string, string> = {
  cash: "Bayar di Kasir",
  online: "Online (QRIS/E-Wallet)",
};
