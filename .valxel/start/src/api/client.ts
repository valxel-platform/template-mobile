/**
 * A typed client for the product's API. The contract test (client.pact.test.ts) pins what this
 * client relies on, so the API cannot break it without its own pipeline failing first. Store
 * builds stay installed for months: the API must keep answering every version still supported.
 *
 * Reads go straight to the API. Changes go through the outbox (../outbox), which keeps them on
 * the device until the API accepts them, so they survive no signal, restarts and retries: a change
 * is an outbox command ({ method, path, body, record, label }), one record's changes in order.
 */
import { ApiError, type Http } from "./http";

export interface ApiClient {
  /** GET a path on the API (e.g. `/api/v1/intakes?limit=10`); anything but a 200 is an ApiError. */
  get<T>(path: string): Promise<T>;
}

export function createApiClient(http: Http): ApiClient {
  async function get<T>(path: string): Promise<T> {
    const response = await http.send({ method: "GET", path });
    if (response.status !== 200) throw ApiError.from(response, `GET ${path.replace(/\?.*/, "")}`);
    return response.body as T;
  }
  return { get };
}
