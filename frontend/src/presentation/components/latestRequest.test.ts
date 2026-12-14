import { expect, test } from "bun:test";
import { createLatestRequest } from "./latestRequest";

test("hanya respons permintaan terbaru yang boleh memperbarui tampilan", async () => {
  const requests = createLatestRequest();
  let resolveOld!: (value: string) => void;
  let resolveNew!: (value: string) => void;
  let displayed = "";
  const load = async (promise: Promise<string>) => {
    const isLatest = requests.start();
    const value = await promise;
    if (isLatest()) displayed = value;
  };
  const oldRequest = load(new Promise((resolve) => { resolveOld = resolve; }));
  const newRequest = load(new Promise((resolve) => { resolveNew = resolve; }));
  resolveNew("filter baru");
  await newRequest;
  resolveOld("filter lama");
  await oldRequest;
  expect(displayed).toBe("filter baru");
  const isLatest = requests.start();
  requests.invalidate();
  expect(isLatest()).toBe(false);
});
