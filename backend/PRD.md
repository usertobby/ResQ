# PRD — ResQ Backend (`ResQ/backend`)

**Produk:** ResQ — Sistem Penyelamatan, Uji Kelayakan & Penyaluran Surplus Pangan (*Community Food Bank*)  
**Monorepo Root:** [`../PRD.md`](../PRD.md) · **Frontend:** [`../frontend/PRD.md`](../frontend/PRD.md)  
**Stack Backend:** Bun · TypeScript (`strict: true`) · Express 5 · Prisma 6 · PostgreSQL 16 · Zod · JWT (`httpOnly` Cookie + Bearer) · bcryptjs · **Strict Clean Architecture**

---

## 1. Tujuan & Pemisahan Tugas 3 Aktor

Menyediakan REST API transaksional yang terintegrasi dengan PostgreSQL via Prisma untuk menuntaskan alur **Input Surplus (`DONATUR`) → QC 4 Kriteria (`ADMIN_FOODBANK`) → Pengajuan Klaim Multi-Batch (`MITRA_PENERIMA`) → Verifikasi → Persetujuan & Pemotongan Stok Atomik (`DISETUJUI_DISIAPKAN`) → Pengambilan (`DIAMBIL_MITRA`) atau Pembatalan dengan Restock Cerdas (`DIBATALKAN`)**, serta **Dashboard Monitoring agregasi lintas halaman**.

| Peran (`Role`) | Hak Akses Utama | Batasan Wajib di Backend (`403 Forbidden`) |
| :--- | :--- | :--- |
| **`ADMIN_FOODBANK`** | CRUD master (`KategoriPangan`, `Donatur`, `MitraPenerima`), kelola semua `BatchPangan`, isi 4 hasil **QC Kelayakan Pangan**, verifikasi/setujui/tolak/batal/konfirmasi ambil klaim, dan pantau Dashboard global. | Akses penuh operasional & QC independen. |
| **`DONATUR`** | CRUD `BatchPangan` milik `donaturId`-nya sendiri; lihat status QC & klaim yang melibatkan batch miliknya. | **Dilarang** mengakses `PUT /api/batch-pangan/:id/qc`, batch donatur lain, atau transisi status klaim. |
| **`MITRA_PENERIMA`** | Melihat katalog `BatchPangan`, membuat `KlaimPangan` multi-batch untuk `mitraPenerimaId` sendiri, melihat klaim miliknya, konfirmasi `DIAMBIL_MITRA`, atau membatalkan klaim miliknya. | **Terisolasi** pada `mitraPenerimaId` miliknya sendiri; dilarang melakukan verifikasi, persetujuan, penolakan, atau CRUD master. |

---

## 2. Pemodelan Data (10 Tabel, 3NF)

100% sinkron dengan [`../docs/erd.svg`](../docs/erd.svg) dan [`prisma/schema.prisma`](prisma/schema.prisma):
* **Induk–Detail (1:N):** `KlaimPangan` → `DetailKlaimPangan` (`@@unique([klaimId, batchId])`).
* **Many-to-Many (M:N) Murni Terpisah:** `BatchPangan` ↔ `KriteriaKelayakan` via `HasilCekKelayakanBatch` (`@@unique([batchId, kriteriaId])`) untuk 4 kriteria QC (`KEMASAN_UTUH`, `AROMA_NORMAL`, `SUHU_AMAN`, `VISUAL_LAYAK`).
* **Audit Log:** `LogDistribusiPangan` ditulis atomik dalam transaksi yang sama untuk setiap pembuatan & perubahan status klaim.

---

## 3. State Machine & 2 Transaksi Atomik (`prisma.$transaction`)

100% sinkron dengan [`../docs/state-machine.svg`](../docs/state-machine.svg) dan [`src/domain/klaim/KlaimEntity.ts`](src/domain/klaim/KlaimEntity.ts):
* **6 Status:** `DIAJUKAN`, `DIVERIFIKASI`, `DISETUJUI_DISIAPKAN`, `DIAMBIL_MITRA` *(terminal)*, `DITOLAK` *(terminal)*, `DIBATALKAN` *(terminal)*.
* **3 Aturan Bisnis Backend:**
  1. **Batasi perpindahan status & peran:** Ditegakkan di `KlaimEntity.assertTransition()` (`409` untuk transisi ilegal/terminal, `403` untuk peran/kepemilikan salah, `400` jika alasan < 5 karakter pada `TOLAK`/`BATALKAN` atau pengajuan `DARURAT` tanpa `catatanKebutuhan` min 5 karakter). Pembatalan dari `DIAJUKAN` maupun `DIVERIFIKASI` diizinkan tanpa restock dengan guard transaksi atomik.
  2. **Periksa batas dari data tersimpan:** Saat `SETUJUI_SIAPKAN`, cek `batasKonsumsi > now`, 4/4 hasil QC `LULUS`, `stokTersedia >= jumlahPorsi`, tetapkan tenggat `batasPengambilan`, serta cek **kuota harian `MitraPenerima`** memakai **porsi setara (`jumlahPorsi * porsiPerSatuan`)**. Saat `KONFIRMASI_DIAMBIL`, validasi ulang tenggat `batasPengambilan`, `batasKonsumsi > now`, dan 4/4 QC `LULUS`.
  3. **Cegah tindakan ganda / bertentangan & pelepasan no-show (`409`):** Guard `tx.klaimPangan.updateMany({ where: { id, status: expectedStatus } })` di awal `prisma.$transaction`, pemotongan/restock terurut `batchId ASC`, serta `POST /api/klaim/release-overdue` (dan sweep periodik) untuk melepas klaim lewat tenggat.
