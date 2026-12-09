# PRD — **ResQ** (Monorepo Overview)

**Produk:** ResQ — Sistem Penyelamatan, Uji Kelayakan & Penyaluran Surplus Pangan (*Community Food Bank*)  
**Mata Kuliah:** Pemrograman Web (`ET234305` | Semester 3 | Departemen Teknologi Informasi ITS)  
**Struktur:** Monorepo (`backend/` + `frontend/` + `docker-compose.yml`) dengan **Strict Clean Architecture**

---

## 1. Ringkasan Produk & Aktor

**ResQ** menyelesaikan satu proses bisnis penyelamatan surplus pangan (*food rescue*) secara *end-to-end* untuk mengatasi klaim ganda, risiko pangan basi/tidak layak konsumsi, ketimpangan kuota harian antar-penerima, serta ketiadaan audit trail dan monitoring stok kritis.

| Peran (`Role`) | Tanggung Jawab Utama | Batasan Keamanan (`403 Forbidden`) |
| :--- | :--- | :--- |
| **`DONATUR`** | Input & kelola `BatchPangan` surplus milik usahanya sendiri; pantau status QC & porsi terselamatkan. | Dilarang mengisi/mengubah QC pangan sendiri; dilarang mengubah status klaim. |
| **`ADMIN_FOODBANK`** | Kelola master (`KategoriPangan`, `Donatur`, `MitraPenerima`), isi 4 hasil **QC Kelayakan Pangan**, verifikasi/setujui/tolak klaim, dan pantau Dashboard global. | Akses penuh operasional & QC independen. |
| **`MITRA_PENERIMA`** | Melihat katalog batch layak, mengajukan `KlaimPangan` multi-batch (`REGULER`/`DARURAT`), konfirmasi diambil, atau membatalkan sebelum diambil. | Terisolasi ke `mitraPenerimaId` miliknya sendiri; dilarang melakukan verifikasi/persetujuan atau CRUD master. |

---

## 2. Diagram Referensi Utama

* **ERD 10 Tabel (3NF):** [`docs/erd.svg`](docs/erd.svg) — mencakup relasi **Induk–Detail** (`KlaimPangan` → `DetailKlaimPangan`), relasi **Many-to-Many (M:N) murni** (`BatchPangan` ↔ `KriteriaKelayakan` via `HasilCekKelayakanBatch`), dan tabel audit `LogDistribusiPangan`.
* **State Machine 6 Status:** [`docs/state-machine.svg`](docs/state-machine.svg) — 6 status (`DIAJUKAN`, `DIVERIFIKASI`, `DISETUJUI_DISIAPKAN`, `DIAMBIL_MITRA`, `DITOLAK`, `DIBATALKAN`), 2 percabangan, serta 2 transaksi atomik (`SETUJUI_SIAPKAN` & `BATALKAN_RESTOCK` cerdas).

---

## 3. Spesifikasi Detail per Aplikasi
* **Backend REST API, Skema Prisma, Transaksi Atomik & 3 Skenario Uji:** [`backend/PRD.md`](backend/PRD.md)
* **Frontend Next.js App Router, Matriks UI 3 Peran & Dashboard Recharts:** [`frontend/PRD.md`](frontend/PRD.md)
