# ResQ

A food rescue app for communities in need.

| Name | NRP |
| :--- | :--- |
| Gede Satya Putra Aryanta | 5027251012 |
| Iqbal Rizky Muhammad Fadli | 5027251027 |
| Nayla Arsha Adyuta | 5027251042 |
| I Made Tobby Anantha Adiwijaya | 5027251064 |
| Catur Setyo Ragil | 5027251066 |

**Tech Stack:** Bun · TypeScript · Next.js 15 · Tailwind CSS v4 · Recharts · Express 5 · Prisma 6 · PostgreSQL 16

---

## Problem Analysis and Solution

**Problem.** Community food banks receive surplus food (bakery leftovers, hotel buffets, catering) that must be redistributed within hours. Handled manually (chat groups and spreadsheets), the process breaks down in five recurring ways:

1. **Unsafe food reaches people** — nobody records whether a batch passed a hygiene check or is past its consumption limit.
2. **Double claims and overselling** — two partners claim the same batch and the stock goes negative.
3. **Unfair distribution** — one partner can take far more than its daily share while others get nothing.
4. **No audit trail** — it is impossible to tell who approved, rejected or cancelled a claim, and why.
5. **No reliable monitoring** — totals are recounted by hand from page 1 of a list, so numbers never match.

**Solution (ResQ).** One end-to-end web application with three roles (`DONATUR`, `ADMIN_FOODBANK`, `MITRA_PENERIMA`):

| Problem | How ResQ solves it |
| :--- | :--- |
| Unsafe food | Independent **QC with 4 criteria** (M:N `BatchPangan` ↔ `KriteriaKelayakan`) by the admin only; a batch is claimable only if all 4 pass, stock > 0 and it is not expired. Eligibility is re-checked inside the approval transaction. |
| Double claims / overselling | **Atomic transaction #1** (`SETUJUI_SIAPKAN`): row locks on batches in `batchId ASC` order, all-or-nothing stock deduction (`422` rollback if any item fails, `409` on concurrent approval). |
| Unfair distribution | **Daily quota** per partner (`kuotaHarianPorsi`); `REGULER` claims over quota are rejected (`422`), `DARURAT` claims may override and are tagged `[OVERRIDE KUOTA DARURAT]` in the log. |
| No audit trail | **6-status state machine** with role-checked transitions, mandatory reasons for reject/cancel, and an immutable `LogDistribusiPangan` timeline. **Atomic transaction #2** restocks only non-expired batches when an approved claim is cancelled. |
| No reliable monitoring | Backend-computed **dashboard** (`GET /api/dashboard/summary`) with Recharts, auto-refresh every 10 s, and the same filters as the paginated claim list, so totals always match across pages. |


---

## Documentation and Architecture
- **Product Overview:** [PRD.md](PRD.md) · [backend/PRD.md](backend/PRD.md) · [frontend/PRD.md](frontend/PRD.md)
- **Agents Guide:** [AGENTS.md](AGENTS.md) · [backend/AGENTS.md](backend/AGENTS.md) · [frontend/AGENTS.md](frontend/AGENTS.md)

### ERD (10 Tables, 3NF)
![ERD ResQ](docs/erd.svg)

### State Machine Diagram (6 Status, 2 Branch, 2 Atomic Transaction)
![State Machine ResQ](docs/state-machine.svg)

The editable Graphviz sources are [ERD](docs/erd.dot) and [state machine](docs/state-machine.dot). Regenerate the SVGs after changes with `dot -Tsvg docs/erd.dot -o docs/erd.svg` and `dot -Tsvg docs/state-machine.dot -o docs/state-machine.svg`.

---

## Application Screenshots

