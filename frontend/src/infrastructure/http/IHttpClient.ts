export interface HttpRequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
}

export interface IHttpClient {
  request<T>(path: string, options?: HttpRequestOptions): Promise<T>;
}
