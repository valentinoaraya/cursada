import { createOpenAI } from "@ai-sdk/openai";
import type { LlmProvider, RetrievedPassage } from "@cursada/core";
import { streamText, type LanguageModel } from "ai";

const ollamaBaseUrl = process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434/v1";
const defaultChatModel = process.env.OLLAMA_CHAT_MODEL ?? "llama3.2";
const geminiOpenAiBaseUrl = "https://generativelanguage.googleapis.com/v1beta/openai/";
const defaultGeminiChatModel = "gemini-3.8-flash";

export type ChatEnv = {
  CHAT_PROVIDER?: string;
  OLLAMA_BASE_URL?: string;
  OLLAMA_CHAT_MODEL?: string;
  GEMINI_API_KEY?: string;
  GOOGLE_GENERATIVE_AI_API_KEY?: string;
  GEMINI_CHAT_MODEL?: string;
};

export function createOllamaChatModel(
  modelId: string = defaultChatModel,
  baseURL: string = ollamaBaseUrl,
): LanguageModel {
  // Ollama habla Chat Completions, no Responses API.
  return createOpenAI({
    baseURL,
    apiKey: "ollama",
  }).chat(modelId);
}

export function createChatModel(env: ChatEnv = process.env): LanguageModel {
  const provider = (env.CHAT_PROVIDER ?? "ollama").trim().toLowerCase();
  if (provider === "gemini") {
    return createGeminiChatModel(env);
  }
  if (provider !== "ollama") {
    throw new Error(`CHAT_PROVIDER desconocido: ${provider}`);
  }
  return createOllamaChatModel(
    orDefault(env.OLLAMA_CHAT_MODEL, "llama3.2"),
    orDefault(env.OLLAMA_BASE_URL, ollamaBaseUrl),
  );
}

function createGeminiChatModel(env: ChatEnv): LanguageModel {
  const apiKey = (env.GEMINI_API_KEY ?? env.GOOGLE_GENERATIVE_AI_API_KEY ?? "").trim();
  if (apiKey === "") {
    throw new Error("CHAT_PROVIDER=gemini exige GEMINI_API_KEY");
  }
  return createOpenAI({
    baseURL: geminiOpenAiBaseUrl,
    apiKey,
  }).chat(orDefault(env.GEMINI_CHAT_MODEL, defaultGeminiChatModel));
}

function orDefault(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim() ?? "";
  return trimmed === "" ? fallback : trimmed;
}

export class AiSdkLlmProvider implements LlmProvider {
  constructor(private readonly model: LanguageModel = createChatModel()) {}

  async answer(input: { question: string; passages: RetrievedPassage[] }) {
    const context = input.passages
      .map(
        (passage) =>
          `Archivo: ${passage.filename}, página ${passage.pagina}\n${passage.text}`,
      )
      .join("\n\n---\n\n");

    const result = streamText({
      model: this.model,
      maxRetries: 0,
      system:
        "Respondé en español usando solo el material provisto. No inventes información fuera de esos pasajes.",
      prompt: `Material:\n${context}\n\nPregunta: ${input.question}`,
    });

    const citations = uniqueCitations(
      input.passages.map((passage) => ({
        filename: passage.filename,
        pagina: passage.pagina,
      })),
    );

    return { stream: textOrFail(result.textStream, result.text), citations };
  }
}

async function* textOrFail(
  stream: AsyncIterable<string>,
  finished: PromiseLike<string>,
): AsyncGenerator<string> {
  for await (const chunk of stream) {
    yield chunk;
  }
  await finished;
}

function uniqueCitations(citations: Array<{ filename: string; pagina: number }>) {
  const seen = new Set<string>();
  return citations.filter((citation) => {
    const key = `${citation.filename}:${citation.pagina}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}
