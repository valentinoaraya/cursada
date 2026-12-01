# Trazabilidad

| HU | Issue | Spec | AC | BDD | Tests | Código | PR |
|---|---|---|---|---|---|---|---|
| HU-001 | [#3](https://github.com/valentinoaraya/cursada/issues/3) | [docs/sdd/HU-001-ingesta.md](sdd/HU-001-ingesta.md) | AC-001-01 a AC-001-05 en verde, con fakes | [features/HU-001-ingesta.feature](../features/HU-001-ingesta.feature) + Cucumber en verde | `packages/core/…/ingest-document.test.ts`; parser en verde; embeddings en verde; cliente embedMany; default nomic-embed-text local sin API; API: POST /documents; sin archivo 400; sin DATABASE_URL no arranca; pgvector: lista en verde (hash, aislamiento, chunks + vector 768) | `createIngestDocument` cablea parser, embeddings y `PgVectorChunkStore` | [#12](https://github.com/valentinoaraya/cursada/pull/12) |
| HU-002 | [#4](https://github.com/valentinoaraya/cursada/issues/4) | [docs/sdd/HU-002-preguntar.md](sdd/HU-002-preguntar.md) | AC-002-01 a AC-002-03 en verde, con fakes | [features/HU-002-preguntar.feature](../features/HU-002-preguntar.feature) + Cucumber en verde | `packages/core/src/qa/ask-question.test.ts`; pgvector híbrida; API /questions; web: AskForm + UploadForm + proxies `/api/questions` y `/api/documents` | `AskQuestion`; `createApiUseCases`; `apps/web` carga y pregunta | [#15](https://github.com/valentinoaraya/cursada/pull/15) |
| HU-003 | [#5](https://github.com/valentinoaraya/cursada/issues/5) | [docs/sdd/HU-003-practicar.md](sdd/HU-003-practicar.md) | AC-003-01 a AC-003-04 en verde, con fakes | [features/HU-003-practicar.feature](../features/HU-003-practicar.feature) + Cucumber en verde | `packages/core/…/practice-question.test.ts`; `…/grade-practice-answer.test.ts`; API: POST `/practice/generate`, `/practice/grade`; web: `PracticeForm` + proxies `/api/practice/*`; pgvector: `WHERE` opcional por `unidad` | `GeneratePracticeQuestion`, `GradePracticeAnswer`, `AiSdkPracticeLlmProvider`; `MaterialSearchInput.unidad` | [#16](https://github.com/valentinoaraya/cursada/pull/16) |
| HU-004 | [#6](https://github.com/valentinoaraya/cursada/issues/6) | [docs/sdd/HU-004-repasar.md](sdd/HU-004-repasar.md) | AC-004-01 a AC-004-03 en verde, con fakes | [features/HU-004-repasar.feature](../features/HU-004-repasar.feature) + Cucumber en verde | `packages/core/src/qa/review-failed-practice.test.ts`; `…/grade-practice-answer.test.ts`; API: GET `/practice/review`; web: `listFailedPractice` + lista en `PracticeForm`; pgvector: `WHERE` por `user_id` y `materia` (suite salteada sin `CURSADA_INTEGRATION`) | `ReviewFailedPractice`, `FailedPracticeStore`, `PgFailedPracticeStore`; `GradePracticeAnswer` persiste solo «Fallaste» | [#18](https://github.com/valentinoaraya/cursada/pull/18) |
| HU-005 | [#7](https://github.com/valentinoaraya/cursada/issues/7) | Se escribe si la historia es grande | Sin escribir | — | — | — | — |

## Tasks (infraestructura)

No llevan spec. Se hacen con ODD. Completar la columna **Issue** con el número de GitHub al crearlas en el repo.

| Task | Issue | Estado en `main` |
|---|---|---|
| TASK-001 — Sprint 0 (scaffolding, ADRs, CI) | [#1](https://github.com/valentinoaraya/cursada/issues/1) | Hecho (`eea9d06`) |
| TASK-002 — Spec HU-001 y test rojo AC-001-01 | [#2](https://github.com/valentinoaraya/cursada/issues/2) | Hecho (`a683c8a`) |
| TASK-003 — Golden set, evals y reranking | [#8](https://github.com/valentinoaraya/cursada/issues/8) | `npm run eval` usa `taller.pdf`: 12 páginas y 17 preguntas. `AskQuestion` se abstiene si el mejor pasaje no llega a 0.81. El chat sale de `CHAT_PROVIDER` (Ollama o Gemini Flash); los embeddings siguen en Ollama. `invernadero.pdf` queda como corte anterior. Falta el conjunto real, el reranker y el umbral en CI |
| TASK-004 — Observabilidad con Langfuse | [#9](https://github.com/valentinoaraya/cursada/issues/9) | Pendiente (S3) |
| TASK-005 — Deploy en el VPS con Nginx | [#10](https://github.com/valentinoaraya/cursada/issues/10) | Pendiente (S5) |
| TASK-006 — README en inglés con evals y demo | [#11](https://github.com/valentinoaraya/cursada/issues/11) | Pendiente (S5) |
