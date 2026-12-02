# Awba

## Telugu games MVP

The homepage is now a mobile-friendly game catalog. **Cinema Peru Cheppu** is playable at `/games/cinema-peru-cheppu`; **Player Evaru** is listed as coming soon. The movie game uses the existing 20-film collection, five-clue scoring, daily puzzles that reset at midnight IST, practice rounds, browser-local progress, spoiler-free result sharing, and light/dark themes. Search stays closed when empty and shows at most five matching titles after typing.

Game content and rules live in `src/games/`. No backend database migration is needed for this MVP. Daily answers rotate through the starter collection; expanding and reviewing it is a later content task. Progress is specific to the current origin and browser.

Run `npm run test:games` for game-rule and collection checks, and `npm run test:e2e -- tests/e2e/games.spec.js` for browser coverage. The existing AI catalog is still available at `/#/latest`, and `/pc`, `/pc/guide`, and `/diwali` retain their routes. Vercel rewrites support direct loading and refresh of the new game URL.

## Existing platform modules

Awba is a developer-stack platform in progress. Its first module is a normalized catalog of AI models, publishers, serving routes, prices, capabilities, and benchmark results.

This repository contains the Awba web application and MCP protocol adapter:

- A React/Vite product UI for latest models, provider discovery, provider drill-down, model details, and comparison
- An interactive PC field guide at `/pc`, with an original Three.js computer, eight explorable component systems, a ten-step assembly walkthrough, compatibility lab, frame-time explorer, quote calculator, glossary and knowledge check
- A typed client for the separate Go HTTP API
- A representative offline snapshot for graceful frontend fallback
- A read-only TypeScript MCP server that delegates to the Go API
- End-to-end browser coverage for the primary product workflows

The schema catalog and source-mapping modules remain in `src/data` and `src/components` as engineering references, but they are intentionally not part of the customer-facing navigation or application routes.

## Documentation

- [Production architecture](docs/architecture.md)
- [Live-source data-model findings](docs/data-model-findings.md)

## Repository layout

```text
apps/mcp/      TypeScript MCP protocol adapter
docs/          Architecture and generated data findings
public/        Small committed catalog snapshot used as an offline UI fallback
src/           React catalog UI
tests/e2e/     Playwright browser tests
```

The production backend lives in the separate [`gokulraviteja/awba-backend`](https://github.com/gokulraviteja/awba-backend) repository. Clone both repositories as siblings so the development scripts can start and test them together.

The reusable product mark lives at [`public/brand/awba-mark.svg`](public/brand/awba-mark.svg); the site uses the same geometry as an inline, theme-aware logo and favicon.

## Prerequisites

- Node.js 20 or newer
- Go 1.25 or newer

## Run locally

Install both JavaScript dependency sets:

```bash
npm install
npm --prefix apps/mcp install
```

Refresh the source snapshot (network access required):

```bash
npm run ingest
```

Start the API and web UI:

```bash
npm run dev:full
```

Open `http://localhost:5173`. The UI calls the Go API through Vite's `/api` proxy and falls back to `public/catalog.sample.json` when the API is unavailable. Product routes are `#/latest`, `#/models`, `#/providers`, `#/providers/{id}`, and `#/compare`.

To run the API, UI, and MCP service together:

```bash
npm run dev:all
```

The defaults are:

| Service | Address |
| --- | --- |
| Web UI | `http://localhost:5173` |
| Go API | `http://127.0.0.1:8080` |
| MCP Streamable HTTP | `http://127.0.0.1:8787/mcp` |

Set `AWBA_API_URL`, `AWBA_API_PROXY`, `MCP_HOST`, or `MCP_PORT` to override service locations. The MCP server can also run over stdio with `MCP_TRANSPORT=stdio npm run mcp:dev`.

## API surface

```text
GET /healthz
GET /v1/catalog/models
GET /v1/catalog/models/{id}
GET /v1/catalog/publishers
GET /v1/catalog/compare/models?ids={id},{id}
GET /v1/benchmarks
GET /v1/platform/freshness
```

The initial MCP surface exposes `search_models`, `get_model`, `compare_models`, `get_model_pricing`, `get_benchmark_results`, and `get_catalog_freshness`. All tools are read-only. Private account and diagnostic tools remain a later authenticated phase.

## Verification

The graphics collection has eight architectural gallery bays, 47 interactive GPU
models, a foyer with featured cards, physical direction signs and collision-aware
movement around display plinths and seating. Memory-capacity variants share a
vitrine while retaining separate labels and selection targets. The enlarged 3D
models are original visual studies, not manufacturer CAD.

Open Menu → Gallery map, or press M while exploring, to choose a gallery and
return to the foyer. Gallery jumps keep the camera in the aisle so the full
display is visible. The map is optional and never pinned over the museum view.

The GPU museum opens in first-person view at `/pc` and `/pc/`. The Enter museum
button enables mouse control. After entering, Esc releases the mouse and the
button changes to Resume exploring. Click an aimed-at card to inspect it; click empty
space to request mouse capture. It includes a first-person
scanner view (WASD, mouse look, click or E to inspect, Shift to walk slowly,
Esc to release the mouse), direct drag/click controls and touch movement controls.
Menu → Look sensitivity adjusts mouse and drag speed from 0.25× to 2× and saves
the setting in this browser; Reset restores 1×.
The guided tour and entrance host are deferred. Selecting a model still opens
its explanation and specifications on a separate display stage. Inside and Real
photos modes are currently removed; manufacturer links and the design archive
remain available.
Run `npm run test:e2e -- tests/e2e/gpu.spec.js` for museum coverage.

The PC foundations and assembly guide is available at `/pc/guide`. Run
`npm run dev` and open either route to preview it without the backend. `npm run test:e2e -- tests/e2e/pc.spec.js`
covers the component explorer, assembly flow, compatibility rules, frame-time arithmetic,
locally saved quote totals, mobile layout, reduced motion and WebGL fallback.
The 3D model is schematic, not retail-product CAD. Prices are entered by the visitor;
the page does not imply live retail prices or promise a particular FPS result.

```bash
npm run check
```

This runs the backend test suite, MCP tests and type-check/build, the production frontend build, and Playwright end-to-end tests.

## Deployment direction

The production target is AWS: CloudFront/S3 for the frontend, an Application Load Balancer with ECS/Fargate services for the Go API and MCP adapter, RDS PostgreSQL, SQS-backed ingestion workers, and EventBridge schedules. The backend already provides PostgreSQL persistence plus file-backed local development; AWS infrastructure remains the next deployment phase.

The existing public site is deployed with Vercel at [awba.dev](https://awba.dev). The production migration plan and service boundaries are described in the architecture document.

## Diwali courtyard

Open `/diwali` for eight interactive fireworks, an animated character that lights
each selection and runs back before the display, optional sound, and gentle motion.
Run `npm run test:diwali` to verify every animation sequence and replay.
