import {
  HasilKelayakan,
  PrismaClient,
  PrioritasKlaim,
  Role,
  StatusKlaim,
  StatusVerifikasiItem,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const hoursFromNow = (hours: number): Date => new Date(Date.now() + hours * 60 * 60 * 1000);

async function main() {
  // Bersihkan urutan child -> parent agar seed deterministik & idempoten
  await prisma.logDistribusiPangan.deleteMany();
  await prisma.detailKlaimPangan.deleteMany();
  await prisma.klaimPangan.deleteMany();
  await prisma.hasilCekKelayakanBatch.deleteMany();
  await prisma.batchPangan.deleteMany();
  await prisma.user.deleteMany();
  await prisma.kriteriaKelayakan.deleteMany();
  await prisma.kategoriPangan.deleteMany();
  await prisma.mitraPenerima.deleteMany();
  await prisma.donatur.deleteMany();

  // 1. Master 4 Kriteria Kelayakan Pangan (QC M:N)
  const kriteriaData = [
    {
      kode: "KEMASAN_UTUH",
      nama: "Kemasan Utuh & Higienis",
      deskripsi: "Wadah/kemasan tidak sobek, bocor, menggembung, atau terkontaminasi.",
    },
    {
      kode: "AROMA_NORMAL",
      nama: "Aroma Normal (Tidak Basi)",
      deskripsi: "Tidak berbau asam menyengat, tengik, atau tanda pembusukan.",
    },
    {
      kode: "SUHU_AMAN",
      nama: "Suhu Penyimpanan Aman",
      deskripsi: "Disimpan pada suhu ruang layak atau rantai dingin sesuai jenis pangan.",
    },
    {
      kode: "VISUAL_LAYAK",
      nama: "Visual & Tekstur Layak",
      deskripsi: "Tidak berjamur, tidak berlendir, dan warna pangan masih normal.",
    },
  ];
  await prisma.kriteriaKelayakan.createMany({ data: kriteriaData });
  const kriteriaList = await prisma.kriteriaKelayakan.findMany({ orderBy: { id: "asc" } });
  const kriteriaByKode = new Map(kriteriaList.map((k) => [k.kode, k]));

  // 2. Master 4 Kategori Pangan
  const kategoriData = [
    { kode: "BAKERY", nama: "Roti & Bakery", deskripsi: "Roti tawar, pastry, kue basah, dan produk panggang." },
    { kode: "MKN_MATANG", nama: "Makanan Siap Santap", deskripsi: "Nasi kotak, lauk matang, dan hidangan prasmanan." },
    { kode: "BAHAN_SEGAR", nama: "Sayur, Buah & Bahan Segar", deskripsi: "Produk hortikultura dan bahan mentah layak olah." },
    { kode: "MINUMAN", nama: "Minuman & Susu Kemasan", deskripsi: "Susu UHT, jus kemasan, dan minuman sehat tertutup rapat." },
  ];
  await prisma.kategoriPangan.createMany({ data: kategoriData });
  const kategoriList = await prisma.kategoriPangan.findMany();
  const kategoriByKode = new Map(kategoriList.map((k) => [k.kode, k]));

  // 3. Master 3 Donatur
  const donaturBakery = await prisma.donatur.create({
    data: {
      kodeDonatur: "DNR-001",
      nama: "Bakery Nusantara Surabaya",
      jenisUsaha: "Bakery",
      alamat: "Jl. Raya Darmo No. 45, Surabaya",
      kontak: "031-5678901",
    },
  });
  const donaturHotel = await prisma.donatur.create({
    data: {
      kodeDonatur: "DNR-002",
      nama: "Hotel Majapahit Kitchen",
      jenisUsaha: "Hotel",
      alamat: "Jl. Tunjungan No. 65, Surabaya",
      kontak: "031-5454333",
    },
  });
  const donaturKatering = await prisma.donatur.create({
    data: {
      kodeDonatur: "DNR-003",
      nama: "Katering Harmoni Nusantara",
      jenisUsaha: "Katering",
      alamat: "Jl. Kertajaya Indah Timur No. 12, Surabaya",
      kontak: "031-5942210",
    },
  });

  // 4. Master 4 Mitra Penerima (termasuk Rumah Singgah kuota 20 untuk tes kuota REGULER vs DARURAT)
  const mitraPanti = await prisma.mitraPenerima.create({
    data: {
      kodeMitra: "MTR-001",
      nama: "Panti Asuhan Kasih Bunda",
      kota: "Surabaya Timur",
      jumlahPenerimaManfaat: 55,
      kuotaHarianPorsi: 60,
    },
  });
  const mitraLansia = await prisma.mitraPenerima.create({
    data: {
      kodeMitra: "MTR-002",
      nama: "Yayasan Peduli Lansia Sejahtera",
      kota: "Surabaya Pusat",
      jumlahPenerimaManfaat: 38,
      kuotaHarianPorsi: 40,
    },
  });
  const mitraSinggah = await prisma.mitraPenerima.create({
    data: {
      kodeMitra: "MTR-003",
      nama: "Rumah Singgah Harapan",
      kota: "Surabaya Utara",
      jumlahPenerimaManfaat: 18,
      kuotaHarianPorsi: 20,
    },
  });
  const mitraKomunitas = await prisma.mitraPenerima.create({
    data: {
      kodeMitra: "MTR-004",
      nama: "Komunitas Berbagi Kenjeran",
      kota: "Surabaya Timur",
      jumlahPenerimaManfaat: 45,
      kuotaHarianPorsi: 50,
    },
  });

  // 5. 4 User Demo (semua password: "password123")
  const passwordHash = await bcrypt.hash("password123", 10);

  const adminUser = await prisma.user.create({
    data: {
      nama: "Raka Pratama (Admin Food Bank)",
      email: "admin@resq.id",
      passwordHash,
      role: Role.ADMIN_FOODBANK,
    },
  });
  await prisma.user.create({
    data: {
      nama: "Sinta Dewi (Bakery Nusantara)",
      email: "donatur.bakery@resq.id",
      passwordHash,
      role: Role.DONATUR,
      donaturId: donaturBakery.id,
    },
  });
  const mitraPantiUser = await prisma.user.create({
    data: {
      nama: "Budi Santoso (Panti Kasih Bunda)",
      email: "mitra.panti@resq.id",
      passwordHash,
      role: Role.MITRA_PENERIMA,
      mitraPenerimaId: mitraPanti.id,
    },
  });
  const mitraSinggahUser = await prisma.user.create({
    data: {
      nama: "Nadia Putri (Rumah Singgah Harapan)",
      email: "mitra.singgah@resq.id",
      passwordHash,
      role: Role.MITRA_PENERIMA,
      mitraPenerimaId: mitraSinggah.id,
    },
  });

  // 6. 12 BatchPangan (timestamp dinamis relatif terhadap waktu seed dijalankan)
  const batchSpecs = [
    {
      kodeBatch: "BATCH-BKR-001",
      namaPangan: "Roti Gandum & Croissant Surplus",
      donaturId: donaturBakery.id,
      kategoriId: kategoriByKode.get("BAKERY")!.id,
      stokAwal: 50,
      stokTersedia: 38,
      stokMinimum: 10,
      satuan: "Kotak",
      porsiPerSatuan: 2,
      waktuDiterima: hoursFromNow(-2),
      batasKonsumsi: hoursFromNow(18),
      suhuPenyimpanan: 22.0,
      caraPenyimpanan: "Wadah food-grade tertutup suhu ruang sejuk",
      catatanQc: "Checklist operasional lulus; roti empuk dan kemasan tersegel baik.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-BKR-002",
      namaPangan: "Muffin Cokelat & Roti Manis (Rawan Basi)",
      donaturId: donaturBakery.id,
      kategoriId: kategoriByKode.get("BAKERY")!.id,
      stokAwal: 30,
      stokTersedia: 20,
      stokMinimum: 8,
      satuan: "Kotak",
      porsiPerSatuan: 2,
      waktuDiterima: hoursFromNow(-4),
      batasKonsumsi: hoursFromNow(2), // <= 3 jam -> peringatan rawan basi
      suhuPenyimpanan: 21.5,
      caraPenyimpanan: "Box tertutup kering (prioritas distribusi segera)",
      catatanQc: "Checklist operasional lulus saat diterima; mendekati batas konsumsi.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-MKN-001",
      namaPangan: "Nasi Kotak Ayam Bakar Prasmanan",
      donaturId: donaturHotel.id,
      kategoriId: kategoriByKode.get("MKN_MATANG")!.id,
      stokAwal: 60,
      stokTersedia: 42,
      stokMinimum: 15,
      satuan: "Porsi",
      porsiPerSatuan: 1,
      waktuDiterima: hoursFromNow(-1),
      batasKonsumsi: hoursFromNow(8),
      suhuPenyimpanan: 62.5,
      caraPenyimpanan: "Hot-holding insulated box (>60°C)",
      catatanQc: "Checklist operasional lulus; kemasan rapat dan suhu hangat terjaga.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-MKN-002",
      namaPangan: "Paket Bento Ikan Fillet (Rawan Basi)",
      donaturId: donaturKatering.id,
      kategoriId: kategoriByKode.get("MKN_MATANG")!.id,
      stokAwal: 25,
      stokTersedia: 6, // <= stokMinimum -> peringatan stok menipis
      stokMinimum: 10,
      satuan: "Porsi",
      porsiPerSatuan: 1,
      waktuDiterima: hoursFromNow(-3),
      batasKonsumsi: hoursFromNow(2.5),
      suhuPenyimpanan: 60.5,
      caraPenyimpanan: "Hot-holding insulated box",
      catatanQc: "Checklist operasional lulus; disarankan segera disalurkan.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-SGR-001",
      namaPangan: "Paket Sayur Organik & Wortel",
      donaturId: donaturHotel.id,
      kategoriId: kategoriByKode.get("BAHAN_SEGAR")!.id,
      stokAwal: 40,
      stokTersedia: 35,
      stokMinimum: 10,
      satuan: "Paket",
      porsiPerSatuan: 3,
      waktuDiterima: hoursFromNow(-5),
      batasKonsumsi: hoursFromNow(36),
      suhuPenyimpanan: 4.5,
      caraPenyimpanan: "Chiller sayuran 4–6°C",
      catatanQc: "Checklist operasional lulus; sayuran segar tanpa memar berlebih.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-SGR-002",
      namaPangan: "Buah Pisang & Apel Potong Segar",
      donaturId: donaturKatering.id,
      kategoriId: kategoriByKode.get("BAHAN_SEGAR")!.id,
      stokAwal: 35,
      stokTersedia: 8, // stok menipis
      stokMinimum: 10,
      satuan: "Paket",
      porsiPerSatuan: 2,
      waktuDiterima: hoursFromNow(-2),
      batasKonsumsi: hoursFromNow(14),
      suhuPenyimpanan: 4.0,
      caraPenyimpanan: "Chiller tertutup 3–5°C",
      catatanQc: "Checklist operasional lulus; kemasan kedap udara utuh.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-MNM-001",
      namaPangan: "Susu UHT 250ml Kemasan Sehat",
      donaturId: donaturHotel.id,
      kategoriId: kategoriByKode.get("MINUMAN")!.id,
      stokAwal: 80,
      stokTersedia: 64,
      stokMinimum: 20,
      satuan: "Kotak",
      porsiPerSatuan: 1,
      waktuDiterima: hoursFromNow(-6),
      batasKonsumsi: hoursFromNow(48),
      suhuPenyimpanan: 20.0,
      caraPenyimpanan: "Rak kering terlindung sinar matahari (<25°C)",
      catatanQc: "Checklist operasional lulus; kemasan UHT tidak mengembung.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-MNM-002",
      namaPangan: "Jus Jeruk Kemasan Dingin",
      donaturId: donaturKatering.id,
      kategoriId: kategoriByKode.get("MINUMAN")!.id,
      stokAwal: 45,
      stokTersedia: 30,
      stokMinimum: 10,
      satuan: "Botol",
      porsiPerSatuan: 1,
      waktuDiterima: hoursFromNow(-2),
      batasKonsumsi: hoursFromNow(24),
      suhuPenyimpanan: 3.8,
      caraPenyimpanan: "Chiller minuman 2–4°C",
      catatanQc: "Checklist operasional lulus; segel botol tertutup rapat.",
      qc: "ALL_LULUS" as const,
    },
    // Batch khusus untuk skenario negative cases
    {
      kodeBatch: "BATCH-ROLLBACK-THIN",
      namaPangan: "Roti Sobek Keju (Stok Uji Rollback)",
      donaturId: donaturBakery.id,
      kategoriId: kategoriByKode.get("BAKERY")!.id,
      stokAwal: 10,
      stokTersedia: 3, // sengaja tipis untuk uji rollback multi-item
      stokMinimum: 5,
      satuan: "Kotak",
      porsiPerSatuan: 2,
      waktuDiterima: hoursFromNow(-1),
      batasKonsumsi: hoursFromNow(12),
      suhuPenyimpanan: 22.0,
      caraPenyimpanan: "Box bakery tertutup suhu ruang sejuk",
      catatanQc: "Checklist operasional lulus; stok tersisa tipis.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-EXPIRED-01",
      namaPangan: "Nasi Kuning Pagi (Uji Kedaluwarsa)",
      donaturId: donaturKatering.id,
      kategoriId: kategoriByKode.get("MKN_MATANG")!.id,
      stokAwal: 20,
      stokTersedia: 15,
      stokMinimum: 5,
      satuan: "Porsi",
      porsiPerSatuan: 1,
      waktuDiterima: hoursFromNow(-10),
      batasKonsumsi: hoursFromNow(-3), // sudah lewat batas konsumsi
      suhuPenyimpanan: 27.0,
      caraPenyimpanan: "Suhu ruang (telah melewati batas konsumsi)",
      catatanQc: "Checklist awal lulus saat diterima, kini melewati batas konsumsi.",
      qc: "ALL_LULUS" as const,
    },
    {
      kodeBatch: "BATCH-QC-GAGAL-01",
      namaPangan: "Sup Krim Jamur (Uji Gagal QC Aroma)",
      donaturId: donaturHotel.id,
      kategoriId: kategoriByKode.get("MKN_MATANG")!.id,
      stokAwal: 20,
      stokTersedia: 20,
      stokMinimum: 5,
      satuan: "Porsi",
      porsiPerSatuan: 1,
      waktuDiterima: hoursFromNow(-2),
      batasKonsumsi: hoursFromNow(12),
      suhuPenyimpanan: 15.2,
      caraPenyimpanan: "Suhu ruang tidak terisolasi dingin/panas",
      catatanQc: "Aroma mulai asam saat pemeriksaan; dinyatakan gagal QC operasional.",
      qc: "AROMA_GAGAL" as const,
    },
    {
      kodeBatch: "BATCH-BELUM-QC-01",
      namaPangan: "Donat Gula Donatur (Menunggu QC Admin)",
      donaturId: donaturBakery.id,
      kategoriId: kategoriByKode.get("BAKERY")!.id,
      stokAwal: 25,
      stokTersedia: 25,
      stokMinimum: 5,
      satuan: "Kotak",
      porsiPerSatuan: 2,
      waktuDiterima: hoursFromNow(-0.5),
      batasKonsumsi: hoursFromNow(16),
      suhuPenyimpanan: null,
      caraPenyimpanan: null,
      catatanQc: null,
      qc: "NONE" as const,
    },
  ];

  const batchesByKode = new Map<string, { id: number; kodeBatch: string }>();

  for (const spec of batchSpecs) {
    const { qc, ...batchFields } = spec;
    const batch = await prisma.batchPangan.create({ data: batchFields });
    batchesByKode.set(batch.kodeBatch, { id: batch.id, kodeBatch: batch.kodeBatch });

    if (qc === "ALL_LULUS") {
      await prisma.hasilCekKelayakanBatch.createMany({
        data: kriteriaList.map((k) => ({
          batchId: batch.id,
          kriteriaId: k.id,
          hasil: HasilKelayakan.LULUS,
          diperiksaOlehId: adminUser.id,
          diperiksaPada: hoursFromNow(-1),
        })),
      });
    } else if (qc === "AROMA_GAGAL") {
      await prisma.hasilCekKelayakanBatch.createMany({
        data: kriteriaList.map((k) => ({
          batchId: batch.id,
          kriteriaId: k.id,
          hasil:
            k.id === kriteriaByKode.get("AROMA_NORMAL")!.id
              ? HasilKelayakan.GAGAL
              : HasilKelayakan.LULUS,
          diperiksaOlehId: adminUser.id,
          diperiksaPada: hoursFromNow(-1),
        })),
      });
    }
  }

  // 7. 24 KlaimPangan lintas 6 status & 2 prioritas (3 halaman penuh pada limit=10)
  const healthyBatchCodes = [
    "BATCH-BKR-001",
    "BATCH-BKR-002",
    "BATCH-MKN-001",
    "BATCH-MKN-002",
    "BATCH-SGR-001",
    "BATCH-SGR-002",
    "BATCH-MNM-001",
    "BATCH-MNM-002",
  ];
  const mitras = [mitraPanti, mitraLansia, mitraSinggah, mitraKomunitas];
  const statusesCycle: StatusKlaim[] = [
    StatusKlaim.DIAJUKAN,
    StatusKlaim.DIVERIFIKASI,
    StatusKlaim.DISETUJUI_DISIAPKAN,
    StatusKlaim.DIAMBIL_MITRA,
    StatusKlaim.DITOLAK,
    StatusKlaim.DIBATALKAN,
  ];

  for (let i = 1; i <= 24; i++) {
    const status = statusesCycle[(i - 1) % statusesCycle.length];
    const mitra = mitras[(i - 1) % mitras.length];
    const prioritas = i % 4 === 0 ? PrioritasKlaim.DARURAT : PrioritasKlaim.REGULER;
    const pemohon =
      mitra.id === mitraPanti.id
        ? mitraPantiUser
        : mitra.id === mitraSinggah.id
          ? mitraSinggahUser
          : adminUser;

    // Gunakan tanggal kemarin untuk klaim historis agar kuota hari ini tidak penuh sejak awal
    const createdAt = hoursFromNow(-(30 + (25 - i)));
    const isApproved =
      status === StatusKlaim.DISETUJUI_DISIAPKAN || status === StatusKlaim.DIAMBIL_MITRA;
    const disetujuiPada = isApproved ? hoursFromNow(-(28 + (25 - i))) : null;
    const batasPengambilan =
      status === StatusKlaim.DISETUJUI_DISIAPKAN
        ? i === 21
          ? hoursFromNow(-1) // 1 klaim disiapkan melewati tenggat untuk demo pemantauan no-show
          : hoursFromNow(3)
        : status === StatusKlaim.DIAMBIL_MITRA
          ? hoursFromNow(-(25 + (25 - i)))
          : null;
    const diambilPada =
      status === StatusKlaim.DIAMBIL_MITRA ? hoursFromNow(-(26 + (25 - i))) : null;
    const batch1 = batchesByKode.get(healthyBatchCodes[(i - 1) % healthyBatchCodes.length])!;
    const batch2 = batchesByKode.get(healthyBatchCodes[i % healthyBatchCodes.length])!;
    const qty1 = 2 + (i % 4);
    const qty2 = 1 + (i % 3);

    const statusVerifikasiItem =
      isApproved
        ? StatusVerifikasiItem.LAYAK
        : status === StatusKlaim.DITOLAK
          ? StatusVerifikasiItem.TIDAK_LAYAK
          : StatusVerifikasiItem.MENUNGGU;

    const nomorKlaim = `KLM-2026-${String(i).padStart(4, "0")}`;

    const klaim = await prisma.klaimPangan.create({
      data: {
        nomorKlaim,
        mitraPenerimaId: mitra.id,
        pemohonId: pemohon.id,
        prioritas,
        status,
        catatanKebutuhan:
          prioritas === PrioritasKlaim.DARURAT
            ? `Kebutuhan mendesak makan malam untuk ${mitra.nama}`
            : `Distribusi rutin pangan untuk ${mitra.nama}`,
        alasanPenolakan:
          status === StatusKlaim.DITOLAK
            ? "Batch yang diajukan tidak sesuai kebutuhan penyimpanan mitra."
            : status === StatusKlaim.DIBATALKAN
              ? "Jadwal penjemputan mitra dibatalkan."
              : null,
        disetujuiPada,
        batasPengambilan,
        diambilPada,
        createdAt,
        details: {
          create: [
            { batchId: batch1.id, jumlahPorsi: qty1, statusVerifikasiItem },
            { batchId: batch2.id, jumlahPorsi: qty2, statusVerifikasiItem },
          ],
        },
      },
    });

    await prisma.logDistribusiPangan.create({
      data: {
        klaimId: klaim.id,
        aktorId: pemohon.id,
        aksi: "BUAT_KLAIM",
        statusSebelum: null,
        statusSesudah: StatusKlaim.DIAJUKAN,
        ringkasanPerubahan: `Klaim ${nomorKlaim} dibuat (${qty1 + qty2} porsi, prioritas ${prioritas}).`,
        createdAt,
      },
    });

    if (status !== StatusKlaim.DIAJUKAN) {
      await prisma.logDistribusiPangan.create({
        data: {
          klaimId: klaim.id,
          aktorId: adminUser.id,
          aksi:
            status === StatusKlaim.DIVERIFIKASI
              ? "MULAI_VERIFIKASI"
              : status === StatusKlaim.DISETUJUI_DISIAPKAN
                ? "SETUJUI_SIAPKAN"
                : status === StatusKlaim.DIAMBIL_MITRA
                  ? "KONFIRMASI_DIAMBIL"
                  : status === StatusKlaim.DITOLAK
                    ? "TOLAK_KLAIM"
                    : "BATALKAN_KLAIM",
          statusSebelum:
            status === StatusKlaim.DIAMBIL_MITRA
              ? StatusKlaim.DISETUJUI_DISIAPKAN
              : status === StatusKlaim.DISETUJUI_DISIAPKAN
                ? StatusKlaim.DIVERIFIKASI
                : StatusKlaim.DIAJUKAN,
          statusSesudah: status,
          ringkasanPerubahan: `Status klaim ${nomorKlaim} diperbarui menjadi ${status}.`,
          createdAt: hoursFromNow(-(20 + (25 - i))),
        },
      });
    }
  }

  console.log("Seed ResQ selesai:", {
    kriteriaKelayakan: kriteriaList.length,
    kategoriPangan: kategoriList.length,
    donatur: 3,
    mitraPenerima: 4,
    users: 4,
    batchPangan: batchSpecs.length,
    klaimPangan: 24,
  });
}

main()
  .catch((error) => {
    console.error("Seed ResQ gagal:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
