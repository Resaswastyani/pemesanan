# AzyCoffee · Sistem Pemesanan Resto & Coffee Shop

Pemesanan menu makanan & kopi dengan tampilan sinematik (tema warna per produk, gelombang cairan sebagai transisi, partikel bahan, kata raksasa di latar), scan QR di meja, struk cetak (kasir) & struk email (online), plus dashboard untuk **Kasir, Manager, Owner, Super Admin**.

Dibangun dengan **Next.js 16 (App Router) · React 19 · Tailwind CSS 4 · Motion · PostgreSQL (Neon)**.

## Fitur

**Pelanggan (`/`)**
- Menu sidebar (drawer di HP/tablet), halaman produk full-screen ala editorial: judul huruf-per-huruf, ghost word, gauge kafein, kalori, info komposisi.
- Transisi “liquid wipe”, produk jatuh dengan spring, partikel (biji kopi, daun, beri, es…) meledak dari tengah. Bisa swipe / tombol panah keyboard.
- 48 menu dalam 8 kategori. Minuman memakai foto asli (latar dihapus, logo AzyCoffee dicetak di gelas, file di `public/products/`). Makanan memakai foto asli di atas piring berlogo. Menu tanpa foto tetap tampil sebagai cup SVG berlogo.
- Minuman bisa dipilih **Ice** atau **Hot** (diatur per menu: Ice & Hot, Ice saja, atau Hot saja). Suhu ikut tercetak di struk, email, dan papan pesanan barista.
- Scan QR meja → `/?meja=<token>` otomatis mengisi nomor meja. Tanpa QR: pilih meja manual atau take away.
- Checkout: **Bayar di Kasir** (tunjukkan kode → kasir cetak struk) atau **Bayar Online** (QRIS/e-wallet → struk dikirim ke email).
- Halaman status pesanan live (polling) + struk digital.

**Staff (`/admin`)**
| Halaman | Kasir | Manager | Owner | Super Admin |
|---|:-:|:-:|:-:|:-:|
| Dashboard | ✓ | ✓ | ✓ | ✓ |
| Kasir (POS) + cetak struk | ✓ | ✓ | ✓ | ✓ |
| Pesanan (live, terima bayar, ubah status, kirim email) | ✓ | ✓ | ✓ | ✓ |
| Menu & kategori (editor cup dengan pratinjau langsung) | | ✓ | ✓ | ✓ |
| Meja & QR (cetak / unduh PNG) | | ✓ | ✓ | ✓ |
| Laporan (pratinjau A4, cetak, unduh Excel & PDF) | | ✓ | ✓ | ✓ |
| Pengguna | | | ✓ (manager & kasir) | ✓ (semua) |
| Pengaturan toko, pajak, service | | | ✓ | ✓ |

## Menjalankan

```bash
npm install
cp .env.example .env.local   # isi DATABASE_URL & AUTH_SECRET
npm run db:setup             # buat tabel + data awal (aman diulang)
npm run db:dummy             # opsional: pesanan dummy sejak 1 Januari tahun lalu (kode DMY-)
npm run dev                  # http://localhost:3000
```

Data dummy untuk mencoba dashboard & laporan: semua pesanan dummy berkode `DMY-…` dan bisa dihapus kapan saja dengan `npm run db:dummy:clear` tanpa menyentuh pesanan asli.

Akun staff **tidak disimpan di repo**. Saat `db:setup` pertama kali, 4 akun (super admin, owner, manager, kasir) dibuat dengan password acak dan disimpan di folder `private/` (di-gitignore):

- `private/akun-staff.json`
- `private/Akun-Staff-AzyCoffee.docx` (dokumen Word untuk dicetak/dibagikan ke staff)

Untuk membuat password baru semua akun sekaligus: `npm run staff:passwords`. Untuk mengganti password satu orang, pakai menu **Pengguna**.

`npm run mail:test` mengirim struk contoh untuk menguji pengaturan SMTP.

`npm run db:reset` menghapus semua tabel lalu membuat ulang (data hilang).

## Konfigurasi `.env.local`

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | Connection string PostgreSQL (Neon) |
| `AUTH_SECRET` | String acak panjang untuk menandatangani sesi login |
| `APP_URL` | URL publik aplikasi, dipakai di QR meja & link di email. Untuk tes dari HP di jaringan yang sama, isi dengan IP komputer, mis. `http://192.168.1.10:3000` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Untuk mengirim struk via email (Gmail + App Password, Resend, Mailtrap, dll.). Jika kosong, struk tetap tampil di halaman pesanan dan status email ditandai “belum dikonfigurasi”. |
| `PAYMENT_MODE` | Kosong = **demo** (QRIS simulasi + tombol “saya sudah bayar”). Isi `live` setelah payment gateway (Midtrans/Xendit) disambungkan. |

## Deploy ke Vercel

Isi environment variables di **Vercel → Project → Settings → Environment Variables**: `DATABASE_URL`, `AUTH_SECRET` (wajib, tanpa ini login gagal), `APP_URL` (mis. `https://azycoffe.vercel.app`), dan variabel `SMTP_*` bila ingin struk email. Setelah mengubah env, lakukan **Redeploy**.

## Catatan

- Harga & total selalu dihitung ulang di server dari database (harga dari browser diabaikan).
- Pembayaran online saat ini **simulasi**. Untuk produksi, ganti `src/app/api/orders/[code]/pay-online/route.ts` dengan webhook payment gateway yang memverifikasi signature.
- Struk dicetak dengan lebar 80mm (printer thermal) via dialog cetak browser.
- Foto minuman dan makanan berasal dari Unsplash (lisensi gratis); ganti dengan foto produk sendiri lewat menu **Menu → Ubah → URL foto**. Minuman juga bisa memakai foto asli dengan mengisi URL foto.
