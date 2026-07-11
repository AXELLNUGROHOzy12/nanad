# NADYA STORE — Backend Stok & Harga

Backend sederhana berbasis Express untuk mengatur stok, harga, dan data
produk (Aplikasi Premium & Panel Pterodactyl). Data disimpan di file
`data/products.json`, jadi tidak perlu instal database terpisah — cocok
dijalankan di Termux maupun di Replit.

## Cara menjalankan

```bash
npm install
node server.js
```

Server berjalan di `http://localhost:3000` (atau port yang diset di `PORT`).

Buka `http://localhost:3000/admin.html` di browser untuk dashboard admin
visual (kelola stok, harga, tambah/hapus produk).

## Mengatur API key admin

Salin `.env.example` menjadi `.env` lalu ganti nilainya:

```
ADMIN_KEY=key-rahasia-kamu
```

Kalau tidak pakai `.env` loader, cukup set langsung sebelum menjalankan:

```bash
ADMIN_KEY=key-rahasia-kamu node server.js
```

Semua endpoint admin butuh header `x-api-key` yang sama dengan `ADMIN_KEY`.

## Daftar Endpoint

| Method | Endpoint                     | Fungsi                          | Butuh API key |
|--------|-------------------------------|----------------------------------|:---:|
| GET    | `/api/products`               | Lihat semua produk (`?kategori=`)| ❌ |
| GET    | `/api/products/:id`           | Lihat satu produk                | ❌ |
| POST   | `/api/products`               | Tambah produk baru                | ✅ |
| PUT    | `/api/products/:id`           | Update seluruh data produk        | ✅ |
| PATCH  | `/api/products/:id/harga`     | Ubah harga saja                   | ✅ |
| PATCH  | `/api/products/:id/stok`      | Ubah stok (`mode: set/tambah/kurang`) | ✅ |
| DELETE | `/api/products/:id`           | Hapus produk                      | ✅ |

### Contoh: kurangi stok setelah ada pesanan masuk

```bash
curl -X PATCH http://localhost:3000/api/products/panel-5gb/stok \
  -H "Content-Type: application/json" \
  -H "x-api-key: key-rahasia-kamu" \
  -d '{"jumlah": 1, "mode": "kurang"}'
```

### Contoh: ubah harga

```bash
curl -X PATCH http://localhost:3000/api/products/app-netflix-1b/harga \
  -H "Content-Type: application/json" \
  -H "x-api-key: key-rahasia-kamu" \
  -d '{"harga": 22000}'
```

## Menghubungkan ke halaman NADYA STORE (frontend)

Panggil `GET /api/products` dari halaman toko untuk menampilkan produk
dan stok yang selalu up-to-date, alih-alih menulis data produk langsung
di HTML.

## Deploy ke Railway

Project ini sudah siap deploy ke Railway (ada `railway.json`, dan server
otomatis baca `PORT` dari environment Railway).

### Langkah deploy

1. Push folder ini ke repo GitHub (atau pakai `railway up` dari CLI di
   folder ini kalau tidak mau pakai GitHub).
2. Di [railway.app](https://railway.app), klik **New Project** →
   **Deploy from GitHub repo** → pilih repo ini.
   - Kalau backend ini ada di subfolder repo (bukan root), set
     **Root Directory** ke folder `nadya-backend` di Settings service.
3. Railway otomatis mendeteksi Node.js lewat Nixpacks, jalankan
   `npm install` lalu `node server.js` (sesuai `railway.json`).
4. Buka tab **Variables** di service, tambahkan:
   - `ADMIN_KEY` = key rahasia kamu sendiri (jangan pakai default).
   - `DATA_DIR` = `/data` (lihat langkah volume di bawah — wajib biar
     stok/harga tidak reset tiap redeploy).
   - Tidak perlu set `PORT` manual, Railway sudah menyediakan otomatis.
5. Setelah deploy sukses, generate domain publik di tab **Settings** →
   **Networking** → **Generate Domain**. URL ini yang dipakai di frontend
   (`nadya-store.html`, kolom "Backend URL") dan untuk buka
   `https://xxx.up.railway.app/admin.html`.

### Wajib: pasang Volume supaya data tidak hilang

Railway punya filesystem yang di-reset tiap kali redeploy. Karena server
ini nulis stok/harga langsung ke file JSON, **tanpa volume perubahan akan
hilang** setelah redeploy berikutnya. Caranya:

1. Di service ini, buka tab **Settings** → cari bagian **Volumes** →
   klik **New Volume**.
2. Set **Mount Path** ke `/data`.
3. Pastikan variable `DATA_DIR=/data` sudah diset (lihat langkah 4 di
   atas) — server akan otomatis menyalin `products.json` bawaan ke
   volume itu saat pertama kali jalan, lalu semua perubahan berikutnya
   disimpan di sana secara permanen.

### Catatan

- Endpoint `/ping` tetap ada dan tidak masalah dipakai, tapi di Railway
  (berbeda dari Repl gratis) service tidak "tidur" karena tidak ada
  trafik — jadi trik keep-alive UptimeRobot di bawah ini **tidak wajib**
  lagi kalau sudah pindah ke Railway. Cukup pastikan plan/usage Railway
  kamu masih aktif.

## Membuat Repl tetap jalan 24/7 (kalau masih pakai Replit)

Repl gratis akan "tidur" kalau tidak ada trafik masuk selama beberapa
waktu. Server ini sudah punya endpoint kecil untuk itu:

```
GET /ping   →  balas teks "OK - NADYA STORE backend hidup, ..."
```

Endpoint ini ringan (tidak menyentuh file produk) dan cocok dipakai
layanan ping eksternal. Repl **tidak bisa membangunkan dirinya sendiri**
dari dalam — harus ada yang mengetuk dari luar secara berkala. Caranya:

1. Jalankan repl-nya sekali (klik **Run**), catat URL Webview-nya
   (contoh: `https://nama-repl.username.repl.co`)
2. Daftar gratis di [UptimeRobot](https://uptimerobot.com) atau
   [cron-job.org](https://cron-job.org)
3. Buat monitor baru dengan:
   - Tipe: **HTTP(s)**
   - URL: `https://nama-repl.username.repl.co/ping`
   - Interval: **setiap 5 menit**
4. Simpan. Selama monitor ini aktif, repl akan terus "diketuk" tiap
   5 menit sehingga tidak sempat tidur.

Catatan jujur soal batasannya:
- Cara ini memanfaatkan trafik masuk supaya Repl tidak dianggap idle —
  bukan jaminan 100% uptime, dan kebijakan Replit soal Repl gratis bisa
  berubah sewaktu-waktu.
- Kalau butuh keandalan lebih tinggi (misalnya untuk toko yang aktif
  dipakai banyak orang), pertimbangkan fitur berbayar Replit
  **Reserved VM / Always On** di menu Deployments — itu jauh lebih stabil
  dibanding trik ping eksternal.

