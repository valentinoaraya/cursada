import { describe, expect, it } from "vitest";
import { scoreEval } from "./score.js";

const source = {
  id: "humedad",
  expect: { kind: "source" as const, filename: "invernadero.pdf", pagina: 1 },
};

describe("scoreEval", () => {
  it("cuenta recall cuando la página esperada está entre los pasajes recuperados", () => {
    const report = scoreEval(
      [
        {
          ...source,
          retrieved: [
            { filename: "invernadero.pdf", pagina: 2 },
            { filename: "invernadero.pdf", pagina: 1 },
          ],
          abstained: false,
          citations: [{ filename: "invernadero.pdf", pagina: 1 }],
        },
      ],
      8,
    );

    expect(report.recallHits).toBe(1);
    expect(report.sourceCount).toBe(1);
    expect(report.recallAtK).toBe(1);
    expect(report.citationHits).toBe(1);
  });

  it("no cuenta recall si la página esperada queda fuera de k", () => {
    const report = scoreEval(
      [
        {
          ...source,
          retrieved: [
            { filename: "invernadero.pdf", pagina: 2 },
            { filename: "invernadero.pdf", pagina: 3 },
            { filename: "invernadero.pdf", pagina: 1 },
          ],
          abstained: false,
          citations: [{ filename: "invernadero.pdf", pagina: 2 }],
        },
      ],
      2,
    );

    expect(report.recallHits).toBe(0);
    expect(report.recallAtK).toBe(0);
    expect(report.citationHits).toBe(0);
  });

  it("marca abstención correcta solo cuando no había fuente", () => {
    const report = scoreEval(
      [
        {
          id: "fuera",
          expect: { kind: "abstain" },
          retrieved: [],
          abstained: true,
          citations: [],
        },
        {
          ...source,
          retrieved: [],
          abstained: true,
          citations: [],
        },
      ],
      8,
    );

    expect(report.abstainCount).toBe(1);
    expect(report.abstainHits).toBe(1);
    expect(report.falseAbstentions).toBe(1);
    expect(report.recallHits).toBe(0);
  });

  it("una cita que no está entre los pasajes recuperados no es válida", () => {
    const report = scoreEval(
      [
        {
          ...source,
          retrieved: [{ filename: "invernadero.pdf", pagina: 1 }],
          abstained: false,
          citations: [{ filename: "otro.pdf", pagina: 4 }],
        },
      ],
      8,
    );

    expect(report.citationsValid).toBe(0);
    expect(report.answeredCount).toBe(1);
  });
});
