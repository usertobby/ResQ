import type { KriteriaKelayakan } from "../../master/MasterData";

export interface IKriteriaKelayakanRepository {
  list(): Promise<KriteriaKelayakan[]>;
}
