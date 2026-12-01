# Cursada

Study copilot that answers only from the user's materials and always cites the file and page. If the material does not contain the answer, it says so.

Copiloto de estudio para las materias de Ingeniería en Sistemas (UTN FRSR).

## Desarrollo

Hace falta Node 24, npm y Docker.

```bash
npm install
docker compose up -d
npm run dev:api
npm run dev:web
```

- API: `http://localhost:3001/health`
- Web: `http://localhost:3000`

`npm test` corre los tests de dominio. El de ingesta está en rojo a propósito: `IngestDocument` todavía no cumple `AC-001-01`. Los tests contra Postgres se saltean salvo que exista `CURSADA_INTEGRATION=1`.

## Evals

La mejor corrida usa el modelo local `llama3.2` y el corte de evidencia 0.81, sobre el apunte sintético de 12 páginas (`taller`, 17 preguntas):

- recall@1: 92% (11/12)
- recall@8: 100% (12/12)
- abstención: 100% (5/5)
- falsas abstenciones: 0

El mismo corte, sin retocarlo, sobre un apunte real de 39 páginas dejó el recall igual y la abstención en 60% (3/5). Ninguna pregunta que sí estaba en el material se calló. El detalle está en [evals/README.md](evals/README.md).

## Documentación

- [CURSADA.md](CURSADA.md) — contexto del producto
- [docs/adr](docs/adr/README.md) — decisiones
- [docs/sdd/HU-001-ingesta.md](docs/sdd/HU-001-ingesta.md) — primera historia
- [docs/guia-de-trabajo.md](docs/guia-de-trabajo.md) — ODD; spec si el cambio es grande
- [AGENTS.md](AGENTS.md) — reglas para quien escribe código

El README en inglés con resultados de evaluaciones es un entregable del Sprint 5.
