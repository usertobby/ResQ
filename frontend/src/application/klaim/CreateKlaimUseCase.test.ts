import { describe, expect, it, mock } from "bun:test";
import { DomainError } from "@/domain/errors/DomainError";
import type { CreateKlaimInput } from "@/domain/klaim/KlaimContracts";
import type { KlaimPangan } from "@/domain/klaim/KlaimTypes";
import type { IKlaimRepository } from "@/domain/klaim/ports/IKlaimRepository";
import { CreateKlaimUseCase } from "./CreateKlaimUseCase";

const created = { id: 25, nomorKlaim: "KLM-0025" } as KlaimPangan;

function setup() {
  const create = mock(async (_input: CreateKlaimInput) => created);
  const repository = { create } as unknown as IKlaimRepository;
  return { create, useCase: new CreateKlaimUseCase(repository) };
}

async function captureError(promise: Promise<unknown>): Promise<DomainError> {
  try {
    await promise;
  } catch (error) {
    return error as DomainError;
  }
  throw new Error("Seharusnya gagal validasi.");
}

describe("CreateKlaimUseCase", () => {
  it("mengirim klaim multi-batch yang valid", async () => {
    const { create, useCase } = setup();
    const input: CreateKlaimInput = {
      prioritas: "REGULER",
      catatanKebutuhan: "  Makan malam panti  ",
      items: [
        { batchId: 1, jumlahPorsi: 5 },
        { batchId: 2, jumlahPorsi: 3 },
      ],
    };
    const result = await useCase.execute(input);
    expect(create).toHaveBeenCalledWith({ ...input, catatanKebutuhan: "Makan malam panti" });
    expect(result.id).toBe(25);
  });

  it("menolak klaim tanpa item", async () => {
    const { create, useCase } = setup();
    const error = await captureError(useCase.execute({ prioritas: "REGULER", items: [] }));
    expect(error.status).toBe(400);
    expect(error.details?.[0]?.field).toBe("items");
    expect(create).not.toHaveBeenCalled();
  });

  it("menolak batch ganda, porsi kurang dari 1, dan DARURAT tanpa alasan minimal 5 karakter", async () => {
    const { create, useCase } = setup();
    const error = await captureError(
      useCase.execute({
        prioritas: "DARURAT",
        catatanKebutuhan: "  ",
        items: [
          { batchId: 1, jumlahPorsi: 2 },
          { batchId: 1, jumlahPorsi: 0 },
        ],
      }),
    );
    expect(error.code).toBe("VALIDATION_ERROR");
    expect(error.details?.map((item) => item.field)).toEqual([
      "items.1.batchId",
      "items.1.jumlahPorsi",
      "catatanKebutuhan",
    ]);
    expect(create).not.toHaveBeenCalled();
  });
});