| | |
| :---: | :---: |
| ![Login](docs/screenshots/01-login.png) **Login with demo quick-fill** | ![Dashboard](docs/screenshots/02-dashboard.png) **Dashboard (Recharts, auto-refresh 10 s)** |
| ![Claim list](docs/screenshots/03-daftar-klaim-filter-pagination.png) **Claim list — filter, sort, page 2/3 (URL-synced)** | ![Empty state](docs/screenshots/04-daftar-klaim-empty-state.png) **Search without results → EmptyState** |
| ![Multi-batch form](docs/screenshots/05-form-klaim-multi-batch.png) **Multi-batch claim form (`/klaim/baru`)** | ![Rollback error](docs/screenshots/06-detail-klaim-error-rollback-422.png) **Claim detail — 422 rollback banner** |
| ![Override log](docs/screenshots/07-detail-klaim-timeline-override-darurat.png) **Timeline with `[OVERRIDE KUOTA DARURAT]`** | ![Restock](docs/screenshots/08-detail-klaim-batalkan-restock.png) **Cancel & smart restock (terminal: no action buttons)** |
| ![Reason modal](docs/screenshots/09-modal-alasan-tolak.png) **Mandatory reason modal (min. 5 characters)** | ![Batch catalog](docs/screenshots/10-katalog-batch-pangan.png) **Food batch catalog** |
| ![QC modal](docs/screenshots/11-modal-qc-4-kriteria.png) **QC modal — 4 eligibility criteria** | |

---

## Test Scenario Evidence

All three mandatory scenarios were run manually in the browser at `http://localhost:3000` on the seeded database, and automatically with `bun run test:scenarios` (94 assertions, `exit 0`).

### Scenario 1 — Successful end-to-end flow (3 roles)
| Step | Role | Result |
| :--- | :--- | :--- |
| Input surplus batch & 4 QC criteria `LULUS` | `DONATUR` → `ADMIN_FOODBANK` | Covered by `bun run test:scenarios`; seeded batches with 4/4 `LULUS` appear as *Layak diklaim* in the catalog and in the claim form dropdown. |
| Submit claim with 2+ different batches at `/klaim/baru` | `MITRA_PENERIMA` / `ADMIN_FOODBANK` | `201`, redirected straight to `/klaim/[id]` with status `DIAJUKAN` and log `BUAT KLAIM`. |
| **Mulai Verifikasi** → **Setujui & Siapkan** → **Konfirmasi Diambil** | `ADMIN_FOODBANK` (pickup also by the owning `MITRA_PENERIMA`) | `DIAJUKAN → DIVERIFIKASI → DISETUJUI_DISIAPKAN → DIAMBIL_MITRA`, stock deducted once, every step appended to the timeline, no action buttons at the terminal status. |

### Scenario 2 — Positive & negative cases
| Case | Result in the UI |
| :--- | :--- |
| Approve a claim containing `BATCH-ROLLBACK-THIN` (5 requested, 3 in stock) together with a valid batch | Red banner `INSUFFICIENT_STOCK (HTTP 422)`, status stays `DIVERIFIKASI`, the valid batch's stock is **not** deducted (full rollback). See screenshot 06. |
| Approve a claim with `BATCH-EXPIRED-01`, `BATCH-QC-GAGAL-01`, `BATCH-BELUM-QC-01` (selected through *Tampilkan semua batch*) | `BATCH_EXPIRED (HTTP 422)` banner with live badges *Kedaluwarsa / QC gagal / Belum QC*; then **Tolak Tidak Layak** marks every item `Tidak layak`. |
| `Rumah Singgah Harapan` (quota 20) claims 25 portions | `REGULER`: `QUOTA_EXCEEDED (HTTP 422)`. `DARURAT`: approved and logged with `[OVERRIDE KUOTA DARURAT]` (screenshot 07). |
| **Batalkan & Restock** from `DISETUJUI_DISIAPKAN` | Reason under 5 characters is blocked in the modal (screenshot 09); with a valid reason the claim becomes `DIBATALKAN` and the portions return to stock (screenshot 08). |
| Role/ownership checks | `MITRA_PENERIMA` opening another partner's claim → `MITRA_SCOPE_VIOLATION (403)` banner; `DONATUR` sees no *Ajukan Klaim Baru* button and `/klaim/baru` shows `ROLE_NOT_ALLOWED`. |

### Scenario 3 — Dashboard auto-update & cross-page consistency
- With `/dashboard` open, a claim created from another tab raised *Total klaim* from 31 to 32 **without a reload** within the 10-second polling window (*Terakhir diperbarui* timestamp advanced).
- Dashboard totals were compared with the sum of **all** pages of `/klaim` under the same filters:

