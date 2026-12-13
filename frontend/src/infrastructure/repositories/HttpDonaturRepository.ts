import type { IDonaturRepository } from "@/domain/master/ports/IDonaturRepository";
import type { Donatur } from "@/domain/pangan/PanganTypes";
import type { IHttpClient } from "@/infrastructure/http/IHttpClient";
import { HttpMasterRepository } from "./HttpMasterRepository";

export class HttpDonaturRepository
  extends HttpMasterRepository<Donatur>
  implements IDonaturRepository
{
  constructor(http: IHttpClient) {
    super(http, "/donatur");
  }
}
