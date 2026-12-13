import type { KriteriaKelayakan } from "../../pangan/PanganTypes";
import type { KlaimOptions } from "../OptionsTypes";

export interface IOptionsRepository {
  getKlaimOptions(): Promise<KlaimOptions>;
  getKriteriaKelayakan(): Promise<KriteriaKelayakan[]>;
}
