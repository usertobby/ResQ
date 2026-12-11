# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Donatur:** food businesses that record their surplus batches and follow their quality checks and distribution status.
- **Admin Foodbank:** operators who maintain master data, independently assess food safety, process claims, and monitor overall operations.
- **Mitra penerima:** partner organizations that browse eligible food, request one or more batches, confirm pickup, or cancel their own claims.

## Product Purpose

ResQ coordinates the rescue and distribution of surplus food, from a donor recording a batch through independent food-safety checks and a recipient's pickup. Success means eligible food reaches recipient organizations through a traceable process that protects stock, food safety, and recipient quotas.

## Positioning

ResQ connects multi-batch food claims to four independent eligibility checks, role-controlled status transitions, recipient quotas, stock changes, and a distribution audit trail. These controls make food rescue an operational workflow rather than an untracked exchange.

## Operating Context

Donors, foodbank operators, and recipient organizations use a shared web application to coordinate surplus batches and claims. The workflow includes recording batches, checking packaging, aroma, temperature, and visual condition, reviewing claims, preparing approved portions, arranging pickup, and recording status changes.

## Capabilities and Constraints

- The product has three roles: `DONATUR`, `ADMIN_FOODBANK`, and `MITRA_PENERIMA`, with ownership and action boundaries defined in the root, backend, and frontend PRDs.
- The specified workflow includes batch management, four-criterion food quality checks, multi-batch `REGULER` or `DARURAT` claims, quota checks, atomic stock deduction and eligible restocking, dashboards, and distribution logs.
- The frontend is a Next.js 15 App Router web application using React 19, TypeScript, Tailwind CSS v4, and Recharts. It communicates with an Express 5 and Prisma 6 backend backed by PostgreSQL 16.
- Both applications follow the repository's strict clean architecture rules. The frontend uses the `httpOnly` `resq_token` cookie and backend API; local development uses `localhost` on ports 3000 and 4000.
- The PRDs describe the intended application. The current frontend source contains a foundational public home page and shared shell; PRD-listed operational routes are product requirements and should not be represented as already implemented without checking the code.

## Evidence on Hand

- Product and workflow requirements: `PRD.md`, `backend/PRD.md`, and `frontend/PRD.md`.
- Role and data model references: `docs/erd.svg` and `docs/state-machine.svg`.
- Current frontend entry points: `frontend/src/app/page.tsx`, `frontend/src/app/layout.tsx`, and `frontend/src/app/globals.css`.
- Demo accounts and local setup: `README.md`.

## Product Principles

- Food-safety decisions are recorded by an independent foodbank operator.
- Claims and stock changes follow explicit status and ownership rules.
- A failed condition in an atomic operation must not leave partial stock or claim changes.
- Each role sees actions appropriate to its responsibilities and ownership.
- Operational status and history remain traceable across pages.
- The Admin dashboard prioritizes QC, claims, stock risks, and the next required action.
- Users should recognize a batch's safety and claim status without needing to infer them from color or search multiple pages.
