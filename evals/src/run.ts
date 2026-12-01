import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AiSdkEmbeddingProvider,
  AiSdkLlmProvider,
  createChatModel,
  createOllamaEmbeddingClient,
} from "@cursada/adapter-llm";
import { LocalDocumentParser } from "@cursada/adapter-parser";
import { PgVectorChunkStore } from "@cursada/adapter-pgvector";
import { AskQuestion, IngestDocument } from "@cursada/core";
import { scoreEval, type EvalObservation, type GoldenExpect, type PassageRef } from "./score.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const evalUserId = "eval";
const materia = process.env.EVAL_MATERIA ?? "taller";
const unidad = "1";
const filename = process.env.EVAL_FILENAME ?? "taller.pdf";
const goldenPath = process.env.EVAL_GOLDEN ?? join(root, "golden/taller.json");
const pdfPath = process.env.EVAL_PDF ?? join(root, "fixtures/taller.pdf");

type GoldenFileExpect = { filename: string; pagina: number } | { abstain: true };

type GoldenItem = {
  id: string;
  materia: string;
  question: string;
  expect: GoldenFileExpect;
};

const databaseUrl = process.env.DATABASE_URL ?? "";
if (databaseUrl.trim() === "") {
  console.error("Falta DATABASE_URL. La corrida usa Postgres, no los fakes de los tests.");
  process.exit(1);
}

const golden = parseGolden(JSON.parse(await readFile(goldenPath, "utf8")));
const pdf = new Uint8Array(await readFile(pdfPath));
const store = await PgVectorChunkStore.connect(databaseUrl);
const embeddings = new AiSdkEmbeddingProvider(createOllamaEmbeddingClient());
const chat = createChatModel();
const chatModelId = typeof chat === "string" ? chat : chat.modelId;
const ingest = new IngestDocument(
  new LocalDocumentParser(),
  embeddings,
  store,
  { now: () => new Date() },
  { next: () => randomUUID() },
);
const ask = new AskQuestion(embeddings, store, new AiSdkLlmProvider(chat));
const pauseMs = evalGapMs(process.env);

try {
  const indexed = await ingest.execute({
    userId: evalUserId,
    materia,
    unidad,
    filename,
    content: pdf,
  });
  console.log(
    indexed.alreadyIndexed
      ? `Ya estaba indexado (${indexed.documentId}).`
      : `Indexado: ${indexed.chunkCount} páginas.`,
  );

  const observations: EvalObservation[] = [];
  const answers = new Map<string, string>();
  let latencyMs = 0;
  for (const item of golden) {
    const started = Date.now();
    const vectors = await embeddings.embed([item.question]);
    const retrieved = await store.search({
      userId: evalUserId,
      materia: item.materia,
      question: item.question,
      questionEmbedding: vectors[0] ?? [],
    });
    let answer = "";
    let abstained = false;
    let citations: PassageRef[] = [];
    try {
      const result = await ask.execute({
        userId: evalUserId,
        materia: item.materia,
        question: item.question,
      });
      abstained = result.kind === "abstain";
      if (result.kind === "answer") {
        citations = result.citations.map(refOf);
        for await (const chunk of result.stream) {
          answer += chunk;
        }
      }
    } catch (error) {
      answer = error instanceof Error ? error.message : "error";
    }
    const elapsed = Date.now() - started;
    latencyMs += elapsed;
    observations.push({
      id: item.id,
      expect: toExpect(item.expect),
      retrieved: retrieved.map(refOf),
      abstained,
      citations,
    });
    answers.set(item.id, answer.trim());
    const remaining = pauseMs - elapsed;
    if (!abstained && remaining > 0) {
      await delay(remaining);
    }
  }

  const at1 = scoreEval(observations, 1);
  const at8 = scoreEval(observations, 8);
  printReport(at1, at8, latencyMs, observations.length, chatModelId);
  printMisses(observations, answers);
} finally {
  await store.close();
}

