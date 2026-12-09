# AGENTS.md — ResQ Backend (`ResQ/backend`)

Panduan arsitektur **Strict Clean Architecture**, aturan transaksi, dan verifikasi untuk manusia maupun AI coding agent di `ResQ/backend`. Baca [`../AGENTS.md`](../AGENTS.md) dan [`PRD.md`](PRD.md) sebelum menulis kode.

---

## 1. Perintah Resmi (Bun)
```bash
bun install           # Install dependensi (wajib bun.lock, jangan npm/yarn)
bun run db:generate   # Generate Prisma Client
bun run db:migrate    # Jalankan migrasi Prisma
bun run db:seed       # Seed data awal dinamis (24 klaim + negative cases)
bun run dev           # Jalankan server watch mode (http://localhost:4000)
bun run typecheck     # tsc --noEmit
bun test              # Jalankan unit test Bun (domain & use-cases)
```

---

## 2. Strict Clean Architecture (5 Area + Composition Root)

```text
backend/src/
├── domain/          # Entities (AuthUser, KlaimEntity), FSM, AppError, & Port Interfaces (I*Repository, I*Service)
├── application/     # Use-Case classes (implements IUseCase<I, O>) + Zod DTOs; inject port via constructor
├── infrastructure/  # Adapter konkret: Prisma*Repository, JwtTokenService, BcryptPasswordHasher, env
├── presentation/    # HTTP Express: Controllers (inject UseCase), AuthMiddleware (inject ITokenService), Routes
├── composition/     # container.ts — Composition Root (manual DI, nol library decorator)
├── app.ts           # Merakit Express app dari AppContainer
└── index.ts         # Bootstrap server + graceful shutdown
```

### Aturan Keras Arah Dependensi (Wajib 0 Pelanggaran)
1. **`src/domain/`**: **Nol** import dari `express`, `@prisma/client`, `jsonwebtoken`, `bcryptjs`, `zod`, atau layer lain (`application/`, `infrastructure/`, `presentation/`, `composition/`).
2. **`src/application/`**: Hanya boleh mengimpor `src/domain/` dan `src/application/common/` (serta `zod` untuk validasi DTO). **Dilarang keras** mengimpor `src/infrastructure/`, `src/presentation/`, `@prisma/client`, atau `express`. Semua akses DB/crypto/token **wajib** melalui interface port di `src/domain/**/ports/` yang di-inject lewat constructor.
3. **`src/infrastructure/`**: Mengimplementasikan interface port dari `src/domain/**/ports/`.
4. **`src/presentation/`**: Controller hanya menerima `IUseCase<I, O>` (atau UseCase class) melalui constructor, mem-parsing HTTP request, dan memanggil `.execute(...)`. **Dilarang keras** mengimpor `src/infrastructure/` atau `@prisma/client`.
5. **`src/composition/container.ts`**: **Satu-satunya** tempat menginstansiasi adapter konkret `src/infrastructure/` dan menyuntikkannya ke UseCase, Controller, dan Middleware.

---

## 3. Pola Menambah Fitur Baru (Wajib Diikuti)
Saat menambah modul (misal `klaim`, `batch-pangan`, `auth`, `dashboard`):
1. **`domain/<modul>/`**: Buat Entity/Policy + Port Interface (`I<Modul>Repository.ts`).
2. **`application/<modul>/`**: Buat Use-Case class per aksi (`CreateKlaimUseCase`, `ApproveKlaimUseCase`, dst.) yang mengimplementasikan `IUseCase<Input, Output>`, ditambah unit test dengan *fake repository* (`*.test.ts`).
3. **`infrastructure/database/`**: Buat `Prisma<Modul>Repository.ts` yang mengimplementasikan port domain.
4. **`presentation/http/`**: Buat `<Modul>Controller.ts` (inject UseCases) & `<modul>Routes.ts`, lalu mount di `apiRouter.ts`.
5. **`composition/container.ts`**: Daftarkan wiring repository → use-cases → controller.

---

## 4. Aturan Transaksi, Keamanan & Dashboard
- **Transaksi Atomik (`prisma.$transaction`):** Semua mutasi multi-record wajib dijalankan dalam satu transaksi di `Prisma*Repository` (mengembalikan error `AppError.conflict` `409` bila guard `updateMany({ where: { id, status: expected } })` bernilai `count === 0`, memproses item urut `batchId ASC`, memotong stok dengan `stokTersedia: { gte: jumlahPorsi }`, dan menulis `LogDistribusiPangan` lewat `tx` yang sama).
- **Auth & Isolasi Peran:** Gunakan `container.middlewares.authMiddleware.authenticate` (`resq_token` cookie || `Bearer`) + `.authorize(...)`. Paksakan `donaturId` / `mitraPenerimaId` dari `req.user`, jangan percaya input body untuk kepemilikan.
- **Dashboard Lintas Halaman:** Ekstrak pembangun klausa `where` ke satu fungsi bersama antara `GET /api/klaim` dan `GET /api/dashboard/summary` (dashboard tanpa `skip`/`take`).
- **Disiplin Ponytail:** Tidak ada port/interface spekulatif untuk fitur yang belum dibuat; setiap logika non-trivial wajib punya unit test (`bun test`).

---

## 5. Checklist Definition of Done
- [ ] `domain/` dan `application/` 100% bersih dari import `infrastructure/`, `express`, dan `@prisma/client`.
- [ ] `presentation/` 100% bersih dari import `infrastructure/` dan `@prisma/client`.
- [ ] Semua wiring ada di `src/composition/container.ts`.
- [ ] `bun run typecheck` dan `bun test` lulus (`exit 0`).
- [ ] `.env` tidak ikut ter-commit.
