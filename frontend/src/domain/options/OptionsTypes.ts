import type { SelectOption } from "../common/CommonTypes";

export interface KlaimOptions {
  status: SelectOption[];
  prioritas: SelectOption[];
  hasilQc: SelectOption[];
  qcFilterOptions: SelectOption[];
  satuan: SelectOption[];
  sortOptions: SelectOption[];
}
