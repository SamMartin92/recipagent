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

	it("tells the model the pots/pans limit on /suggest", async () => {
		const suggestions = [1, 2, 3].map((n) => ({ title: `Dish ${n}`, description: "Tasty.", minutes: 10 }));
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("ok", { status: 200 })) // /me/check
			.mockResolvedValueOnce(Response.json({ content: [{ type: "tool_use", input: { suggestions } }] })); // Anthropic
		vi.stubGlobal("fetch", fetchMock);

		const res = await call(
			new Request("https://example.com/suggest", {
				method: "POST",
				headers: { Authorization: "Bearer abc" },
				body: JSON.stringify({ ingredients: ["egg"], maxPots: 2 }),
			}),
		);

		expect(res.status).toBe(200);
		expect(String(fetchMock.mock.calls[1][0])).toContain("anthropic.com");
		expect(String(fetchMock.mock.calls[1][1].body)).toContain("at most 2 pots");
	});

	it.each([{ label: "out of range", extra: { maxPots: 9 } }, { label: "missing", extra: {} }])(
		"adds no pots/pans line to the prompt when maxPots is $label",
		async ({ extra }) => {
			const suggestions = [1, 2, 3].map((n) => ({ title: `Dish ${n}`, description: "Tasty.", minutes: 10 }));
			const fetchMock = vi
				.fn()
				.mockResolvedValueOnce(new Response("ok", { status: 200 })) // /me/check
				.mockResolvedValueOnce(Response.json({ content: [{ type: "tool_use", input: { suggestions } }] })); // Anthropic
			vi.stubGlobal("fetch", fetchMock);

			const res = await call(
				new Request("https://example.com/suggest", {
					method: "POST",
					headers: { Authorization: "Bearer abc" },
					body: JSON.stringify({ ingredients: ["egg"], ...extra }),
				}),
			);

			expect(res.status).toBe(200);
			expect(String(fetchMock.mock.calls[1][1].body)).not.toContain("Use at most");
		},
	);

	it("tells the model there is no oven on /suggest when oven is false", async () => {
		const suggestions = [1, 2, 3].map((n) => ({ title: `Dish ${n}`, description: "Tasty.", minutes: 10 }));
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("ok", { status: 200 })) // /me/check
			.mockResolvedValueOnce(Response.json({ content: [{ type: "tool_use", input: { suggestions } }] })); // Anthropic
		vi.stubGlobal("fetch", fetchMock);

		const res = await call(
			new Request("https://example.com/suggest", {
				method: "POST",
				headers: { Authorization: "Bearer abc" },
				body: JSON.stringify({ ingredients: ["egg"], oven: false }),
			}),
		);

		expect(res.status).toBe(200);
		expect(String(fetchMock.mock.calls[1][1].body)).toContain("No oven");
	});

	it.each([{ label: "true", extra: { oven: true } }, { label: "missing", extra: {} }])(
		"adds no oven line to the prompt when oven is $label",
		async ({ extra }) => {
			const suggestions = [1, 2, 3].map((n) => ({ title: `Dish ${n}`, description: "Tasty.", minutes: 10 }));
			const fetchMock = vi
				.fn()
				.mockResolvedValueOnce(new Response("ok", { status: 200 })) // /me/check
				.mockResolvedValueOnce(Response.json({ content: [{ type: "tool_use", input: { suggestions } }] })); // Anthropic
			vi.stubGlobal("fetch", fetchMock);

			const res = await call(
				new Request("https://example.com/suggest", {
					method: "POST",
					headers: { Authorization: "Bearer abc" },
					body: JSON.stringify({ ingredients: ["egg"], ...extra }),
				}),
			);

			expect(res.status).toBe(200);
			expect(String(fetchMock.mock.calls[1][1].body)).not.toContain("No oven");
		},
	);

	it("tells the model the chopping level on /suggest when chopping is 1", async () => {
		const suggestions = [1, 2, 3].map((n) => ({ title: `Dish ${n}`, description: "Tasty.", minutes: 10 }));
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("ok", { status: 200 })) // /me/check
			.mockResolvedValueOnce(Response.json({ content: [{ type: "tool_use", input: { suggestions } }] })); // Anthropic
		vi.stubGlobal("fetch", fetchMock);

		const res = await call(
			new Request("https://example.com/suggest", {
				method: "POST",
				headers: { Authorization: "Bearer abc" },
				body: JSON.stringify({ ingredients: ["egg"], chopping: 1 }),
			}),
		);

		expect(res.status).toBe(200);
		expect(String(fetchMock.mock.calls[1][1].body)).toContain("Chopping: minimal");
	});

	it.each([
		{ label: "4 (no limit)", extra: { chopping: 4 } },
		{ label: "out of range", extra: { chopping: 9 } },
		{ label: "missing", extra: {} },
	])("adds no chopping line to the prompt when chopping is $label", async ({ extra }) => {
		const suggestions = [1, 2, 3].map((n) => ({ title: `Dish ${n}`, description: "Tasty.", minutes: 10 }));
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("ok", { status: 200 })) // /me/check
			.mockResolvedValueOnce(Response.json({ content: [{ type: "tool_use", input: { suggestions } }] })); // Anthropic
		vi.stubGlobal("fetch", fetchMock);

		const res = await call(
			new Request("https://example.com/suggest", {
				method: "POST",
				headers: { Authorization: "Bearer abc" },
				body: JSON.stringify({ ingredients: ["egg"], ...extra }),
			}),
		);

		expect(res.status).toBe(200);
		expect(String(fetchMock.mock.calls[1][1].body)).not.toContain("Chopping:");
	});
});