| Filter | Dashboard total | Claim list (all pages) | Portions (dashboard = list) |
| :--- | :---: | :---: | :---: |
| (none) | 31 | 31 (4 pages) | 212 = 212 |
| Status = Dibatalkan | 5 | 5 | 23 = 23 |
| Prioritas = Darurat | 7 | 7 | 49 = 49 |
| Mitra = Rumah Singgah Harapan | 8 | 8 | 92 = 92 |
| Kategori = Roti & Bakery | 12 | 12 (2 pages) | 66 = 66 |
| Donatur = Hotel Majapahit Kitchen + Prioritas = Reguler | 19 | 19 (2 pages) | 139 = 139 |

- On the fresh seed, the 24 claims are shown 10 per page across pages 1–3, and the *Lihat di Daftar Terfilter* button on the dashboard opens `/klaim` with the same filters.

---

## Team Contributions

| Member | NRP | Contribution |
| :--- | :--- | :--- |
| Gede Satya Putra Aryanta | 5027251012 | Backend master data & inventory: dropdown options and QC criteria endpoints, CRUD for food categories, donors and recipient partners (quota & beneficiaries), batch CRUD with ownership isolation and eligibility filters, atomic 4-criteria QC upsert with revision checks (`X-QC-Revision`). |
| Iqbal Rizky Muhammad Fadli | 5027251027 | Backend dashboard summary and claim status transitions, frontend monitoring dashboard (Recharts charts, 10-second polling, batch warning panel, synced filters), and the automated scenario & concurrency verification script (`bun run test:scenarios`). |
| Nayla Arsha Adyuta | 5027251042 | Frontend claim module: claim list `/klaim` (search, multi-filter, sort, URL-synced pagination), multi-batch claim form `/klaim/baru`, claim detail `/klaim/[id]` with FSM action buttons, reason modal, eligibility badges and audit-log timeline; end-to-end UI testing of the 3 scenarios, screenshots and this README. |
| I Made Tobby Anantha Adiwijaya | 5027251064 | Frontend design direction (`DESIGN.md`, `PRODUCT.md`), login page with demo quick-fill and role-based navigation, master data CRUD pages, food batch catalog CRUD, and the 4-criteria QC eligibility modal. |
| Catur Setyo Ragil | 5027251066 | Project lead & architecture: monorepo and Docker PostgreSQL setup, Strict Clean Architecture core for backend and frontend, 10-table Prisma schema, migration and seed, state machine, JWT auth API, claim CRUD API, claim transitions with both atomic transactions (approval and smart restock), PRDs and agent guides. |

---

## How to Run

### Dependencies
- [Bun](https://bun.sh/) (`>= 1.2`)
- Docker & Docker Compose

### Setup
1. Copy BE and FE env variables
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

2. Run local PostgreSQL 16
```bash
bun run db:up
```

3. Install both BE and FE dependencies
```bash
bun run install:all
```

4. Generate Prisma Client, migration, and seed
```bash
bun run db:generate
bun run db:migrate
bun run db:seed
```

5. Start the backend at port 4000
```bash
bun run dev:be
```

6. Start the frontend at port 3000 **in different terminal**
```bash
bun run dev:fe
```

> **Notes for Local Cookies:** Access the application via `http://localhost:3000` (rather than `127.0.0.1`) to ensure that the `httpOnly` session cookie from `http://localhost:4000` is sent correctly.

---

## Demo Account from Seed (Password: `password123`)
| Role | Email | Entitas Terkait |
| :--- | :--- | :--- |
| `ADMIN_FOODBANK` | `admin@resq.id` | Food Bank Manager (full access + QC) |
| `DONATUR` | `donatur.bakery@resq.id` | Bakery Nusantara Surabaya |
| `MITRA_PENERIMA` | `mitra.panti@resq.id` | Panti Asuhan Kasih Bunda (quota 60/day) |
| `MITRA_PENERIMA` | `mitra.singgah@resq.id` | Rumah Singgah Harapan (quota 20/hari — quota test vs `DARURAT`) |

## Testing and Verification
```bash
bun run typecheck       # TypeScript strict check BE + FE
bun run test            # Bun unit tests BE + FE
bun run build           # Backend tsc + Next.js production build
bun run test:scenarios  # 3 mandatory scenarios; resets and seeds the configured database
```

**Warning:** `test:scenarios` deletes and recreates the application data in the database
specified by `DATABASE_URL`, then leaves test data behind. Use a separate disposable
database with migrations applied; do not run it against data you want to keep.
