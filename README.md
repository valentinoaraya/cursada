# Cursada

Study copilot that answers only from the user's materials and always cites the file and page. If the material does not contain the answer, it says so.

Copiloto de estudio para las materias de Ingeniería en Sistemas (UTN FRSR). Esta v1 es para usarla en esta máquina.

## v1

Se carga un PDF o un Markdown en una materia y una unidad. Una pregunta en lenguaje natural se responde con citas de archivo y página. Si el material no alcanza, la respuesta es «No está en tu material». Por unidad se puede generar una pregunta de práctica, corregirla contra el apunte y dejar guardadas las que salieron mal.

Hay un solo usuario, `local`. No hay cuentas.

## Cómo levantarla

Hace falta Node 24, npm, Docker y Ollama en marcha con `nomic-embed-text` y `llama3.2`.

```bash
npm install
cp -n .env.example .env
docker compose up -d
npm run dev:api
npm run dev:web
```

- API: `http://localhost:3001/health`
- Web: `http://localhost:3000`

La API lee `.env`. Sin `CHAT_PROVIDER` el chat es Ollama (`llama3.2`). Los embeddings siguen en Ollama.

`npm test` corre los tests de dominio. Los de Postgres se saltean salvo que exista `CURSADA_INTEGRATION=1`. `npm run eval` no forma parte de esa corrida.

Para probar esta v1 con un apunte propio: una pregunta que el PDF responde, una que no, y una práctica de esa unidad.

## Límites de esta v1

- Las citas son las páginas que devolvió la búsqueda, hasta ocho. No son la página que eligió el modelo.
- En un apunte real de 39 páginas la abstención fue 60% (3/5). A veces el texto dice que el dato no está y igual aparecen citas de páginas parecidas, en lugar del aviso «No está en tu material». Ninguna pregunta que sí estaba en el material se calló.
- El aislamiento por usuario está en la base. La API usa siempre `local`.

## Evals

La mejor corrida usa el modelo local `llama3.2` y el corte de evidencia 0.81, sobre el apunte sintético de 12 páginas (`taller`, 17 preguntas):

- recall@1: 92% (11/12)
- recall@8: 100% (12/12)
- abstención: 100% (5/5)
- falsas abstenciones: 0

El mismo corte, sin retocarlo, sobre un apunte real de 39 páginas dejó el recall igual y la abstención en 60% (3/5). El detalle está en [evals/README.md](evals/README.md).

## Fuera de esta v1

- Reranker.
- Observabilidad con Langfuse.
- Cuentas y más de un usuario.
- Deploy en el VPS con Nginx.
- README en inglés con el antes y el después del reranking, y un mínimo de evals en CI.

## Documentación

- [CURSADA.md](CURSADA.md) — contexto del producto
- [docs/adr](docs/adr/README.md) — decisiones
- [docs/sdd/HU-001-ingesta.md](docs/sdd/HU-001-ingesta.md) — primera historia
- [docs/guia-de-trabajo.md](docs/guia-de-trabajo.md) — ODD; spec si el cambio es grande
- [AGENTS.md](AGENTS.md) — reglas para quien escribe código
