# Evals

Suite separada de los tests. Los tests usan fakes y tienen que pasar siempre. Esta corrida usa Postgres, los embeddings y el modelo, y mide si la búsqueda encuentra la página correcta.

## Qué hay ahora

Un primer corte, no el golden set de 50 a 100 preguntas de parciales.

- `fixtures/taller.pdf` es el apunte que corre `npm run eval`: doce páginas de un taller de huerta, escrito para esta suite. No es material de cátedra. Cada página tiene un dato y las páginas comparten palabras (planta, bancal, suelo, hoja, agua) para que la página correcta tenga con qué competir. `scripts/build-taller-pdf.mjs` lo regenera.
- `golden/taller.json` tiene 17 preguntas: 12 con archivo y página, 5 que el material no responde. El campo `anchor` es la frase que tiene que estar solo en esa página, o ausente si la pregunta espera abstención. El runner no lo usa para puntuar.
- `fixtures/invernadero.pdf` queda como el corte anterior, de tres páginas. El runner ya no lo usa.
- `src/score.ts` calcula recall@k, citas a la fuente esperada, abstención correcta y citas válidas. El test de ese cálculo no llama al modelo.
- `src/run.ts` indexa el PDF para el usuario `eval`, pregunta con `AskQuestion` y busca aparte para ver el orden de los pasajes.

La búsqueda del producto devuelve hasta 8 pasajes. Con un PDF de 3 páginas, recall@8 casi no discrimina: si volvió cualquier página, suelen volver las tres. Por eso el informe muestra también recall@1.

Hoy el adapter cita todos los pasajes recuperados, no los que elige el modelo. La tasa de «citas a la fuente» se parece al recall. La columna queda para cuando las citas salgan del modelo.

La abstención también ocurre cuando el mejor pasaje no llega a `minimumEvidenceScore` (0.81 en el rango híbrido de este taller). En ese caso no se llama al modelo. Si una pregunta de afuera se responde igual, el informe muestra el texto que contestó.

No hay reranker, ni juez de fidelidad, ni umbral en CI. El reranker no entra al producto hasta que esta comparación exista. Langfuse es TASK-004.

## Resultados

Mejor corrida, `llama3.2`, corte 0.81, apunte sintético `taller` (12 páginas, 17 preguntas):

- recall@1: 92% (11/12). Falló «paja-maleza»: primero vino la página 11.
- recall@8: 100% (12/12)
- abstención: 100% (5/5)
- falsas abstenciones: 0

El mismo corte sobre un apunte real de 39 páginas (`golden/redes.json`, el PDF no está en el repositorio): recall@1 92% (11/12), recall@8 100%, abstención 60% (3/5), falsas abstenciones 0. Las dos que no se abstuvieron igual recibieron del modelo un texto que decía que el dato no estaba en el material. El producto no cuenta eso como abstención.

## Cómo correrla

Hace falta Postgres (`docker compose up -d`), Ollama con `nomic-embed-text` y `DATABASE_URL` en `.env`. El chat sale de `CHAT_PROVIDER`: sin esa variable es Ollama (`llama3.2`). Con `CHAT_PROVIDER=gemini` y `GEMINI_API_KEY` usa Gemini 3.8 Flash por el endpoint compatible con OpenAI. Los embeddings no cambian.

El tier gratis de `gemini-3.8-flash` admite 5 pedidos por minuto y 20 por día. Cada pregunta tiene que ser un solo pedido: el adapter no reintenta. La corrida espera 15 segundos entre llamadas. `EVAL_GAP_MS=0` lo apaga. Una corrida de 17 preguntas entra justo en el cupo del día.

Para probar otro PDF sin mover el corte, se pasan la materia, el nombre con el que se cita y las rutas. El archivo no tiene que vivir en el repositorio.

```bash
CHAT_PROVIDER=ollama EVAL_MATERIA=redes EVAL_FILENAME=redes.pdf \
  EVAL_GOLDEN=evals/golden/redes.json EVAL_PDF=/ruta/al.pdf npm run eval
```

```bash
npm run eval
```

No forma parte de `npm test`. El material de cátedra no debería ir por el tier gratis: Google puede usar esas llamadas para mejorar sus productos. Este PDF de prueba es sintético.
