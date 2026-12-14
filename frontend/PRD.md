# PRD — ResQ Frontend (`ResQ/frontend`)

**Produk:** ResQ — Sistem Penyelamatan, Uji Kelayakan & Penyaluran Surplus Pangan (*Community Food Bank*)  
**Monorepo Root:** [`../PRD.md`](../PRD.md) · **Backend:** [`../backend/PRD.md`](../backend/PRD.md)  
**Stack Frontend:** Bun · Next.js 15 (App Router + SSR) · React 19 · TypeScript (`strict: true`) · Tailwind CSS v4 · Recharts 3 · Lucide Icons · Fetch API · **Strict Clean Architecture**

---

## 1. Tujuan & Aturan Produk Wajib

Menyediakan antarmuka web terintegrasi untuk 3 peran **ResQ** (`ADMIN_FOODBANK`, `DONATUR`, `MITRA_PENERIMA`) yang mengakses REST API `ResQ/backend` (`http://localhost:4000/api`) menggunakan **Fetch API** dan sesi **`httpOnly` cookie (`resq_token`)** (`credentials: "include"` pada Client Component & penerusan cookie lewat `next/headers` pada Server Component).

1. **Nol dropdown hardcode:** Seluruh pilihan status, prioritas, hasil QC, satuan, kategori pangan, donatur, mitra penerima, kriteria kelayakan, dan batch pangan wajib diambil dari endpoint backend (`/api/options/klaim`, `/api/kriteria-kelayakan`, `/api/kategori-pangan`, `/api/donatur`, `/api/mitra-penerima`, `/api/batch-pangan`).
2. **Tiga kondisi UI wajib pada setiap halaman data:** `LoadingState`, `EmptyState`, dan `AlertBanner` (menampilkan `message`, `code`, serta `details` validasi per field dari `DomainError`, terutama saat `409 Conflict` & `422 Unprocessable Entity`).
3. **Dashboard monitoring auto-update & konsisten lintas halaman:** Dihitung di backend (`GET /api/dashboard/summary`, bukan dari data halaman 1 pagination) dan diperbarui otomatis tiap **10 detik** (`useEffect` + `setInterval` + cleanup `clearInterval`).

---

## 2. Peta Rute Next.js App Router & Akses Peran

| Rute | Tipe Komponen | Akses Peran | Fungsi Utama |
| :--- | :--- | :--- | :--- |
| `/` | Server Component (SSR) | Publik / Semua | Ringkasan platform ResQ & status koneksi live ke `/api/health` melalui `createServerContainer()`. *(Sudah terimplementasi).* |
| `/login` | Client Component | Publik | Form login email/password + **3 tombol quick-fill demo** (`Admin`, `Donatur Bakery`, `Mitra Panti` / `Rumah Singgah Kuota 20`). |
| `/dashboard` | Server shell + Client Dashboard (`useEffect` polling) | Semua peran login | KPI total klaim & porsi terselamatkan lintas halaman, **Recharts BarChart** (stok layak per kategori), **Recharts Pie/BarChart** (distribusi 6 status), panel peringatan batch (**rawan basi `<= 3 jam`**, stok kritis, belum QC, gagal QC, kedaluwarsa), filter bar sinkron + link *"Lihat di Daftar Terfilter"*, feed 8 log terbaru, timestamp `Terakhir diperbarui`, dan tombol Pause/Refresh. |
| `/klaim` | Client List (sinkron URL `searchParams`) | Semua peran login | **Daftar utama:** pencarian (`search`), multi-filter (`status`, `prioritas`, `mitraPenerimaId`, `kategoriId`, `donaturId`), sort (`sortBy`, `sortOrder`), dan pagination (`page`, `limit=10`). |
| `/klaim/baru` | Client Form | `MITRA_PENERIMA`, `ADMIN_FOODBANK` | Form pengajuan klaim multi-batch dinamis (`DetailKlaimPangan`), pilih prioritas (`REGULER`/`DARURAT`), dropdown batch dari API beserta sisa porsi, sisa jam konsumsi, & status QC. |
| `/klaim/[id]` | Server/Client Detail (URL param `[id]`) | Semua peran login (sesuai kepemilikan) | Detail klaim, status pemakaian kuota harian mitra hari ini, tabel detail batch + badge kelayakan, tombol aksi sesuai [`../docs/state-machine.svg`](../docs/state-machine.svg) & peran, modal alasan untuk `TOLAK`/`BATALKAN`, banner error API (`409`/`422`), dan timeline `LogDistribusiPangan`. |
| `/batch-pangan` | Client Catalog + CRUD Modal/Form | Semua peran login | Katalog `BatchPangan` + filter. `DONATUR` kelola batch miliknya (tanpa akses QC); `ADMIN_FOODBANK` kelola semua batch + form **QC 4 Kriteria M:N** dari `/api/kriteria-kelayakan`; `MITRA_PENERIMA` read-only. |
| `/master/kategori`, `/master/donatur`, `/master/mitra` | Client CRUD | `ADMIN_FOODBANK` | CRUD master data & pengaturan `kuotaHarianPorsi`. |

---

## 3. Matriks Tombol Aksi UI Berdasarkan Status (`docs/state-machine.svg`)

| Status Klaim | `ADMIN_FOODBANK` | `MITRA_PENERIMA` (Pemilik) | `DONATUR` |
| :--- | :--- | :--- | :--- |
| `DIAJUKAN` | **Mulai Verifikasi**, **Tolak** *(alasan wajib)*, **Batalkan** *(alasan wajib)* | **Batalkan** *(alasan wajib, tanpa restock)* | *(Read-only)* |
| `DIVERIFIKASI` | **Setujui & Siapkan** *(Atomik #1)*, **Tolak Tidak Layak** *(alasan wajib)*, **Batalkan** *(alasan wajib)* | **Batalkan** *(alasan wajib, tanpa restock)* | *(Read-only)* |
| `DISETUJUI_DISIAPKAN` | **Konfirmasi Diambil** *(re-cek QC/expiry/tenggat)*, **Batalkan & Restock** *(Atomik #2)* | **Konfirmasi Diambil** *(re-cek QC/expiry/tenggat)*, **Batalkan & Restock** *(alasan wajib)* | *(Read-only)* |
| `DIAMBIL_MITRA` / `DITOLAK` / `DIBATALKAN` | *(Final)* | *(Final)* | *(Read-only)* |

---

## 4. Checklist 3 Skenario Uji UI
1. **Alur Berhasil:** `DONATUR` input batch → `ADMIN` isi 4 QC `LULUS` → `MITRA` buat klaim multi-batch di `/klaim/baru` → `ADMIN` proses `Verifikasi` → `Setujui & Siapkan` → `Konfirmasi Diambil` di `/klaim/[id]`.
2. **Positive & Negative Cases:** Rollback `BATCH-ROLLBACK-THIN`, tolak `BATCH-EXPIRED-01` / `BATCH-QC-GAGAL-01` / `BATCH-BELUM-QC-01`, kuota `Rumah Singgah Harapan` (`REGULER` `422` vs `DARURAT` `200` + log `[OVERRIDE KUOTA DARURAT]`), serta `Batalkan & Restock` (`DISETUJUI_DISIAPKAN` → `DIBATALKAN`).
3. **Dashboard Auto-Update & Lintas Halaman:** Uji 2 tab berdampingan (`/dashboard` vs `/klaim/[id]`, update otomatis ≤10 detik tanpa reload) dan pastikan angka total terfilter di `/dashboard` cocok 100% dengan gabungan seluruh 3 halaman di `/klaim`.
