# AGENTS.md — ResQ Frontend (`ResQ/frontend`)

Panduan arsitektur **Strict Clean Architecture**, batas Server vs Client Component, dan verifikasi untuk manusia maupun AI coding agent di `ResQ/frontend`. Baca [`../AGENTS.md`](../AGENTS.md) dan [`PRD.md`](PRD.md) sebelum menulis kode.

---

## 1. Perintah Resmi (Bun)
```bash
bun install         # Install dependensi (wajib bun.lock, jangan npm/yarn)
bun run dev         # Jalankan Next.js dev server (http://localhost:3000)
bun run typecheck   # tsc --noEmit
bun test            # Jalankan unit test Bun (domain & use-cases)
bun run build       # Verifikasi production build Next.js
```

---

## 2. Strict Clean Architecture (5 Area + App Router Shell)

```text
frontend/src/
├── domain/          # Types/enums ERD & FSM, DomainError, pure Policies (BatchKelayakanPolicy), Port Interfaces (I*Repository)
├── application/     # Pure Use-Case classes (implements IUseCase<I, O>); inject port via constructor (NO React/Next/fetch!)
├── infrastructure/  # Adapter konkret: IHttpClient, FetchHttpClient, ServerFetchHttpClient, Http*Repository, env
├── composition/     # clientContainer.ts (browser) & serverContainer.ts (SSR) — manual Strict DI
├── presentation/    # React Providers (AuthProvider), reusable UI components (LoadingState, EmptyState, AlertBanner), feature views
└── app/             # Next.js App Router thin pages & layouts (memanggil composition/ & presentation/)
```

### Aturan Keras Arah Dependensi (Wajib 0 Pelanggaran)
1. **`src/domain/`**: **Nol** import dari `react`, `next/*`, `recharts`, `lucide-react`, `fetch`, atau layer lain (`application/`, `infrastructure/`, `presentation/`, `composition/`, `app/`).
2. **`src/application/`**: Hanya boleh mengimpor `src/domain/` dan `src/application/common/`. **Dilarang keras** mengimpor `src/infrastructure/`, `react`, `next/*`, atau memanggil `fetch()`. Semua akses API **wajib** melalui port interface `I*Repository` yang di-inject lewat constructor.
3. **`src/infrastructure/`**: Mengimplementasikan interface port `src/domain/**/ports/` via `IHttpClient` (`FetchHttpClient` untuk browser dengan `credentials: "include"`, atau `ServerFetchHttpClient` untuk SSR yang meneruskan cookie `resq_token` via `next/headers`).
4. **`src/composition/`**: **Satu-satunya** tempat menginstansiasi adapter konkret `src/infrastructure/` dan menyuntikkannya ke Use-Case:
   * `clientContainer.ts` → untuk `'use client'` providers, hooks, dan views.
   * `serverContainer.ts` → untuk Server Components / Route Handlers.
5. **`src/presentation/` & `src/app/`**: **Dilarang keras** mengimpor `src/infrastructure/` atau memanggil `fetch()` mentah. Panggil Use-Case dari `clientContainer` / `createServerContainer()`.

---

## 3. Pola Menambah Fitur Baru (Wajib Diikuti)
Saat menambah modul (misal `klaim`, `batch-pangan`, `dashboard`, `master`):
1. **`domain/<modul>/`**: Pastikan types + port interface `I<Modul>Repository.ts`.
2. **`application/<modul>/`**: Buat Use-Case class (`ListKlaimUseCase`, `ApproveKlaimUseCase`, `GetDashboardSummaryUseCase`, dst.) + unit test dengan *fake repository* (`*.test.ts`).
3. **`infrastructure/repositories/`**: Buat `Http<Modul>Repository.ts` yang mengimplementasikan port domain via `IHttpClient`.
4. **`composition/`**: Daftarkan repository & use-cases di `clientContainer.ts` (dan `serverContainer.ts` bila dipakai di SSR).
5. **`presentation/` & `app/`**: Bangun komponen/view menggunakan `LoadingState`, `EmptyState`, dan `AlertBanner` (tangkap `DomainError`), lalu wire di `src/app/<rute>/page.tsx`.

---

## 4. Aturan Next.js, Dropdown & Recharts
- **Server Component secara default:** Gunakan `'use client'` hanya pada daun interaktif (form, filter, tombol aksi, polling, Recharts, `AuthProvider`).
- **Nol dropdown hardcode:** Semua opsi dropdown diambil dari API backend.
- **Recharts:** Bungkus setiap `ResponsiveContainer` di dalam parent dengan tinggi eksplisit (misal `h-72 w-full`).
- **Auto-polling Dashboard:** Selalu bersihkan `clearInterval` di cleanup `useEffect`.
- **Cookie lokal:** Akses di `http://localhost:3000` (bukan `127.0.0.1`) agar cookie ke `http://localhost:4000` terkirim.

---

## 5. Checklist Definition of Done
- [ ] `domain/` dan `application/` 100% bersih dari `infrastructure/`, `react`, `next/*`, dan `fetch()`.
- [ ] `presentation/` dan `app/` 100% bersih dari `infrastructure/` dan `fetch()` mentah.
- [ ] `LoadingState`, `EmptyState`, dan `AlertBanner` tertangani di setiap halaman data.
- [ ] `bun test`, `bun run typecheck`, dan `bun run build` lulus (`exit 0`).
- [ ] `.env.local` tidak ikut ter-commit.
