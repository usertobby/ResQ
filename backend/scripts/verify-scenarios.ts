import { resolve } from "node:path";
import type { Server } from "node:http";
import { createApp } from "../src/app";
import { createContainer } from "../src/composition/container";
import { STATUS_KLAIM, type StatusKlaim } from "../src/domain/klaim/KlaimStateMachine";

const PASSWORD = "password123";

interface ErrorPayload {
  message: string;
  code?: string;
}

interface LoginResponse {
  token: string;
}

interface BatchResponse {
  id: number;
  kodeBatch: string;
  stokAwal: number;
  stokTersedia: number;
  qcRevision: number;
}

interface ClaimDetailResponse {
  id: number;
  nomorKlaim: string;
  status: StatusKlaim;
  prioritas: "REGULER" | "DARURAT";
  batasPengambilan: string | null;
  details: Array<{
    batchId: number;
    jumlahPorsi: number;
    statusVerifikasiItem: string;
    batch: { kodeBatch: string; stokTersedia: number; porsiPerSatuan: number };
  }>;
  logs: Array<{ aksi: string; ringkasanPerubahan: string }>;
}

interface ClaimListResponse {
  data: ClaimDetailResponse[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface DashboardResponse {
  totalKlaim: number;
  totalPorsiDiminta: number;
  totalPorsiDisiapkan: number;
  totalPorsiDiambil: number;
  byStatus: Array<{ status: StatusKlaim; count: number }>;
  byPrioritas: Array<{ prioritas: "REGULER" | "DARURAT"; count: number }>;
  satuanBreakdown: unknown[];
  dampak: {
    porsiKedaluwarsaStok: number;
    porsiGagalQc: number;
    klaimMenungguAmbil: number;
    klaimLewatTenggat: number;
    porsiLewatTenggat: number;
    klaimNoShow: number;
    rataRataJamTungguPersetujuan: number | null;
    rataRataJamTungguPengambilan: number | null;
    rasioPenyaluranPersen: number | null;
  };
  peringatanBatch: Record<string, unknown[]>;
  recentLogs: unknown[];
  generatedAt: string;
}

const checks: string[] = [];
let checkCount = 0;

function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
  checkCount += 1;
}

function equal(actual: unknown, expected: unknown, message: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${message}\n  diharapkan: ${JSON.stringify(expected)}\n  diterima  : ${JSON.stringify(actual)}`);
  }
  checkCount += 1;
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

async function main() {
  const backendRoot = resolve(import.meta.dir, "..");
  console.log("[verify] menyiapkan ulang database dari seed...");
  const seeded = Bun.spawnSync({
    cmd: ["bun", "prisma/seed.ts"],
    cwd: backendRoot,
    env: process.env,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (seeded.exitCode !== 0) {
    throw new Error("Seed database gagal dijalankan.");
  }

  const container = createContainer();
  const prisma = container.prismaClient;
  const app = createApp(container);
  let server: Server | undefined;

  try {
    server = app.listen(0, "127.0.0.1");
    await new Promise<void>((resolveListening, reject) => {
      server!.once("listening", resolveListening);
      server!.once("error", reject);
    });
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Port server uji tidak valid.");
    const baseUrl = `http://127.0.0.1:${address.port}/api`;

    async function request<T>(
      path: string,
      options: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> } = {},
    ): Promise<{ status: number; body: T }> {
      const response = await fetch(`${baseUrl}${path}`, {
        method: options.method ?? "GET",
        headers: {
          ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
          ...options.headers,
        },
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
      const text = await response.text();
      return {
        status: response.status,
        body: (text ? JSON.parse(text) : null) as T,
      };
    }

    async function login(email: string): Promise<string> {
      const response = await request<LoginResponse>("/auth/login", {
        method: "POST",
        body: { email, password: PASSWORD },
      });
      check(response.status === 200, `Login ${email} gagal (${response.status}).`);
      return response.body.token;
    }

    async function claimDetail(id: number, token: string): Promise<ClaimDetailResponse> {
      const response = await request<ClaimDetailResponse>(`/klaim/${id}`, { token });
      check(response.status === 200, `Detail klaim #${id} gagal (${response.status}).`);
      return response.body;
    }

    async function createClaim(
      token: string,
      items: Array<{ batchId: number; jumlahPorsi: number }>,
      prioritas: "REGULER" | "DARURAT" = "REGULER",
    ): Promise<ClaimDetailResponse> {
      const response = await request<ClaimDetailResponse | ErrorPayload>("/klaim", {
        method: "POST",
        token,
        body: { prioritas, items, catatanKebutuhan: "Verifikasi otomatis skenario ResQ" },
      });
      check(response.status === 201, `Pembuatan klaim gagal (${response.status}: ${(response.body as ErrorPayload).message ?? ""}).`);
      return response.body as ClaimDetailResponse;
    }

    async function verifyClaim(id: number, adminToken: string): Promise<ClaimDetailResponse> {
      const response = await request<ClaimDetailResponse>(`/klaim/${id}/verifikasi`, {
        method: "PATCH",
        token: adminToken,
      });
      check(response.status === 200, `Verifikasi klaim #${id} gagal (${response.status}).`);
      return response.body;
    }

    async function approveClaim(id: number, adminToken: string) {
      return request<ClaimDetailResponse | ErrorPayload>(`/klaim/${id}/setujui`, {
        method: "PATCH",
        token: adminToken,
      });
    }

    async function cancelClaim(id: number, token: string, alasan: string) {
      return request<ClaimDetailResponse | ErrorPayload>(`/klaim/${id}/batalkan`, {
        method: "PATCH",
        token,
        body: { alasan },
      });
    }

    async function batchStock(batchId: number): Promise<number> {
      const batch = await prisma.batchPangan.findUniqueOrThrow({
        where: { id: batchId },
        select: { stokTersedia: true },
      });
      return batch.stokTersedia;
    }

    const adminToken = await login("admin@resq.id");
    const donaturToken = await login("donatur.bakery@resq.id");
    const mitraPantiToken = await login("mitra.panti@resq.id");
    const mitraSinggahToken = await login("mitra.singgah@resq.id");
    const donatur = await prisma.donatur.findUniqueOrThrow({
      where: { kodeDonatur: "DNR-001" },
      select: { id: true },
    });
    const kategori = await prisma.kategoriPangan.findUniqueOrThrow({
      where: { kode: "BAKERY" },
      select: { id: true },
    });
    const kriteria = await prisma.kriteriaKelayakan.findMany({
      orderBy: { id: "asc" },
      select: { id: true },
    });
    check(kriteria.length === 4, "Seed harus menyediakan tepat 4 kriteria QC.");

    async function seededBatch(kodeBatch: string) {
      return prisma.batchPangan.findUniqueOrThrow({
        where: { kodeBatch },
        select: { id: true, kodeBatch: true, stokTersedia: true },
      });
    }

    console.log("\n=== Skenario 1: Alur proses bisnis berhasil ===");
    {
      const created = await request<BatchResponse>("/batch-pangan", {
        method: "POST",
        token: donaturToken,
        body: {
          kodeBatch: "BATCH-VERIFY-HAPPY",
          namaPangan: "Roti Uji Alur Berhasil",
          kategoriId: kategori.id,
          stokAwal: 20,
          stokMinimum: 5,
          satuan: "Kotak",
          porsiPerSatuan: 2,
          waktuDiterima: new Date().toISOString(),
          batasKonsumsi: hoursFromNow(24),
        },
      });
      check(created.status === 201, `DONATUR gagal membuat batch (${created.status}).`);
      check(created.body.stokTersedia === 20, "Stok batch baru harus mengikuti stok awal.");

      const qc = await request<BatchResponse>("/batch-pangan/" + created.body.id + "/qc", {
        method: "PUT",
        token: adminToken,
        headers: { "X-QC-Revision": String(created.body.qcRevision) },
        body: {
          checks: kriteria.map((item) => ({ kriteriaId: item.id, hasil: "LULUS" })),
          suhuPenyimpanan: 21.5,
          caraPenyimpanan: "Wadah bakery tertutup suhu ruang sejuk",
          catatanQc: "Kondisi kemasan baik, tekstur empuk, tidak berjamur.",
        },
      });
      check(qc.status === 200, `ADMIN gagal menyimpan 4 hasil QC (${qc.status}).`);

      const secondBatch = await seededBatch("BATCH-BKR-001");
      const newBatchBefore = await batchStock(created.body.id);
      const secondBatchBefore = await batchStock(secondBatch.id);

      const claim = await createClaim(mitraPantiToken, [
        { batchId: created.body.id, jumlahPorsi: 4 },
        { batchId: secondBatch.id, jumlahPorsi: 3 },
      ]);
      check(claim.details.length === 2, "Klaim harus memuat dua batch.");
      check(claim.status === "DIAJUKAN", "Klaim baru harus berstatus DIAJUKAN.");

      await verifyClaim(claim.id, adminToken);

      const approved = await approveClaim(claim.id, adminToken);
      check(approved.status === 200, `Persetujuan klaim gagal (${approved.status}).`);
      const approvedBody = approved.body as ClaimDetailResponse;
      check(approvedBody.status === "DISETUJUI_DISIAPKAN", "Status klaim harus DISETUJUI_DISIAPKAN.");
      check(Boolean(approvedBody.batasPengambilan), "Klaim disetujui wajib menetapkan batasPengambilan.");
      check(
        approvedBody.details.every((item) => item.statusVerifikasiItem === "LAYAK"),
        "Semua item harus berstatus LAYAK setelah disetujui.",
      );
      check(
        approvedBody.logs.some((log) => log.aksi === "SETUJUI_SIAPKAN"),
        "Log SETUJUI_SIAPKAN harus tercatat.",
      );

      equal(await batchStock(created.body.id), newBatchBefore - 4, "Stok batch baru harus berkurang tepat 4.");
      equal(await batchStock(secondBatch.id), secondBatchBefore - 3, "Stok batch kedua harus berkurang tepat 3.");

      const picked = await request<ClaimDetailResponse>(`/klaim/${claim.id}/ambil`, {
        method: "PATCH",
        token: mitraPantiToken,
      });
      check(picked.status === 200, `Konfirmasi pengambilan gagal (${picked.status}).`);
      check(picked.body.status === "DIAMBIL_MITRA", "Status akhir harus DIAMBIL_MITRA.");
      check(
        picked.body.logs.some((log) => log.aksi === "KONFIRMASI_DIAMBIL"),
        "Log KONFIRMASI_DIAMBIL harus tercatat.",
      );
      checks.push("Skenario 1: alur DONATUR → QC → MITRA → verifikasi → setujui → diambil");
    }

    console.log("\n=== Skenario 2: Positive & negative cases ===");
    {
      const thin = await seededBatch("BATCH-ROLLBACK-THIN");
      const healthy = await seededBatch("BATCH-MKN-001");
      const thinBefore = await batchStock(thin.id);
      const healthyBefore = await batchStock(healthy.id);

      const rollbackClaim = await createClaim(mitraPantiToken, [
        { batchId: thin.id, jumlahPorsi: 6 },
        { batchId: healthy.id, jumlahPorsi: 2 },
      ]);
      await verifyClaim(rollbackClaim.id, adminToken);
      const rollback = await approveClaim(rollbackClaim.id, adminToken);
      check(rollback.status === 422, `Rollback multi-item harus 422, diterima ${rollback.status}.`);
      check((rollback.body as ErrorPayload).code === "INSUFFICIENT_STOCK", "Kode error harus INSUFFICIENT_STOCK.");
      equal((await claimDetail(rollbackClaim.id, adminToken)).status, "DIVERIFIKASI", "Status harus tetap DIVERIFIKASI setelah rollback.");
      equal(await batchStock(thin.id), thinBefore, "Stok batch tipis tidak boleh berubah setelah rollback.");
      equal(await batchStock(healthy.id), healthyBefore, "Batch lain tidak boleh ikut terpotong saat rollback.");

      const expired = await seededBatch("BATCH-EXPIRED-01");
      const expiredBefore = await batchStock(expired.id);
      const expiredClaim = await createClaim(mitraPantiToken, [{ batchId: expired.id, jumlahPorsi: 1 }]);
      await verifyClaim(expiredClaim.id, adminToken);
      const expiredResult = await approveClaim(expiredClaim.id, adminToken);
      check(expiredResult.status === 422, `Batch kedaluwarsa harus 422, diterima ${expiredResult.status}.`);
      check((expiredResult.body as ErrorPayload).code === "BATCH_EXPIRED", "Kode error harus BATCH_EXPIRED.");
      equal(await batchStock(expired.id), expiredBefore, "Stok batch kedaluwarsa tidak boleh berubah.");

      const qcFailed = await seededBatch("BATCH-QC-GAGAL-01");
      const qcFailedClaim = await createClaim(mitraPantiToken, [{ batchId: qcFailed.id, jumlahPorsi: 1 }]);
      await verifyClaim(qcFailedClaim.id, adminToken);
      const qcFailedResult = await approveClaim(qcFailedClaim.id, adminToken);
      check(qcFailedResult.status === 422, `Batch gagal QC harus 422, diterima ${qcFailedResult.status}.`);
      check((qcFailedResult.body as ErrorPayload).code === "BATCH_QC_FAILED", "Kode error harus BATCH_QC_FAILED.");

      const notChecked = await seededBatch("BATCH-BELUM-QC-01");
      const notCheckedClaim = await createClaim(mitraPantiToken, [{ batchId: notChecked.id, jumlahPorsi: 1 }]);
      await verifyClaim(notCheckedClaim.id, adminToken);
      const notCheckedResult = await approveClaim(notCheckedClaim.id, adminToken);
      check(notCheckedResult.status === 422, `Batch belum QC harus 422, diterima ${notCheckedResult.status}.`);
      check(
        (notCheckedResult.body as ErrorPayload).code === "BATCH_QC_INCOMPLETE",
        "Kode error harus BATCH_QC_INCOMPLETE.",
      );

      const quotaBatch = await seededBatch("BATCH-MKN-001");
      const quotaBatchBefore = await batchStock(quotaBatch.id);
      const regularQuotaClaim = await createClaim(mitraSinggahToken, [
        { batchId: quotaBatch.id, jumlahPorsi: 21 },
      ]);
      await verifyClaim(regularQuotaClaim.id, adminToken);
      const regularQuota = await approveClaim(regularQuotaClaim.id, adminToken);
      check(regularQuota.status === 422, `Kuota REGULER berlebih harus 422, diterima ${regularQuota.status}.`);
      check((regularQuota.body as ErrorPayload).code === "QUOTA_EXCEEDED", "Kode error harus QUOTA_EXCEEDED.");
      equal(await batchStock(quotaBatch.id), quotaBatchBefore, "Stok tidak boleh berubah saat kuota REGULER ditolak.");

      const emergencyWithoutReason = await request<ErrorPayload>("/klaim", {
        method: "POST",
        token: mitraSinggahToken,
        body: { prioritas: "DARURAT", items: [{ batchId: quotaBatch.id, jumlahPorsi: 5 }] },
      });
      check(
        emergencyWithoutReason.status === 400,
        `DARURAT tanpa alasan wajib 400, diterima ${emergencyWithoutReason.status}.`,
      );

      const emergencyClaim = await createClaim(
        mitraSinggahToken,
        [{ batchId: quotaBatch.id, jumlahPorsi: 21 }],
        "DARURAT",
      );
      await verifyClaim(emergencyClaim.id, adminToken);
      const emergency = await approveClaim(emergencyClaim.id, adminToken);
      check(emergency.status === 200, `Kuota DARURAT harus diizinkan, diterima ${emergency.status}.`);
      const emergencyBody = emergency.body as ClaimDetailResponse;
      check(
        emergencyBody.logs.some((log) => log.ringkasanPerubahan.includes("[OVERRIDE KUOTA DARURAT]")),
        "Log DARURAT harus memuat [OVERRIDE KUOTA DARURAT].",
      );
      equal(
        await batchStock(quotaBatch.id),
        quotaBatchBefore - 21,
        "Stok harus berkurang 21 porsi pada persetujuan DARURAT.",
      );

      const concurrentBatch = await seededBatch("BATCH-SGR-001");
      const concurrentClaim = await createClaim(mitraPantiToken, [
        { batchId: concurrentBatch.id, jumlahPorsi: 5 },
      ]);
      await verifyClaim(concurrentClaim.id, adminToken);
      const concurrentBefore = await batchStock(concurrentBatch.id);
      const [first, second] = await Promise.all([
        approveClaim(concurrentClaim.id, adminToken),
        approveClaim(concurrentClaim.id, adminToken),
      ]);
      const statuses = [first.status, second.status].sort((a, b) => a - b);
      equal(statuses, [200, 409], "Dua persetujuan paralel harus menghasilkan tepat satu 200 dan satu 409.");
      equal(
        await batchStock(concurrentBatch.id),
        concurrentBefore - 5,
        "Stok hanya boleh berkurang satu kali pada persetujuan paralel.",
      );
      equal(
        await prisma.logDistribusiPangan.count({
          where: { klaimId: concurrentClaim.id, aksi: "SETUJUI_SIAPKAN" },
        }),
        1,
        "Log SETUJUI_SIAPKAN harus tepat satu.",
      );

      const stockBeforeCancel = await batchStock(concurrentBatch.id);
      const canceled = await cancelClaim(
        concurrentClaim.id,
        mitraPantiToken,
        "Mitra membatalkan pengambilan terjadwal",
      );
      check(canceled.status === 200, `Pembatalan pertama harus 200, diterima ${canceled.status}.`);
      check((canceled.body as ClaimDetailResponse).status === "DIBATALKAN", "Status harus DIBATALKAN.");
      equal(
        await batchStock(concurrentBatch.id),
        stockBeforeCancel + 5,
        "Restock cerdas harus mengembalikan 5 porsi.",
      );

      const doubleCancel = await cancelClaim(
        concurrentClaim.id,
        mitraPantiToken,
        "Percobaan pembatalan kedua",
      );
      check(doubleCancel.status === 409, `Pembatalan kedua harus 409, diterima ${doubleCancel.status}.`);
      check(
        (doubleCancel.body as ErrorPayload).code === "INVALID_STATUS_TRANSITION",
        "Kode error pembatalan kedua harus INVALID_STATUS_TRANSITION.",
      );
      equal(
        await batchStock(concurrentBatch.id),
        stockBeforeCancel + 5,
        "Anti-restock ganda harus menjaga stok tetap.",
      );

      const donorQc = await request<ErrorPayload>(`/batch-pangan/${concurrentBatch.id}/qc`, {
        method: "PUT",
        token: donaturToken,
        headers: { "X-QC-Revision": "0" },
        body: {
          checks: kriteria.map((item) => ({ kriteriaId: item.id, hasil: "LULUS" })),
          suhuPenyimpanan: 4.5,
          caraPenyimpanan: "Chiller 4°C",
          catatanQc: "Percobaan tidak berizin",
        },
      });
      check(donorQc.status === 403, `DONATUR ke PUT /qc harus 403, diterima ${donorQc.status}.`);

      const mitraApprove = await request<ErrorPayload>(`/klaim/${concurrentClaim.id}/setujui`, {
        method: "PATCH",
        token: mitraPantiToken,
      });
      check(mitraApprove.status === 403, `MITRA ke PATCH /setujui harus 403, diterima ${mitraApprove.status}.`);

      const verifyCancelClaim = await createClaim(mitraPantiToken, [
        { batchId: concurrentBatch.id, jumlahPorsi: 2 },
      ]);
      await verifyClaim(verifyCancelClaim.id, adminToken);
      const beforeVerifyRace = await batchStock(concurrentBatch.id);
      const [raceApprove, raceCancel] = await Promise.all([
        approveClaim(verifyCancelClaim.id, adminToken),
        cancelClaim(verifyCancelClaim.id, mitraPantiToken, "Batal saat diverifikasi bersamaan setujui"),
      ]);
      const raceStatuses = [raceApprove.status, raceCancel.status].sort((a, b) => a - b);
      equal(raceStatuses, [200, 409], "Race approve vs cancel saat DIVERIFIKASI harus 200 dan 409.");
      if (raceApprove.status === 200) {
        await request(`/klaim/${verifyCancelClaim.id}/batalkan`, {
          method: "PATCH",
          token: adminToken,
          body: { alasan: "Bersihkan klaim hasil uji race condition" },
        });
      }
      equal(await batchStock(concurrentBatch.id), beforeVerifyRace, "Stok tetap konsisten setelah race DIVERIFIKASI.");

      const overdueList = await request<ClaimListResponse>("/klaim?status=DISETUJUI_DISIAPKAN&limit=20", {
        token: adminToken,
      });
      const overdueTarget = overdueList.body.data.find(
        (item) => item.batasPengambilan && new Date(item.batasPengambilan).getTime() <= Date.now(),
      );
      check(Boolean(overdueTarget), "Seed harus memiliki minimal 1 klaim DISETUJUI_DISIAPKAN lewat tenggat.");

      const overduePickup = await request<ErrorPayload>(`/klaim/${overdueTarget!.id}/ambil`, {
        method: "PATCH",
        token: adminToken,
      });
      check(overduePickup.status === 422, `Ambil klaim lewat tenggat harus 422, diterima ${overduePickup.status}.`);
      check(
        overduePickup.body.code === "PICKUP_DEADLINE_EXCEEDED",
        `Kode error ambil lewat tenggat harus PICKUP_DEADLINE_EXCEEDED, diterima ${overduePickup.body.code}.`,
      );

      const releasedOverdue = await request<{
        releasedCount: number;
        restockedPorsi: number;
        releasedClaimNumbers: string[];
      }>("/klaim/release-overdue", {
        method: "POST",
        token: adminToken,
        body: {},
      });
      check(releasedOverdue.status === 200, `Release overdue harus 200, diterima ${releasedOverdue.status}.`);
      check(releasedOverdue.body.releasedCount >= 1, "Minimal 1 klaim seed lewat tenggat harus dilepas.");

      checks.push("Skenario 2a: rollback multi-item BATCH-ROLLBACK-THIN (422)");
      checks.push("Skenario 2b: batch kedaluwarsa BATCH-EXPIRED-01 (422)");
      checks.push("Skenario 2c: batch gagal QC BATCH-QC-GAGAL-01 (422)");
      checks.push("Skenario 2d: batch belum QC BATCH-BELUM-QC-01 (422)");
      checks.push("Skenario 2e: kuota REGULER 422 vs DARURAT 200 (alasan wajib) + [OVERRIDE KUOTA DARURAT]");
      checks.push("Skenario 2f: dua persetujuan paralel & race cancel vs approve pada DIVERIFIKASI → 200 & 409");
      checks.push("Skenario 2g: restock cerdas + anti-restock ganda (409) + lepas klaim no-show");
      checks.push("Skenario 2h: RBAC 403 untuk DONATUR QC dan MITRA setujui");
    }

    console.log("\n=== Skenario 3: Konsistensi dashboard lintas halaman ===");
    {
      async function collectClaims(query: string): Promise<ClaimDetailResponse[]> {
        const first = await request<ClaimListResponse>(`/klaim?limit=10&page=1${query}`, {
          token: adminToken,
        });
        check(first.status === 200, `Daftar klaim gagal (${first.status}).`);
        check(first.body.data.length <= 10, "Halaman 1 melebihi limit 10.");
        if (query === "") {
          check(
            first.body.meta.totalPages > 1,
            `Data seed + skenario harus menghasilkan lebih dari satu halaman (meta=${JSON.stringify(first.body.meta)}).`,
          );
        }

        const rows = [...first.body.data];
        for (let page = 2; page <= first.body.meta.totalPages; page += 1) {
          const next = await request<ClaimListResponse>(`/klaim?limit=10&page=${page}${query}`, {
            token: adminToken,
          });
          check(next.status === 200, `Halaman ${page} gagal dimuat (${next.status}).`);
          check(next.body.data.length <= 10, `Halaman ${page} melebihi limit 10.`);
          rows.push(...next.body.data);
        }
        return rows;
      }

      function summarize(rows: ClaimDetailResponse[]) {
        const byStatus = new Map<StatusKlaim, number>(STATUS_KLAIM.map((status) => [status, 0]));
        const byPrioritas = new Map<"REGULER" | "DARURAT", number>([
          ["REGULER", 0],
          ["DARURAT", 0],
        ]);
        let totalPorsiDiminta = 0;
        let totalPorsiDisiapkan = 0;
        let totalPorsiDiambil = 0;
        for (const row of rows) {
          byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + 1);
          byPrioritas.set(row.prioritas, (byPrioritas.get(row.prioritas) ?? 0) + 1);
          for (const detail of row.details) {
            const setara = detail.jumlahPorsi * detail.batch.porsiPerSatuan;
            totalPorsiDiminta += setara;
            if (row.status === "DISETUJUI_DISIAPKAN") {
              totalPorsiDisiapkan += setara;
            } else if (row.status === "DIAMBIL_MITRA") {
              totalPorsiDiambil += setara;
            }
          }
        }
        return { byStatus, byPrioritas, totalPorsiDiminta, totalPorsiDisiapkan, totalPorsiDiambil };
      }

      for (const [label, query] of [
        ["tanpa filter", ""],
        ["prioritas=DARURAT", "&prioritas=DARURAT"],
      ] as const) {
        const rows = await collectClaims(query);
        const expected = summarize(rows);
        const dashboard = await request<DashboardResponse>(`/dashboard/summary?x=1${query}`, {
          token: adminToken,
        });
        check(dashboard.status === 200, `Dashboard ${label} gagal (${dashboard.status}).`);
        check(
          typeof dashboard.body.generatedAt === "string" && !Number.isNaN(Date.parse(dashboard.body.generatedAt)),
          "generatedAt harus berupa ISO timestamp.",
        );
        equal(dashboard.body.totalKlaim, rows.length, `totalKlaim ${label} harus sama dengan gabungan semua halaman.`);
        equal(
          dashboard.body.byStatus,
          STATUS_KLAIM.map((status) => ({ status, count: expected.byStatus.get(status) ?? 0 })),
          `byStatus ${label} harus sama dengan gabungan semua halaman.`,
        );
        equal(
          dashboard.body.byPrioritas,
          (["REGULER", "DARURAT"] as const).map((prioritas) => ({
            prioritas,
            count: expected.byPrioritas.get(prioritas) ?? 0,
          })),
          `byPrioritas ${label} harus sama.`,
        );
        equal(
          dashboard.body.totalPorsiDiminta,
          expected.totalPorsiDiminta,
          `totalPorsiDiminta ${label} harus sama.`,
        );
        equal(
          dashboard.body.totalPorsiDisiapkan,
          expected.totalPorsiDisiapkan,
          `totalPorsiDisiapkan ${label} harus sama.`,
        );
        equal(
          dashboard.body.totalPorsiDiambil,
          expected.totalPorsiDiambil,
          `totalPorsiDiambil ${label} harus sama.`,
        );
        check(
          Array.isArray(dashboard.body.satuanBreakdown) && dashboard.body.satuanBreakdown.length >= 4,
          "satuanBreakdown harus merinci satuan fisik.",
        );
        check(
          typeof dashboard.body.dampak.porsiKedaluwarsaStok === "number",
          "dampak.porsiKedaluwarsaStok harus berupa angka.",
        );
        check(dashboard.body.byStatus.length === 6, "byStatus harus selalu memuat 6 status.");
        check(dashboard.body.recentLogs.length <= 8, "recentLogs maksimal 8 entri.");
      }

      checks.push("Skenario 3: total & byStatus dashboard identik dengan gabungan halaman 1..N");
    }

    console.log("\n=== Ringkasan Verifikasi ===");
    for (const line of checks) console.log(`  ✓ ${line}`);
    console.log(`\nSemua ${checkCount} assertion lulus.`);
  } finally {
    if (server) {
      await new Promise<void>((resolveClose) => server!.close(() => resolveClose()));
    }
    await container.prismaClient.$disconnect();
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("\n[verify] GAGAL:", error instanceof Error ? error.message : error);
    process.exit(1);
  });