* **Transaksi Atomik #1 (`PATCH /api/klaim/:id/setujui`):** Guard `DIVERIFIKASI` → `DISETUJUI_DISIAPKAN` + validasi expiry/QC/stok semua item + potong stok + cek kuota harian + update `statusVerifikasiItem = LAYAK` + insert `LogDistribusiPangan`. Gagal 1 syarat → **rollback total**.
* **Transaksi Atomik #2 (`PATCH /api/klaim/:id/batalkan` dari `DISETUJUI_DISIAPKAN`):** Guard `DISETUJUI_DISIAPKAN` → `DIBATALKAN` (cegah *double-restock*) + **restock cerdas** (`increment` stok hanya untuk batch dengan `batasKonsumsi > now`) + insert `LogDistribusiPangan`.

---

## 4. Kontrak API REST (`http://localhost:4000/api`)

Format error standar (`errorMiddleware`): `{ "message": "...", "code": "...", "details"?: [{ "field": "...", "message": "..." }] }`.

| Kelompok | Endpoint | Akses | Catatan Utama |
| :--- | :--- | :--- | :--- |
| **Sistem** | `GET /api/health` | Publik | Status API & PostgreSQL (`200`/`503`). *(Sudah terimplementasi).* |
| **Auth** | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Publik / Login | Set `httpOnly` cookie `resq_token` (`SameSite=Lax`) + return `{ token, user }`. Middleware menerima cookie atau `Authorization: Bearer`. |
| **Dropdown** | `GET /api/options/klaim`, `GET /api/kriteria-kelayakan` | Login | Sumber tunggal seluruh dropdown frontend (nol opsi hardcode). |
| **Master** | CRUD `/api/kategori-pangan`, `/api/donatur`, `/api/mitra-penerima` | Read: Login, Write: `ADMIN_FOODBANK` | Hapus master terpakai → `409` (`FOREIGN_KEY_CONSTRAINT`). |
| **Batch & QC** | `GET/POST/PUT/DELETE /api/batch-pangan`, `PUT /api/batch-pangan/:id/qc` | Batch: `ADMIN` / `DONATUR` (milik sendiri); QC: **`ADMIN_FOODBANK` saja** | `GET` dukung `?search=`, `?kategoriId=`, `?donaturId=`, `?layakOnly=true`, `?qcStatus=`. Setiap batch memiliki `porsiPerSatuan`; `PUT /qc` upsert 4 baris M:N plus `suhuPenyimpanan`, `caraPenyimpanan`, dan `catatanQc` dalam `$transaction`. |
| **Klaim** | `GET /api/klaim`, `GET /api/klaim/:id`, `POST /api/klaim`, `POST /api/klaim/release-overdue`, `PATCH /api/klaim/:id/{verifikasi,setujui,tolak,ambil,batalkan}` | Sesuai matriks peran & isolasi kepemilikan | `GET /api/klaim` wajib dukung `search`, `status`, `prioritas`, `mitraPenerimaId`, `kategoriId`, `donaturId`, `sortBy`, `sortOrder`, `page`, `limit` → `{ data, meta }`. |
| **Dashboard** | `GET /api/dashboard/summary` | Login | Memakai filter `where` **identik** dengan `GET /api/klaim` **tanpa pagination**; memisahkan `totalPorsiDisiapkan` vs `totalPorsiDiambil`, serta menyediakan `satuanBreakdown` dan metrik `dampak` (kedaluwarsa, no-show, rata-rata waktu tunggu). |

---

## 5. Kriteria Pengujian (3 Skenario Uji Wajib)

Verifikasi akhir melalui skrip otomatis terhadap [`prisma/seed.ts`](prisma/seed.ts):
1. **Alur Berhasil:** `DONATUR` buat batch → `ADMIN` isi 4 QC `LULUS` → `MITRA` buat klaim 2 batch → `ADMIN` verifikasi & setujui (stok berkurang tepat & log tercatat) → konfirmasi `DIAMBIL_MITRA`.
2. **Positive & Negative Cases:** Rollback multi-item (`BATCH-ROLLBACK-THIN` stok 3 minta 6 → `422`, batch lain utuh), blokir `BATCH-EXPIRED-01` / `BATCH-QC-GAGAL-01` / `BATCH-BELUM-QC-01` (`422`), kuota harian `Rumah Singgah Harapan` (`20`) `REGULER` (`422`) vs `DARURAT` (`200` + `[OVERRIDE KUOTA DARURAT]`), 2 request paralel `PATCH /setujui` (`Promise.all` → satu `200` & satu `409`), restock cerdas + anti-restock ganda (`409`), dan `403` saat `DONATUR` memanggil `PUT /qc` atau `MITRA` memanggil `PATCH /setujui`.
3. **Konsistensi Dashboard Lintas Halaman:** Total gabungan semua halaman (`page=1..3`, `limit=10`) pada `GET /api/klaim` dengan filter tertentu cocok 100% dengan `GET /api/dashboard/summary` pada filter yang sama.
