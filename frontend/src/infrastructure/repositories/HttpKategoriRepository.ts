import type { IKategoriRepository } from "@/domain/master/ports/IKategoriRepository";
import type { KategoriPangan } from "@/domain/pangan/PanganTypes";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";
import { HttpMasterRepository } from "./HttpMasterRepository";

export class HttpKategoriRepository
  extends HttpMasterRepository<KategoriPangan>
  implements IKategoriRepository
{
  constructor(http: IHttpClient) {
    super(http, "/kategori-pangan");
  }
}