function parseGolden(raw: unknown): GoldenItem[] {
  if (!Array.isArray(raw)) {
    throw new Error("el golden set no es una lista");
  }
  return raw.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("fila inválida");
    }
    const row = item as Record<string, unknown>;
    if (typeof row.id !== "string" || typeof row.question !== "string" || typeof row.materia !== "string") {
      throw new Error("fila sin id, materia o pregunta");
    }
    return {
      id: row.id,
      materia: row.materia,
      question: row.question,
      expect: parseExpect(row.expect),
    };
  });
}

function parseExpect(raw: unknown): GoldenFileExpect {
  if (!raw || typeof raw !== "object") {
    throw new Error("expectativa inválida");
  }
  const expect = raw as Record<string, unknown>;
  if (expect.abstain === true) {
    return { abstain: true };
  }
  if (typeof expect.filename === "string" && typeof expect.pagina === "number") {
    return { filename: expect.filename, pagina: expect.pagina };
  }
  throw new Error("expectativa inválida");
}

function toExpect(expect: GoldenFileExpect): GoldenExpect {
  if ("abstain" in expect) {
    return { kind: "abstain" };
  }
  return { kind: "source", filename: expect.filename, pagina: expect.pagina };
}

function refOf(passage: { filename: string; pagina: number }): PassageRef {
  return { filename: passage.filename, pagina: passage.pagina };
}

function evalGapMs(env: NodeJS.ProcessEnv): number {
  const configured = env.EVAL_GAP_MS?.trim() ?? "";
  if (configured !== "") {
    const parsed = Number(configured);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  }
  return (env.CHAT_PROVIDER ?? "").trim().toLowerCase() === "gemini" ? 15_000 : 0;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function printReport(
  at1: ReturnType<typeof scoreEval>,
  at8: ReturnType<typeof scoreEval>,
  latencyMs: number,
  total: number,
  modelId: string,
) {
  const average = total === 0 ? 0 : Math.round(latencyMs / total);
  console.log(`\n${total} preguntas · usuario ${evalUserId} · materia ${materia} · chat ${modelId}`);
  console.log(`recall@1          ${pct(at1.recallAtK)}  (${at1.recallHits}/${at1.sourceCount})`);
  console.log(`recall@8          ${pct(at8.recallAtK)}  (${at8.recallHits}/${at8.sourceCount})`);
  console.log(`citas a la fuente ${pct(ratio(at8.citationHits, at8.sourceCount))}  (${at8.citationHits}/${at8.sourceCount})`);
  console.log(`abstención        ${pct(ratio(at8.abstainHits, at8.abstainCount))}  (${at8.abstainHits}/${at8.abstainCount})`);
  console.log(`citas válidas     ${pct(ratio(at8.citationsValid, at8.answeredCount))}  (${at8.citationsValid}/${at8.answeredCount})`);
  console.log(`falsas abstenciones ${at8.falseAbstentions}`);
  console.log(`latencia media    ${average} ms`);
}

function printMisses(observations: EvalObservation[], answers: Map<string, string>) {
  const misses = observations.filter((observation) => {
    if (observation.expect.kind === "abstain") {
      return !observation.abstained;
    }
    const top = observation.retrieved[0];
    return !top || top.filename !== observation.expect.filename || top.pagina !== observation.expect.pagina;
  });
  if (misses.length === 0) {
    return;
  }
  console.log("\nSin la fuente en el primer pasaje, o sin abstenerse:");
  for (const miss of misses) {
    if (miss.expect.kind === "abstain") {
      const said = oneLine(answers.get(miss.id) ?? "");
      console.log(`- ${miss.id}: tenía que abstenerse. Contestó: ${said}`);
      continue;
    }
    const top = miss.retrieved[0];
    const got = top ? `${top.filename} p.${top.pagina}` : "nada";
    console.log(`- ${miss.id}: esperaba p.${miss.expect.pagina}, primero vino ${got}`);
  }
}

function oneLine(text: string): string {
  const flat = text.replace(/\s+/g, " ").trim();
  if (flat === "") {
    return "(vacío)";
  }
  return flat.length <= 180 ? flat : `${flat.slice(0, 177)}...`;
}

function ratio(hits: number, total: number): number {
  if (total === 0) {
    return 0;
  }
  return hits / total;
}

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}
