/**
 * NADYA STORE — Backend pengaturan stok & harga
 * Jalankan dengan: node server.js
 * Cocok untuk dijalankan di Termux maupun Replit.
 */

const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || 'ganti-key-ini';

// DATA_DIR bisa diarahkan ke Railway Volume (mis. /data) supaya
// perubahan stok/harga tidak hilang tiap kali redeploy.
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_PATH = path.join(DATA_DIR, 'products.json');
const SEED_PATH = path.join(__dirname, 'data', 'products.json');

// Kalau DATA_DIR custom (volume) dan belum ada products.json di sana,
// salin dari data bawaan project sekali di awal supaya toko tidak kosong.
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DB_PATH) && fs.existsSync(SEED_PATH)) {
  fs.copyFileSync(SEED_PATH, DB_PATH);
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ---------- endpoint keep-alive (dipakai layanan ping seperti UptimeRobot) ----------
app.get('/ping', (req, res) => {
  res.status(200).send('OK - NADYA STORE backend hidup, ' + new Date().toISOString());
});

// ---------- helper baca / tulis "database" JSON ----------
function bacaProduk() {
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  return JSON.parse(raw);
}

function tulisProduk(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ---------- middleware admin ----------
function cekAdmin(req, res, next) {
  const key = req.header('x-api-key');
  if (key !== ADMIN_KEY) {
    return res.status(401).json({ error: 'API key salah atau tidak ada.' });
  }
  next();
}

// ================= ENDPOINT PUBLIK =================

// Lihat semua produk (bisa filter ?kategori=Panel Pterodactyl)
app.get('/api/products', (req, res) => {
  const produk = bacaProduk();
  const { kategori } = req.query;
  const hasil = kategori
    ? produk.filter(p => p.kategori.toLowerCase() === kategori.toLowerCase())
    : produk;
  res.json(hasil);
});

// Lihat satu produk berdasarkan id
app.get('/api/products/:id', (req, res) => {
  const produk = bacaProduk();
  const item = produk.find(p => p.id === req.params.id);
  if (!item) return res.status(404).json({ error: 'Produk tidak ditemukan.' });
  res.json(item);
});

// ================= ENDPOINT ADMIN (butuh x-api-key) =================

// Tambah produk baru
app.post('/api/products', cekAdmin, (req, res) => {
  const { id, kategori, produk: nama, paket, harga, stok, deskripsi } = req.body;

  if (!id || !kategori || !nama || !paket || harga == null || stok == null) {
    return res.status(400).json({ error: 'Field wajib: id, kategori, produk, paket, harga, stok.' });
  }

  const data = bacaProduk();
  if (data.some(p => p.id === id)) {
    return res.status(409).json({ error: 'ID produk sudah dipakai.' });
  }

  const itemBaru = { id, kategori, produk: nama, paket, harga, stok, deskripsi: deskripsi || '' };
  data.push(itemBaru);
  tulisProduk(data);
  res.status(201).json(itemBaru);
});

// Update seluruh data produk
app.put('/api/products/:id', cekAdmin, (req, res) => {
  const data = bacaProduk();
  const idx = data.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

  data[idx] = { ...data[idx], ...req.body, id: data[idx].id };
  tulisProduk(data);
  res.json(data[idx]);
});

// Ubah harga saja
app.patch('/api/products/:id/harga', cekAdmin, (req, res) => {
  const { harga } = req.body;
  if (harga == null || harga < 0) {
    return res.status(400).json({ error: 'Kirim field harga dengan angka yang valid.' });
  }

  const data = bacaProduk();
  const idx = data.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

  data[idx].harga = harga;
  tulisProduk(data);
  res.json(data[idx]);
});

// Ubah stok — mode: "set" (langsung ganti), "tambah", atau "kurang"
app.patch('/api/products/:id/stok', cekAdmin, (req, res) => {
  const { jumlah, mode = 'set' } = req.body;
  if (jumlah == null || typeof jumlah !== 'number') {
    return res.status(400).json({ error: 'Kirim field jumlah berupa angka.' });
  }

  const data = bacaProduk();
  const idx = data.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

  if (mode === 'tambah') {
    data[idx].stok += jumlah;
  } else if (mode === 'kurang') {
    data[idx].stok = Math.max(0, data[idx].stok - jumlah);
  } else {
    data[idx].stok = jumlah;
  }

  tulisProduk(data);
  res.json(data[idx]);
});

// Hapus produk
app.delete('/api/products/:id', cekAdmin, (req, res) => {
  const data = bacaProduk();
  const idx = data.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Produk tidak ditemukan.' });

  const dihapus = data.splice(idx, 1);
  tulisProduk(data);
  res.json({ pesan: 'Produk dihapus.', produk: dihapus[0] });
});

app.listen(PORT, () => {
  console.log(`NADYA STORE backend jalan di http://localhost:${PORT}`);
  console.log(`Admin key aktif: ${ADMIN_KEY === 'ganti-key-ini' ? '⚠️  masih default, segera ganti di .env' : 'sudah diatur'}`);
});
