# Handoff ResQ

## Acuan

- Baseline awal `main` di `0301ed7`. API baru memasang `GET /api/health`. Skema Prisma, migrasi awal, seed, dan FSM klaim sudah tersedia.
- Demo localhost pada Selasa, 15 Desember 2026 pukul 08.00–09.00 WIB di TW 2, Lab 904. Next.js App Router dan monorepo diperbolehkan.
- Rujukan implementasi ada di `AGENTS.md`, `backend/AGENTS.md`, dan `backend/PRD.md`. Brief final project ada di direktori induk.

## Pekerjaan Satyzfying

| Issue | Hasil yang dibutuhkan |
| --- | --- |
| [#2](https://github.com/usertobby/ResQ/issues/2) | Opsi dropdown dan daftar empat kriteria QC dari database. |
| [#3](https://github.com/usertobby/ResQ/issues/3) | CRUD kategori dengan validasi dan penanganan konflik relasi. |
| [#4](https://github.com/usertobby/ResQ/issues/4) | CRUD donatur dan mitra, termasuk kuota dan jumlah penerima manfaat. |
| [#5](https://github.com/usertobby/ResQ/issues/5) | CRUD batch, isolasi kepemilikan, dan filter katalog berdasarkan kelayakan. |
| [#6](https://github.com/usertobby/ResQ/issues/6) | Upsert atomik empat hasil QC oleh admin. |

Endpoint memakai middleware JWT yang sudah tersedia. Login dan penerbitan token ditangani di [#1](https://github.com/usertobby/ResQ/issues/1). Sinkronkan kontrak respons dengan frontend [#13](https://github.com/usertobby/ResQ/issues/13)–[#16](https://github.com/usertobby/ResQ/issues/16) dan aturan QC dengan persetujuan klaim [#9](https://github.com/usertobby/ResQ/issues/9).

## Kontrak API yang diimplementasikan

- Semua endpoint #2–#6 memerlukan sesi. GET master tersedia bagi seluruh peran login. Mutasi master dan QC khusus `ADMIN_FOODBANK`.
- Endpoint list mengembalikan array JSON langsung. Detail, POST (`201`), dan PUT (`200`) mengembalikan objek. DELETE yang berhasil mengembalikan `204`.
- `GET /api/options/klaim` mengembalikan `status`, `prioritas`, `hasilQc`, `qcFilterOptions`, `satuan`, dan `sortOptions` sebagai array `{ value, label }`. Form pemeriksaan memakai `hasilQc` (`LULUS`, `GAGAL`). Katalog memakai `qcFilterOptions` yang juga berisi `BELUM` dengan label **Belum diperiksa**. Untuk #7, nilai sort yang diusulkan adalah `createdAt`, `nomorKlaim`, `status`, dan `prioritas`. Satuan mengikuti seed, yaitu `Porsi`, `Kotak`, `Paket`, dan `Botol`.
- `GET /api/batch-pangan` menerima `search`, `kategoriId`, `donaturId`, `layakOnly`, dan `qcStatus=LULUS|GAGAL|BELUM`. Batch menyertakan `donatur`, `kategori`, `hasilQc`, `qcRevision`, `qcStatus`, `isExpired`, `isRawanBasi`, `isQcLolos`, dan `isLayakKlaim`. UI dapat menampilkan status `BELUM_QC` dan mengirim nilai filter `BELUM`.
- POST dan PUT batch menerima `kodeBatch`, `namaPangan`, `donaturId` (dari sesi untuk donatur, wajib di body untuk admin), `kategoriId`, `stokAwal`, `stokMinimum`, `satuan`, `batasKonsumsi`, serta `waktuDiterima` opsional. Waktu dikirim sebagai ISO 8601 dengan zona waktu.
- `PUT /api/batch-pangan/:id/qc` menerima array empat objek `{ kriteriaId, hasil }` dengan header wajib `X-QC-Revision` berisi revisi dari detail batch yang diperiksa. Header yang hilang menghasilkan `428 QC_REVISION_REQUIRED`. Nilai revisi yang tidak valid, kriteria kurang, atau kriteria duplikat menghasilkan `400 VALIDATION_ERROR`. Revisi lama menghasilkan `409 QC_REVISION_MISMATCH`. ID kriteria yang tidak ada menghasilkan `404 QC_CRITERIA_NOT_FOUND`.
- Body JSON yang rusak menghasilkan `400 INVALID_JSON`. Kesalahan field pada JSON yang berhasil dibaca tetap memakai `400 VALIDATION_ERROR`.

## Keputusan implementasi dan pekerjaan tim berikutnya

- Katalog mitra dibatasi ke batch layak, termasuk bila filter `layakOnly` dihilangkan atau bernilai `false`. Donatur hanya bisa membaca dan mengelola batch miliknya.
- Stok tersedia batch baru mengikuti stok awal. Ketika stok awal batch tanpa klaim dikoreksi, stok tersedia berubah sebesar selisihnya. Update dan delete batch yang sudah menjadi detail klaim menghasilkan `409 BATCH_IN_USE`.
- Perubahan kode batch, nama pangan, donatur, kategori, satuan, waktu diterima, batas konsumsi, atau penambahan stok awal menghapus hasil QC dan menaikkan revisi dalam transaksi update yang sama. Pengurangan stok awal, perubahan ambang stok, dan penyimpanan ulang nilai yang sama mempertahankan hasil QC dan revisinya.
- Modal #16 mengirim nilai `qcRevision` dari batch saat form dibuka. Saat menerima `409 QC_REVISION_MISMATCH`, muat ulang detail dan minta admin memeriksa ulang sebelum menyimpan. Transaksi persetujuan #9 perlu mengambil kunci baris batch dalam urutan `batchId ASC` sebelum membaca QC agar pembacaan konsisten saat QC berjalan bersamaan.
- Jalankan migrasi `20261210140000_add_batch_qc_revision` sebelum backend baru dipakai. Batch yang sudah ada mendapat revisi `0` dan hasil QC tersimpan tetap tersedia. Saat modal #16 diintegrasikan, header revisi wajib sudah dikirim.
- Login browser mengikuti penyelesaian #1. Pengujian HTTP menerbitkan JWT untuk akun seed melalui layanan token yang sudah tersedia.

## Verifikasi

- Bun `1.4.5` berhasil memasang dependensi backend dan frontend dengan kedua lockfile terkunci. Bun `1.3.14` gagal membaca format lockfile tersebut.
- `bun run typecheck`, `bun run test` (30 unit test), dan `bun run build` lulus.
- Migrasi pada PostgreSQL 18 sementara mempertahankan empat hasil QC yang dibuat sebelum kolom revisi ditambahkan dan mengisi revisi `0`. Seed berhasil setelah migrasi.
- Sebanyak 146 permintaan HTTP lulus. Pengujian mencakup akses per peran, konflik relasi, seluruh perubahan yang memicu QC ulang, pengurangan stok, filter `BELUM`, penolakan revisi lama, rollback edit yang gagal, edit dan QC yang bersamaan, serta respons JSON rusak.
