import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LocalDocumentParser } from "@cursada/adapter-parser";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function flat(text: string): string {
  return text.replace(/\s+/g, " ").toLowerCase();
}

type GoldenRow = {
  id: string;
  materia: string;
  question: string;
  anchor: string;
  expect: { filename: string; pagina: number } | { abstain: true };
};

describe("taller", () => {
  it("la frase de cada pregunta está solo en la página esperada", async () => {
    const golden = JSON.parse(await readFile(join(root, "golden/taller.json"), "utf8")) as GoldenRow[];
    const pdf = new Uint8Array(await readFile(join(root, "fixtures/taller.pdf")));
    const pages = await new LocalDocumentParser().parse(pdf, "taller.pdf");

    expect(pages).toHaveLength(12);
    const sources = golden.filter((row) => !("abstain" in row.expect));
    const abstentions = golden.filter((row) => "abstain" in row.expect);
    expect(sources).toHaveLength(12);
    expect(abstentions).toHaveLength(5);

    for (const row of golden) {
      expect(row.materia).toBe("taller");
    }

    for (const row of sources) {
      if ("abstain" in row.expect) {
        continue;
      }
      expect(flat(row.question).includes(flat(row.anchor))).toBe(false);
      expect(row.expect.filename).toBe("taller.pdf");
      const hits = pages.filter((page) => flat(page.text).includes(flat(row.anchor)));
      expect(hits.map((page) => page.pagina)).toEqual([row.expect.pagina]);
    }

    for (const row of abstentions) {
      expect(flat(row.question).includes(flat(row.anchor))).toBe(true);
      expect(pages.some((page) => flat(page.text).includes(flat(row.anchor)))).toBe(false);
    }
  });
});
