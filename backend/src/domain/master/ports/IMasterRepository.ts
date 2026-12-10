import type { Donatur, KategoriPangan, MitraPenerima } from "../MasterData";

export interface IMasterRepository<T extends { id: number }> {
  list(): Promise<T[]>;
  findById(id: number): Promise<T | null>;
  create(data: Omit<T, "id">): Promise<T>;
  update(id: number, data: Omit<T, "id">): Promise<T>;
  delete(id: number): Promise<void>;
}

export type IKategoriPanganRepository = IMasterRepository<KategoriPangan>;
export type IDonaturRepository = IMasterRepository<Donatur>;
export type IMitraPenerimaRepository = IMasterRepository<MitraPenerima>;
