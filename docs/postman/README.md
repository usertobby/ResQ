# Pengujian API ResQ di Postman

Impor `ResQ.postman_collection.json` melalui **Import** di Postman. Koleksi ini menggunakan Collection Runner dan berisi assertion pada setiap request. Semua folder harus dijalankan berurutan dari `01` sampai `05` karena token, ID, revisi QC, dan stok disimpan dan digunakan kembali sebagai collection variables.

## Persiapan

1. Siapkan **database PostgreSQL terpisah khusus pengujian** dan arahkan `DATABASE_URL` backend ke database tersebut. Jangan gunakan database produksi atau database berisi data yang ingin dipertahankan: seed menghapus data yang ada, sedangkan folder 03–05 membuat, mengubah, dan menghapus data. `release-overdue` juga dapat membatalkan semua klaim yang lewat tenggat, bukan hanya klaim buatan pengujian.
2. Dari `backend/`, jalankan migrasi `bunx prisma migrate deploy`, kemudian `bun run db:seed` dan `bun run dev`. Pastikan setiap perintah menggunakan `DATABASE_URL` database uji. Seed membuat akun demo dengan password `password123`.
3. Dalam tab **Variables** koleksi, pastikan `base_url` sesuai server, default `http://localhost:4000/api`, dan `password_demo` sesuai akun seed. Jangan simpan kredensial asli di koleksi yang dibagikan.
4. Pilih **Run collection**, pilih semua request, lalu jalankan **satu iterasi secara berurutan**. Lihat hasil tab **Test Results**. Jalankan folder 01 dan 02 terlebih dahulu jika ingin menjalankan folder tertentu; folder 05 juga memerlukan folder 04. Jika alur berhenti, ulangi dari awal menggunakan database uji yang di-seed ulang agar asumsi stok tetap berlaku.

Setiap request mengirim Bearer token dan cookie eksplisit yang sesuai dengan perannya; request tanpa login mengirim cookie kosong. Hal ini penting karena backend mendahulukan cookie `resq_token` daripada header Authorization, dan Newman dapat mengabaikan pengaturan penonaktifan cookie jar. Jika menjalankan request secara manual, gunakan kedua header dari koleksi agar perannya tidak tertukar. `logout` membersihkan cookie, tetapi tidak mencabut Bearer token yang sudah diterbitkan.

## Cakupan

| Folder | Skenario utama |
| --- | --- |
| 01 | Health, login gagal, login empat akun demo, profil tiga peran, logout dan akses tanpa login. |
| 02 | Options, empat kriteria QC, daftar dan detail master, katalog dan isolasi donatur, filter klaim, konsistensi total dashboard, serta filter tidak valid. |
| 03 | Penolakan CRUD oleh mitra dan buat, baca, ubah, hapus untuk ketiga master. |
| 04 | Pembuatan batch, pembatasan peran, QC tanpa revisi / tidak lengkap, QC lulus, perubahan batch, konflik revisi lama, dan QC ulang. |
| 05 | Validasi klaim, isolasi mitra, otorisasi, urutan transisi, persetujuan dan stok, pengambilan, pembatalan dan restock, penolakan, audit log, dan pelepasan no-show. |

Koleksi sengaja mengandalkan data seed: empat akun demo, empat kriteria QC, dan kategori tersedia. ID master dan kriteria diperoleh dari respons; ID batch/klaim uji dibuat secara dinamis. Kode batch dan master memakai timestamp, tetapi data klaim dan batch uji tetap tertinggal setelah pengujian.

## Skenario lanjutan

Koleksi ini tidak mensimulasikan request paralel atau memanipulasi waktu. Untuk rollback multi-batch, stok kurang, batch kedaluwarsa/gagal QC, kuota reguler dan darurat, race condition, no-show lewat tenggat, dan perbandingan dashboard seluruh halaman, jalankan `bun run test:scenarios` dari `backend/` dengan database uji terpisah. Skrip tersebut juga melakukan reset/seed dan mengubah data; baca keterangannya di README utama sebelum menjalankan. Untuk pemeriksaan manual, lihat body respons dan `code` error selain status HTTP yang diuji koleksi.
