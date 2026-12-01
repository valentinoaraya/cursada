export type PassageRef = {
  filename: string;
  pagina: number;
};

export type GoldenExpect =
  | { kind: "source"; filename: string; pagina: number }
  | { kind: "abstain" };

export type EvalObservation = {
  id: string;
  expect: GoldenExpect;
  retrieved: PassageRef[];
  abstained: boolean;
  citations: PassageRef[];
};

export type EvalReport = {
  recallHits: number;
  sourceCount: number;
  recallAtK: number;
  citationHits: number;
  abstainCount: number;
  abstainHits: number;
  falseAbstentions: number;
  citationsValid: number;
  answeredCount: number;
};

export function scoreEval(observations: EvalObservation[], k: number): EvalReport {
  let recallHits = 0;
  let sourceCount = 0;
  let citationHits = 0;
  let abstainCount = 0;
  let abstainHits = 0;
  let falseAbstentions = 0;
  let citationsValid = 0;
  let answeredCount = 0;

  for (const observation of observations) {
    if (observation.expect.kind === "abstain") {
      abstainCount += 1;
      if (observation.abstained) {
        abstainHits += 1;
      }
      continue;
    }

    sourceCount += 1;
    const expected = observation.expect;
    const retrieved = observation.retrieved.slice(0, k);
    if (retrieved.some((passage) => sameRef(passage, expected))) {
      recallHits += 1;
    }
    if (observation.abstained) {
      falseAbstentions += 1;
      continue;
    }

    answeredCount += 1;
    if (observation.citations.some((citation) => sameRef(citation, expected))) {
      citationHits += 1;
    }
    const valid = observation.citations.every((citation) =>
      observation.retrieved.some((passage) => sameRef(passage, citation)),
    );
    if (valid) {
      citationsValid += 1;
    }
  }

  return {
    recallHits,
    sourceCount,
    recallAtK: ratio(recallHits, sourceCount),
    citationHits,
    abstainCount,
    abstainHits,
    falseAbstentions,
    citationsValid,
    answeredCount,
  };
}

function sameRef(left: PassageRef, right: PassageRef): boolean {
  return left.filename === right.filename && left.pagina === right.pagina;
}

function ratio(hits: number, total: number): number {
  if (total === 0) {
    return 0;
  }
  return hits / total;
}
