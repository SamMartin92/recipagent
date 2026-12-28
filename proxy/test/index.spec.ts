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
		expect(String(fetchMock.mock.calls[1][1].body)).toContain("Chopping level");
	});

	it.each([
		{ label: "4", extra: { chopping: 4 } },
		{ label: "missing", extra: {} },
		{ label: "out of range (9)", extra: { chopping: 9 } },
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
		expect(String(fetchMock.mock.calls[1][1].body)).not.toContain("Chopping level");
	});
});

describe("proxy worker /chat", () => {
	// One Anthropic server-sent event, as it appears on the wire.
	const sse = (data: { type: string; [key: string]: unknown }) => `event: ${data.type}\ndata: ${JSON.stringify(data)}\n\n`;
	const delta = (text: string) => sse({ type: "content_block_delta", delta: { type: "text_delta", text } });
	const stop = sse({ type: "message_stop" });

	// A fake Anthropic reply that arrives in the given network chunks.
	function sseResponse(chunks: string[]): Response {
		const encoder = new TextEncoder();
		const body = new ReadableStream({
			start(controller) {
				for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
				controller.close();
			},
		});
		return new Response(body, { headers: { "Content-Type": "text/event-stream" } });
	}

	function mockAnthropic(reply: Response) {
		const fetchMock = vi
			.fn()
			.mockResolvedValueOnce(new Response("ok", { status: 200 })) // /me/check
			.mockResolvedValueOnce(reply); // Anthropic
		vi.stubGlobal("fetch", fetchMock);
		return fetchMock;
	}

	function chat(extra: object): Promise<Response> {
		return call(
			new Request("https://example.com/chat", {
				method: "POST",
				headers: { Authorization: "Bearer abc" },
				body: JSON.stringify({
					recipe: { title: "Omelette", steps: ["Cook."] },
					ingredients: ["egg"],
					messages: [{ role: "user", content: "Serve 4?" }],
					...extra,
				}),
			}),
		);
	}

	it("streams the reply as text, even when an event is split across chunks", async () => {
		const wire = sse({ type: "ping" }) + delta("Yes, ") + delta("use 8 eggs.") + stop;
		const middle = wire.indexOf("8 eggs"); // cuts the second delta in half
		const fetchMock = mockAnthropic(sseResponse([wire.slice(0, middle), wire.slice(middle)]));

		const res = await chat({ stream: true });

		expect(res.status).toBe(200);
		expect(res.headers.get("Access-Control-Allow-Origin")).toBe("*");
		expect(res.headers.get("Content-Type")).toContain("text/plain");
		expect(await res.text()).toBe("Yes, use 8 eggs.");
		expect(JSON.parse(fetchMock.mock.calls[1][1].body).stream).toBe(true);
	});

	it("fails the stream on an error event", async () => {
		const error = sse({ type: "error", error: { message: "Overloaded" } });
		mockAnthropic(sseResponse([delta("Yes"), error]));

		const res = await chat({ stream: true });

		await expect(res.text()).rejects.toThrow();
	});

	it("fails a stream that ends without message_stop", async () => {
		mockAnthropic(sseResponse([delta("Yes")]));

		const res = await chat({ stream: true });

		await expect(res.text()).rejects.toThrow();
	});

	it("returns { message } when stream is not asked for", async () => {
		mockAnthropic(Response.json({ content: [{ type: "text", text: "Yes." }] }));

		const res = await chat({});

		expect(await res.json()).toEqual({ message: "Yes." });
	});
});
