import { describe, expect, it, mock } from "bun:test";
import type { KlaimListQuery, KlaimListResult } from "@/domain/klaim/KlaimContracts";
import type { IKlaimRepository } from "@/domain/klaim/ports/IKlaimRepository";
import { ListKlaimUseCase } from "./ListKlaimUseCase";

const empty: KlaimListResult = { data: [], meta: { total: 24, page: 1, limit: 10, totalPages: 3 } };

function fakeRepository() {
  return { list: mock(async (_query: KlaimListQuery) => empty) } as unknown as IKlaimRepository & {
    list: ReturnType<typeof mock>;
  };
}

describe("ListKlaimUseCase", () => {
  it("memakai limit 10 dan halaman 1 secara default", async () => {
    const repository = fakeRepository();
    await new ListKlaimUseCase(repository).execute({ status: "DIAJUKAN" });
    expect(repository.list).toHaveBeenCalledWith({ status: "DIAJUKAN", page: 1, limit: 10 });
  });

  it("meneruskan filter, sort, dan halaman ke repository", async () => {
    const repository = fakeRepository();
    const query: KlaimListQuery = {
      search: "roti",
      prioritas: "DARURAT",
      kategoriId: 2,
      sortBy: "nomorKlaim",
      sortOrder: "asc",
      page: 3,
    };
    const result = await new ListKlaimUseCase(repository).execute(query);
    expect(repository.list).toHaveBeenCalledWith({ ...query, limit: 10 });
    expect(result.meta.totalPages).toBe(3);
  });

  it("menormalkan halaman tidak valid menjadi 1", async () => {
    const repository = fakeRepository();
    await new ListKlaimUseCase(repository).execute({ page: 0 });
    expect(repository.list).toHaveBeenCalledWith({ page: 1, limit: 10 });
  });
});
