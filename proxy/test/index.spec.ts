import { env, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

// Typed Request, as the Workers runtime expects.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

async function call(request: Request): Promise<Response> {
	const ctx = createExecutionContext();
	const response = await worker.fetch(new IncomingRequest(request), env, ctx);
	await waitOnExecutionContext(ctx);
	return response;
}

afterEach(() => vi.unstubAllGlobals());

describe("proxy worker", () => {
	it("answers OPTIONS with 204 and CORS headers", async () => {
		const res = await call(new Request("https://example.com/suggest", { method: "OPTIONS" }));
		expect(res.status).toBe(204);
		expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
	});

	it("rejects non-POST requests with 405 (and CORS)", async () => {
		const res = await call(new Request("https://example.com/suggest"));
		expect(res.status).toBe(405);
		expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
	});

	it("returns 401 without an Authorization header", async () => {
		const res = await call(new Request("https://example.com/suggest", { method: "POST", body: "{}" }));
		expect(res.status).toBe(401);
		expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
	});

	it("fails closed (401) when the server is unreachable; never calls Anthropic", async () => {
		// Mock global fetch so no real network or LLM call happens.
		const fetchMock = vi.fn().mockRejectedValue(new Error("server down"));
		vi.stubGlobal("fetch", fetchMock);

		const res = await call(
			new Request("https://example.com/suggest", {
				method: "POST",
				headers: { Authorization: "Bearer abc" },
				body: JSON.stringify({ ingredients: ["egg"] }),
			}),
		);

		expect(res.status).toBe(401);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(String(fetchMock.mock.calls[0][0])).toContain("/me/check");
	});
});
