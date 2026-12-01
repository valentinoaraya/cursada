import type { EmbeddingProvider } from "../ingestion/ports.js";
import type { LlmProvider, MaterialSearch } from "./ports.js";
import type { AskQuestionInput, AskQuestionResult, Citation, RetrievedPassage } from "./types.js";

const abstentionNotice = "No está en tu material" as const;

// Hybrid rank on taller.json: in-corpus best scores were 0.82 to 1.50, out-of-corpus 0.65 to 0.80.
export const minimumEvidenceScore = 0.81;

export class AskQuestion {
  constructor(
    private readonly embeddings: EmbeddingProvider,
    private readonly search: MaterialSearch,
    private readonly llm: LlmProvider,
    private readonly minimumScore = minimumEvidenceScore,
  ) {}

  async execute(input: AskQuestionInput): Promise<AskQuestionResult> {
    if (input.question.trim() === "") {
      throw new Error("pregunta vacía");
    }

    const vectors = await this.embeddings.embed([input.question]);
    const questionEmbedding = vectors[0] ?? [];

    const passages = await this.search.search({
      userId: input.userId,
      materia: input.materia,
      question: input.question,
      questionEmbedding,
    });

    if (!hasEnoughEvidence(passages, this.minimumScore)) {
      return { kind: "abstain", notice: abstentionNotice };
    }

    const { stream, citations } = await this.llm.answer({
      question: input.question,
      passages,
    });

    return {
      kind: "answer",
      stream,
      citations: filterCitations(citations, passages),
    };
  }
}

export function hasEnoughEvidence(passages: RetrievedPassage[], minimumScore: number): boolean {
  if (passages.length === 0) {
    return false;
  }
  const best = passages.reduce((max, passage) => Math.max(max, passage.score), Number.NEGATIVE_INFINITY);
  return best >= minimumScore;
}

function filterCitations(
  citations: Citation[],
  passages: RetrievedPassage[],
): Citation[] {
  return citations.filter((citation) =>
    passages.some(
      (passage) => passage.filename === citation.filename && passage.pagina === citation.pagina,
    ),
  );
}
