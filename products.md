# Product Guide: ResQ

This guide explains the product in repository terms. The structured product record used by Impeccable is [PRODUCT.md](PRODUCT.md); keep that file as the canonical product-truth record and update this guide when a product requirement changes.

## What ResQ Does

ResQ is a community foodbank system for coordinating surplus food from a donor's batch entry to a recipient organization's pickup. It combines independent food-safety checks, multi-batch claims, quota handling, stock control, and an audit trail so operators can see what is safe, what is reserved, and what needs action.

## People and Responsibilities

| Role | Main work | Important boundary |
| --- | --- | --- |
| `DONATUR` | Record and manage surplus batches from their own business; follow QC and distribution progress. | Cannot fill or change their own QC results or change claim status. |
| `ADMIN_FOODBANK` | Maintain categories, donors, and recipient partners; assess QC; review claims; monitor operations. | QC remains an independent foodbank decision. |
| `MITRA_PENERIMA` | Browse eligible batches; request food as `REGULER` or `DARURAT`; confirm pickup or cancel their own claim. | Can access only claims tied to their own recipient account and cannot administer master data. |

## Main Workflow

1. A donor or foodbank operator records a surplus batch with its category, available portions, and consumption deadline.
2. A foodbank admin records four independent checks: `KEMASAN_UTUH`, `AROMA_NORMAL`, `SUHU_AMAN`, and `VISUAL_LAYAK`.
3. A recipient partner submits a claim containing one or more batches and a priority.
4. An admin verifies the claim, then approves it for preparation only if every batch is in date, passes all four checks, has enough stock, and respects the partner's daily quota. `DARURAT` claims may exceed quota under the documented override rule; safety, expiry, and stock rules still apply.
5. The recipient confirms pickup, or an eligible cancellation restores stock atomically. Every claim creation and status change is logged.

The claim lifecycle uses six statuses: `DIAJUKAN`, `DIVERIFIKASI`, `DISETUJUI_DISIAPKAN`, `DIAMBIL_MITRA`, `DITOLAK`, and `DIBATALKAN`. `DIAMBIL_MITRA`, `DITOLAK`, and `DIBATALKAN` are terminal. See [`docs/state-machine.svg`](docs/state-machine.svg) for allowed transitions and actions.

## Product Surfaces

The frontend PRD defines a public overview and login, a cross-role monitoring dashboard, a searchable and filterable claim list, claim creation and detail, a batch catalog with role-specific actions, and admin-only master data pages. The dashboard is meant to show cross-page claim totals, stock by category, urgent batch warnings, and recent distribution logs; it refreshes every ten seconds.

See [`frontend/PRD.md`](frontend/PRD.md) for route and role details and [`backend/PRD.md`](backend/PRD.md) for the API contract, transaction rules, and required scenarios.

## Product and Technical Boundaries

- The backend is an Express 5 and Prisma 6 API backed by PostgreSQL 16.
- The frontend uses Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4, and Recharts.
- Both applications follow the strict clean architecture boundaries in their `AGENTS.md` files.
- Authentication uses the `httpOnly` `resq_token` cookie with Bearer-token fallback. Local development must use `localhost:3000` and `localhost:4000` for the cookie flow.
- Dropdown options come from the backend; frontend hardcoded option lists are disallowed.

## What Exists Today

The repository currently contains a foundational public home page, shared application shell, authentication provider, status badges, and common loading, empty, and error states. The operational routes and workflows described in the PRDs are the product specification; check their source implementation before describing them as shipped.

## Source Documents

- Product overview: [`PRD.md`](PRD.md)
- Architecture and contribution constraints: [`AGENTS.md`](AGENTS.md)
- Backend requirements: [`backend/PRD.md`](backend/PRD.md)
- Frontend requirements: [`frontend/PRD.md`](frontend/PRD.md)
- Data model and state machine: [`docs/erd.svg`](docs/erd.svg) and [`docs/state-machine.svg`](docs/state-machine.svg)
- Initial visual direction: [`DESIGN.md`](DESIGN.md)
