# AGENTS.md — ResQ Monorepo

Panduan utama untuk manusia maupun AI coding agent di repositori monorepo **ResQ**. Baca file ini beserta `AGENTS.md` dan `PRD.md` di aplikasi terkait (`backend/` atau `frontend/`) sebelum mengubah kode.

---

## 1. Peta Monorepo

```text
ResQ/
├── AGENTS.md              # Aturan monorepo ini
├── PRD.md                 # Ringkasan produk & tautan PRD FE/BE
├── README.md              # Panduan jalan lokal, ERD, akun demo, kontribusi
├── docker-compose.yml     # PostgreSQL 16 lokal (resq_db, port 5432)
├── package.json           # Skrip pintasan monorepo (bun --cwd ...)
├── docs/
│   ├── erd.svg            # Sumber kebenaran ERD 10 tabel
│   └── state-machine.svg  # Sumber kebenaran FSM 6 status
├── backend/               # Express 5 + TypeScript + Prisma 6 (Strict Clean Architecture)
│   ├── AGENTS.md
│   └── PRD.md
└── frontend/              # Next.js 15 App Router + Tailwind v4 + Recharts (Strict Clean Architecture)
    ├── AGENTS.md
    └── PRD.md
```

---

## 2. Standar Keras Monorepo
1. **Package Manager:** Wajib **Bun** (`bun.lock` mandiri di `backend/` dan `frontend/`). **Jangan** buat `package-lock.json` / `yarn.lock` atau menambahkan *workspace orchestrator* berat (Turborepo/Nx).
2. **Strict Clean Architecture (Wajib di `backend/` dan `frontend/`):**
   * `domain/` → entitas, value/policy murni, `AppError`/`DomainError`, dan **port interfaces (`I*Repository`, `I*Service`)**. **Nol** import framework/library luar.
   * `application/` → **Use-Case classes** (`implements IUseCase<I, O>`) dengan *constructor dependency injection* terhadap port `domain/`. **Nol** import `infrastructure/`, Express, Prisma, React, atau Next.js.
   * `infrastructure/` → implementasi konkret port (`Prisma*Repository`, `JwtTokenService`, `FetchHttpClient`, `Http*Repository`, env config).
   * `presentation/` (dan `app/` di Next.js) → HTTP controllers/routes atau UI components/providers yang hanya berkomunikasi ke `application/` & `domain/` (atau `composition/`). **Dilarang** mengimpor `infrastructure/` secara langsung.
   * `composition/` → *Composition Root* (manual DI container bertipe statis, tanpa library decorator). Satu-satunya tempat yang merakit `infrastructure/` ke `application/` dan `presentation/`.
3. **Autentikasi Lintas Port Lokal:** `httpOnly` cookie `resq_token` (`SameSite=Lax`) + fallback `Authorization: Bearer`. Wajib akses `http://localhost:3000` ↔ `http://localhost:4000` (jangan `127.0.0.1`).
4. **Disiplin Ponytail:** Tulis kode seminimal mungkin yang menyelesaikan seluruh spesifikasi di `PRD.md` secara benar; tidak ada port/abstraksi kosong untuk fitur yang belum dibuat, tidak ada shortcut keamanan/validasi.

---

## 3. Perintah Verifikasi Cepat (Dari Root)
```bash
bun run db:up        # Jalankan PostgreSQL 16 lokal
bun run install:all  # Install dependensi backend & frontend
bun run typecheck    # TypeScript strict check BE + FE
bun run test         # Unit test Bun BE + FE
bun run build        # Build check BE + Next.js production build FE
```

## 4. Konvensi Commit
Gunakan *Conventional Commits* bertahap per lingkup logis: `chore:`, `feat(backend):`, `feat(frontend):`, `fix(backend):`, `fix(frontend):`, `docs:`, `test:`. Jangan commit `.env` atau `.env.local`.
