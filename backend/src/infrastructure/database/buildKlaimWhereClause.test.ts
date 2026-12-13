import { describe, expect, it } from "bun:test";
import { AuthUser } from "../../domain/auth/AuthUser";
import { buildKlaimWhereClause } from "./buildKlaimWhereClause";

const admin = new AuthUser({
  id: 1, nama: "Admin", email: "admin@resq.id", role: "ADMIN_FOODBANK",
  donaturId: null, mitraPenerimaId: null,
});
const donatur = new AuthUser({ ...admin.toProps(), id: 2, role: "DONATUR", donaturId: 5 });
const mitra = new AuthUser({ ...admin.toProps(), id: 3, role: "MITRA_PENERIMA", mitraPenerimaId: 8 });

describe("buildKlaimWhereClause", () => {
  it("mengembalikan filter kosong untuk ADMIN_FOODBANK tanpa filter", () => {
    expect(buildKlaimWhereClause({}, admin)).toEqual({});
  });

  it("mengisolasi MITRA_PENERIMA dan DONATUR ke entitasnya serta memblokir filter milik pihak lain", () => {
    expect(buildKlaimWhereClause({}, mitra)).toEqual({ AND: [{ mitraPenerimaId: 8 }] });
    expect(buildKlaimWhereClause({ mitraPenerimaId: 99 }, mitra)).toEqual({ id: -1 });

    expect(buildKlaimWhereClause({}, donatur)).toEqual({
      AND: [{ details: { some: { batch: { donaturId: 5 } } } }],
    });
    expect(buildKlaimWhereClause({ donaturId: 99 }, donatur)).toEqual({ id: -1 });
  });

  it("membangun klausa AND untuk filter status, prioritas, kategoriId, dan search", () => {
    const where = buildKlaimWhereClause(
      { status: "DIAJUKAN", prioritas: "DARURAT", kategoriId: 2, search: "roti" },
      admin,
    );
    expect(where.AND).toHaveLength(4);
  });
});
