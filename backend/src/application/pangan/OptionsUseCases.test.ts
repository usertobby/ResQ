import { expect, it } from "bun:test";
import { GetKlaimOptionsUseCase } from "./OptionsUseCases";

it("menyediakan opsi Belum diperiksa untuk filter katalog", async () => {
  const { hasilQc, qcFilterOptions } = await new GetKlaimOptionsUseCase().execute();
  expect(hasilQc.map(({ value }) => value)).toEqual(["LULUS", "GAGAL"]);
  expect(qcFilterOptions).toEqual([...hasilQc, { value: "BELUM", label: "Belum diperiksa" }]);
});
