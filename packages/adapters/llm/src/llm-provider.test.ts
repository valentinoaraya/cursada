import { describe, expect, it } from "vitest";
import { createChatModel } from "./llm-provider.js";

function modelIdOf(model: { modelId?: string } | string): string {
	return typeof model === "string" ? model : (model.modelId ?? "");
}

describe("createChatModel", () => {
	it("sin proveedor usa el chat de Ollama", () => {
		const model = createChatModel({ OLLAMA_CHAT_MODEL: "llama3.2" });

		expect(modelIdOf(model)).toBe("llama3.2");
	});

	it("gemini exige la clave y usa Flash", () => {
		expect(() => createChatModel({ CHAT_PROVIDER: "gemini" })).toThrow(/GEMINI_API_KEY/);

		const model = createChatModel({
			CHAT_PROVIDER: "gemini",
			GEMINI_API_KEY: "test-key",
		});

		expect(modelIdOf(model)).toBe("gemini-3.8-flash");
	});

	it("GEMINI_CHAT_MODEL elige otro modelo", () => {
		const model = createChatModel({
			CHAT_PROVIDER: "gemini",
			GEMINI_API_KEY: "test-key",
			GEMINI_CHAT_MODEL: "gemini-3.5-flash-lite",
		});

		expect(modelIdOf(model)).toBe("gemini-3.5-flash-lite");
	});
});
