import { cookies } from "next/headers";
import { FetchHttpClient } from "./FetchHttpClient";
import type { HttpRequestOptions, IHttpClient } from "./IHttpClient";

const AUTH_COOKIE_NAME = "resq_token";

// Adapter HTTP khusus Server Components: meneruskan httpOnly cookie ke Express BE
export class ServerFetchHttpClient implements IHttpClient {
  private readonly inner: FetchHttpClient;

  constructor(baseUrl: string) {
    this.inner = new FetchHttpClient(baseUrl);
  }

  async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    const cookieStore = await cookies();
    const token = cookieStore.get(AUTH_COOKIE_NAME)?.value;

    return this.inner.request<T>(path, {
      ...options,
      cache: options.cache ?? "no-store",
      headers: {
        ...(token ? { Cookie: `${AUTH_COOKIE_NAME}=${token}` } : {}),
        ...options.headers,
      },
    });
  }
}
