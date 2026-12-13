import type { IMitraRepository } from "@/domain/master/ports/IMitraRepository";
import type { MitraPenerima } from "@/domain/pangan/PanganTypes";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";
import { HttpMasterRepository } from "./HttpMasterRepository";

export class HttpMitraRepository
  extends HttpMasterRepository<MitraPenerima>
  implements IMitraRepository
{
  constructor(http: IHttpClient) {
    super(http, "/mitra-penerima");
  }
}
