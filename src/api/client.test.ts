import { scriptedHttp } from "../test/fakes";
import { createApiClient } from "./client";
import { ApiError } from "./http";

describe("ApiClient", () => {
  it("reads JSON from the API", async () => {
    const http = scriptedHttp({ status: 200, body: { id: "x-1" } });
    expect(await createApiClient(http).get("/api/v1/things/x-1")).toEqual({ id: "x-1" });
    expect(http.requests[0]).toEqual({ method: "GET", path: "/api/v1/things/x-1" });
  });

  it("raises the API's problem, naming the endpoint without its query", async () => {
    const http = scriptedHttp({ status: 403, body: { title: "Forbidden" } });
    await expect(createApiClient(http).get("/api/v1/things?q=a")).rejects.toMatchObject({
      status: 403,
      endpoint: "GET /api/v1/things",
    });
    await expect(createApiClient(http).get("/api/v1/things")).rejects.toBeInstanceOf(ApiError);
  });
});
