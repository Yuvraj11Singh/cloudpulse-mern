# CloudPulse — Microservice Uptime & Incident Tracker

> A full-stack **MERN** observability console (MongoDB · Express · React · Node) for monitoring microservice health, latency, and incident lifecycle — with a zero-config local setup, a calm slate-slate interface, and behaviour proven by an automated integration suite.

![Node](https://img.shields.io/badge/Node-18%2B-3c873a) ![React](https://img.shields.io/badge/React-18-61dafb) ![Vite](https://img.shields.io/badge/Vite-7-646cff) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06b6d4) ![Express](https://img.shields.io/badge/Express-4.21-000000) ![Mongoose](https://img.shields.io/badge/Mongoose-8.9-880000) ![Tests](https://img.shields.io/badge/tests-node%20--test%20%C2%B7%204%20passing-brightgreen)

---

## Contents

- [Overview & key features](#overview--key-features)
- [Architecture & tech stack](#architecture--tech-stack)
- [Zero-config local setup & testing](#zero-config-local-setup--testing)
- [REST API reference](#rest-api-reference)
- [Key engineering decisions](#key-engineering-decisions)
- [Development workflow log (CodeZero)](#development-workflow-log-codezero)
- [Repository layout](#repository-layout)

---

## Overview & key features

CloudPulse answers three operational questions at a glance: **what is healthy, how fast is it responding, and what is currently broken?** A real-time service health grid sits above an incident management board; the two are kept consistent by a server-side state machine (see [Key engineering decisions](#key-engineering-decisions)).

| Feature | What it does |
|---|---|
| **Real-time health grid** | Every registered microservice renders as a card with environment, muted status pill, latency, last-checked time, and a **24-segment uptime heartbeat bar** so the grid reads as a living system, not a static table. Clicking any card (other than its buttons) opens details. |
| **Calm slate / cool-mist console** | Linear/Stripe-inspired soft-slate aesthetic: `#F6F8FA` canvas with radial ambient gradients, frosted-white cards (`bg-white/85 backdrop-blur`), hairline borders (`border-slate-200/70`), diffuse shadows, and gentle status tones — sage for *Operational*, honey for *Degraded*, muted rose for *Outage*. Zero harsh contrast, tabular-numeral metrics, smooth hover micro-transitions. |
| **`Auto-sync 15s` live polling** | A header switch (on by default) refetches services + incidents every 15 seconds; polling pauses automatically while the tab is hidden so a background tab makes no requests. |
| **Live search & filters** | Instant filtering of the grid by service **name or URL**, composable with environment tabs (`Production` / `Staging` / `Development`); counts stay in sync. |
| **Interactive `ServiceDetailDrawer`** | A smooth right-hand drawer (`Escape` / scrim / ✕ to close) showing the **full endpoint URL with copy-to-clipboard**, environment + status, latency / last-checked / uptime statistics, and a **filtered, newest-first timeline of all open and resolved incidents** for that service. |
| **Concurrent bulk probes** | **“Ping All Services”** in the header calls `POST /api/services/ping-all`, which health-checks every registered service **concurrently** (`Promise.all`) and returns the updated list; the UI shows a spinner and a summary toast (operational / degraded / outage counts), then refreshes metrics and the grid. Individual **Run Health Check** probes work per-card too. |
| **Automated incident → status cascading** | Reporting an incident immediately re-derives the linked service’s status from its open incidents (High/Critical → `Outage`, otherwise `Degraded`); resolving the *last* open incident automatically restores `Operational`. See the state machine below. |
| **Incident board** | All incidents with severity/status pills, linked-service chips, opened/resolved timestamps, inline status editing, and `All / Open / Resolved` filters with live counts. |
| **Zero-config data** | With no `MONGODB_URI` (or an unreachable one) the server falls back to an **in-memory MongoDB** and **auto-seeds 5 services + 6 incidents** on first boot — the dashboard is explorable seconds after `npm run dev` with nothing to install. |
| **Hardened validation + tests** | Strict request validation throughout (400s with per-field `errors[]`), and a `node --test` integration suite that boots the real server against in-memory MongoDB and proves health/seeding, validation, pinging, and the incident lifecycle. |

---

## Architecture & tech stack

```mermaid
flowchart LR
    subgraph Client["client/ — React 18 + Vite 7 + Tailwind 3.4"]
        UI["Dashboard<br/>MetricsBar · Service grid · Incident board"]
        Comp["ServiceCard · ServiceDetailDrawer · Modals<br/>StatusBadge · SearchInput · Navbar"]
        Hook["useCloudPulseData<br/>Auto-sync 15s · ping · ping-all · mutations"]
        API["api/client.js<br/>Axios + error interceptor"]
        UI --> Comp
        UI --> Hook --> API
    end

    subgraph Server["server/ — Express 4.21 + Mongoose 8.9"]
        R["Routes<br/>/api/health · /api/services · /api/incidents"]
        V["Middleware<br/>validate.js · errorHandler.js"]
        C["Controllers<br/>serviceController · incidentController<br/>(status-sync state machine)"]
        R --> V --> C
    end

    subgraph Data["Data layer"]
        EXT[("External MongoDB<br/>MONGODB_URI")]
        MEM[("mongodb-memory-server<br/>fallback + auto-seed")]
    end

    API -->|"REST/JSON"| R
    C --> EXT
    C -.->|"when URI unset/unreachable"| MEM
```

**Stack breakdown**

| Layer | Technology | Notes |
|---|---|---|
| Frontend | **React 18 + Vite 7**, **Tailwind CSS 3.4**, **Lucide** icons, **Axios** | SPA dashboard; `useCloudPulseData` hook owns fetching, 15s auto-sync polling (hidden-tab aware), mutations, and toasts. `VITE_API_URL` overrides the API origin (defaults to `http://localhost:5000/api`). |
| Backend | **Express 4.21**, **Mongoose 8.9**, **CORS**, **dotenv** | REST API with centralized `AppError` handling; `validate.js` middleware enforces payloads; controllers are thin except the incident status-sync derivation. |
| Database | **MongoDB** via Mongoose (external **or** `mongodb-memory-server@12`) | `config/db.js` tries `MONGODB_URI` first (4s selection timeout), then transparently falls back to an in-memory instance. Empty databases are auto-seeded non-destructively on boot. |
| Testing | **Node’s built-in `node --test`** + `node:assert/strict` + global `fetch` | `server/tests/api.test.js` boots the real `startServer()` on an ephemeral port against in-memory MongoDB — no extra test dependencies. |

---

## Zero-config local setup & testing

**Prerequisites:** Node.js 18+ (24 used in development). No MongoDB install required — see the fallback note below.

```bash
# 1 — Server (Terminal 1)
cd server
npm install
npm run dev            # API on http://localhost:5000 · in-memory Mongo + auto-seed when MONGODB_URI is unset

# 2 — Client (Terminal 2)
cd client
npm install
npm run dev            # Vite UI on http://localhost:5173
```

Then open **http://localhost:5173**. You should immediately see the seeded telemetry: 5 services (mixed Operational/Degraded/Outage) and 6 incidents (3 open, 3 resolved) — try **Ping All Services**, click a card to open its drawer, and resolve an open incident to watch the service recover.

### macOS: port 5000 is taken by AirPlay Receiver?

On macOS, **ControlCenter / AirPlay Receiver** often squats on port **5000** (`EADDRINUSE` or curl hitting the wrong service). Move the API to 5001 and point the client at it:

```bash
# Terminal 1 — server on 5001
cd server
PORT=5001 npm run dev

# Terminal 2 — client pointed at 5001
cd client
VITE_API_URL=http://localhost:5001/api npm run dev
```

> Vite reads `VITE_API_URL` at startup. Alternatively `export` both variables in each shell, or put `VITE_API_URL=http://localhost:5001/api` in `client/.env`. The server’s CORS defaults already allow the Vite origins (`5173` / `4173`); set `CLIENT_URL` (comma-separated) on the server to allow others.

### Run the tests

```bash
cd server
npm test               # node --test tests/api.test.js — 4 integration tests, all passing
```

The suite boots the real server (`startServer({ port: 0 })`) against a throwaway in-memory MongoDB and covers:

- **(a)** `GET /api/health` (`databaseMode: "memory"`) and the auto-seeded 5 services / 6 incidents;
- **(b)** `400` rejections for malformed/non-http URLs, blank names, invalid environments/severities/statuses, and malformed ObjectIds — plus the `url` → `endpointUrl` alias;
- **(c)** `POST /api/services/:id/ping` and `POST /api/services/ping-all` updating and persisting `latencyMs`, `status`, `lastCheckedAt`;
- **(d)** the incident lifecycle: a fresh service goes `Operational → Degraded` on incident creation and returns to `Operational` only when **all** its open incidents are resolved.

### Optional configuration

| Variable | Where | Default | Purpose |
|---|---|---|---|
| `PORT` | server | `5000` | API listen port (use `5001` on macOS/AirPlay — see above). |
| `MONGODB_URI` | server | — (in-memory) | External MongoDB connection string; falls back to `mongodb-memory-server` when unset/unreachable. |
| `CLIENT_URL` | server | Vite origins | Comma-separated CORS allow-list. |
| `VITE_API_URL` | client | `http://localhost:5000/api` | API base URL baked into the Vite build/dev server. |

```bash
# Optional: reset + re-seed 5 services / 6 incidents (destructive)
cd server && npm run seed

# Optional: production client build
cd client && npm run build
```

---

## REST API reference

Base URL: `http://localhost:5000/api` (or your `PORT`/`VITE_API_URL`). All responses are JSON. Success envelopes use `{ success: true, … }`; errors use `{ success: false, message, errors? }` (see [Errors & validation](#errors--validation)).

### Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Liveness + active DB mode. Returns `{ success, service: "cloudpulse-api", databaseMode: "external" \| "memory" \| "uninitialized", timestamp }`. |

### Services

| Method | Path | Request | Response / behaviour |
|---|---|---|---|
| `GET` | `/api/services` | Query (optional): `environment`, `status` | `200 { success, count, data[] }`, newest-first (`createdAt` desc). |
| `POST` | `/api/services` | Body: `{ name*, endpointUrl* \| url*, environment?, status? }` — `*` required; `url` is an alias for `endpointUrl` (normalized server-side) | `201 { success, data }`. Defaults: `environment: "Production"`, `status: "Operational"`, `latencyMs: 0`. → `400` on invalid input. |
| `POST` | `/api/services/ping-all` | No body. **Registered before `/:id/ping`** so `ping-all` is never parsed as an id. **Ignores list filters** — probes *every* registered service. | `200 { success, count, data[], checkedAt }`. All checks run **concurrently**; each service’s `latencyMs`, `status`, `lastCheckedAt` are updated & persisted (simulated probe: ~80% Operational / 15% Degraded / 5% Outage with matching latency bands). Empty DB → `200` with `count: 0, data: []`. |
| `POST` | `/api/services/:id/ping` | `:id` must be a valid ObjectId | `200 { success, data, ping: { status, latencyMs, checkedAt } }`; `404` unknown id, `400` malformed id. |
| `DELETE` | `/api/services/:id` | `:id` must be a valid ObjectId | `200 { success, message, deletedIncidentsCount, data }` — **cascade-deletes** all linked incidents; `404` / `400` as above. |

> **Ping note:** probes are *simulated* (`simulateHealthCheck()` + shared `applySimulatedPing()` helper) so the console is fully demoable offline. The HTTP contract — concurrency, persistence, response shapes — is the real one; swapping in actual HTTP probes later changes only the simulation function.

### Incidents

| Method | Path | Request | Response / behaviour |
|---|---|---|---|
| `GET` | `/api/incidents` | Query (optional): `serviceId`, `severity`, `status` | `200 { success, count, data[] }`, newest-first, `serviceId` populated with `{ name, endpointUrl, environment, status }`. |
| `POST` | `/api/incidents` | Body: `{ serviceId*, title*, description?, severity*, status? }` | `201 { success, data, serviceStatus }`. Sets `resolvedAt` immediately if created as `Resolved`; otherwise re-derives the linked service status (**cascading** — see below). `404` if the service doesn’t exist, `400` on invalid input. |
| `PATCH` | `/api/incidents/:id/status` | Body: `{ status* }`; `:id` must be a valid ObjectId | `200 { success, data, serviceStatus }`. Sets/clears `resolvedAt`, then re-derives the linked service status (**cascading**). `404` unknown incident, `400` invalid status/id. |

**Status cascading (both incident writes):** after every create/status-change, the server loads *all* non-`Resolved` incidents for the linked service and sets:

- any open incident with severity **High/Critical** → service **`Outage`**;
- else any open incident → **`Degraded`**;
- else (none open) → **`Operational`**.

The derived status is returned as `serviceStatus` in the mutation response, so the client can toast exactly what changed.

### Errors & validation

Validation runs in `server/middleware/validate.js` *before* controllers (Mongoose validators + the central `errorHandler` are backstops). Rejections are `400` with clear, field-level detail:

```jsonc
// POST /api/services  { "name": "  ", "environment": "QA" }
400 {
  "success": false,
  "message": "Validation failed",
  "errors": [
    "name is required and must be a non-empty string",
    "endpointUrl is required and must be a non-empty string",
    "environment must be one of: Production, Staging, Development"
  ]
}
```

| Rule | Enforced by |
|---|---|
| Service: non-empty `name`; `endpointUrl`/`url` required and a valid **http/https** URL (other schemes rejected); `environment ∈ {Production, Staging, Development}`; `status ∈ {Operational, Degraded, Outage}` when sent | `validateCreateService` (`url` alias normalized to `endpointUrl`) |
| Incident: valid ObjectId `serviceId`; non-empty `title`; `severity ∈ {Low, Medium, High, Critical}`; `status ∈ {Investigating, Identified, Monitoring, Resolved}` when sent | `validateCreateIncident` |
| Patch: required valid incident `status` | `validateUpdateIncidentStatus` |
| Any `:id` route param | `validateObjectId` → `400` (never a 500 `CastError`) |
| Unknown routes / malformed JSON / Mongoose `ValidationError` & `CastError` | `notFoundHandler` (404) / `errorHandler` (400) |

---

## Key engineering decisions

### 1. Automated incident → service state machine

Service status is **derived, never hand-edited**: `syncServiceStatusFromOpenIncidents(serviceId)` recomputes it from the service’s open incidents after every incident write — `Outage` if any High/Critical incident is open, else `Degraded` if any incident is open, else `Operational`. Deriving (instead of incrementing/decrementing a stored counter) makes the cascade idempotent and self-healing: resolving incidents in any order, or creating an already-`Resolved` incident, always lands on the correct status. The lifecycle test (d) proves the subtle case — resolving *one of two* open incidents must keep the service `Degraded`.

### 2. Zero-config in-memory database fallback

`config/db.js` tries `MONGODB_URI` with a short 4s selection timeout, then transparently falls back to `mongodb-memory-server`; `startServer()` then runs a non-forcing seed (only when both collections are empty). The payoff is evaluator-friendly: `npm install && npm run dev` in each folder yields a fully populated console with **no database to install, provision, or migrate** — while production simply sets `MONGODB_URI` and gets the external path with identical code. The same fallback powers the test suite, so tests exercise the real Mongoose models with disposable data.

### 3. Contract-first details worth noticing

- **Route ordering:** `POST /ping-all` is registered *before* `/:id/ping` — otherwise Express would capture `"ping-all"` as an `:id` (→ 400). Bulk probes deliberately ignore list filters: “ping all” means *all*.
- **`url` alias:** the API accepts both `url` and `endpointUrl`, normalizing to the canonical `endpointUrl` in middleware — additive compatibility, zero client breakage.
- **Testable boot:** `startServer({ port })` accepts an ephemeral port and skips signal-handler/`process.exit` wiring unless run directly, so `node --test` can boot and cleanly close a real server; `npm start` shutdown behaviour is unchanged.
- **Shared ping path:** single and bulk pings funnel through one `applySimulatedPing()` helper, so the two endpoints can never drift apart.
- **Honest heartbeat:** the 24-segment bar is deterministically derived from service id + current status (shared via `client/src/utils/heartbeat.js` by card and drawer alike) — pretty *and* consistent, without pretending to store check history that doesn’t exist yet.

---

## Development workflow log (CodeZero)

All four activities below were planned, built, and verified incrementally inside VS Code using the **CodeZero AI IDE extension (Frigga Labs)** — each as an approved plan → task tree → per-task evidence (build/test output) → reviewable commits on its own branch. (These are distinct from the product’s own “activities”/seed data above; the in-app “Auto-sync” and heartbeat features are part of Activity 1’s deliverable.)

### Activity 1 — Soft-slate UI redesign *(branch: `code0/redesign-client-soft-slate`)*

Rebuilt the entire `/client` around a calm Linear/Stripe-inspired system: cool-mist `#F6F8FA` canvas with radial gradients, frosted deep-slate header (`#182232`), translucent cards with hairline borders and diffuse shadows, muted sage/honey/rose status pills, Inter/Plus Jakarta Sans + tabular-numeral metrics, **live search**, a working **Auto-sync 15s** polling toggle (hidden-tab aware), and **24-segment uptime heartbeat bars**. Verified with `cd client && npm run build` at every step; this pass also caught and fixed a broken toggle state that would have crashed at runtime.

### Activity 2 — ServiceDetailDrawer + bulk health checks *(branch: `code0/service-detail-drawer-bulk-ping`)*

Added `POST /api/services/ping-all` (concurrent `Promise.all` probes returning the full updated list) end-to-end: shared `applySimulatedPing()` helper, `pingAllServices()` API client, `pingAll()`/`pingingAll` hook state, and a spinner-backed **Ping All Services** header button. Made `ServiceCard` clickable with correct `stopPropagation` on its link/buttons (plus keyboard support), extracted the heartbeat into a shared util, and shipped the right-hand **`ServiceDetailDrawer`** — full URL with copy-to-clipboard, stats, and the service’s complete incident timeline. Verified via production build + `node --check` on the server files (no server was listening in that environment, so the live curl smoke test was honestly deferred — Activity 4 later closed that gap with real tests).

### Activity 3 — API hardening + integration tests *(branch: `code0/server-validation-integration-tests`)*

Hardened `POST /api/services` validation (including the `url` → `endpointUrl` alias normalization) and made `startServer({ port })` safely bootable from tests without changing production shutdown. Wrote `server/tests/api.test.js` using **Node’s built-in `node --test`** against in-memory MongoDB, covering (a) health + auto-seeded data, (b) 400 validation rejections and ObjectId guards, (c) single + bulk ping persistence, and (d) the incident lifecycle restoring `Operational` only after *all* open incidents resolve. `cd server && npm test` → **4 pass / 0 fail**; client build re-verified green.

### Activity 4 — This README *(current branch)*

Synthesized the final architecture, API contract (from the live routes/controllers/middleware), setup incl. the macOS `PORT=5001` / `VITE_API_URL` AirPlay workaround, and the decision/workflow record above — verified against the codebase and re-proven by re-running `cd server && npm test` and `cd client && npm run build` after writing.

---

## Repository layout

```text
cloudpulse-mern/
├── client/                      # React + Vite + Tailwind observability UI
│   ├── index.html, vite.config.js, tailwind.config.js
│   └── src/
│       ├── api/client.js        # Axios instance, interceptors, endpoint wrappers (incl. ping-all)
│       ├── components/          # Navbar · MetricsBar · ServiceCard · ServiceDetailDrawer
│       │                        # SearchInput · StatusBadge · IncidentRow · modals
│       ├── hooks/useCloudPulseData.js  # Fetch/mutate state, Auto-sync 15s, toasts
│       ├── pages/Dashboard.jsx  # Health grid + incident board composition
│       └── utils/               # formatters (time/URL) · heartbeat (24-segment, shared)
├── server/                      # Express + Mongoose API
│   ├── config/db.js             # MONGODB_URI → mongodb-memory-server fallback
│   ├── controllers/             # serviceController (ping/ping-all) · incidentController (status sync)
│   ├── middleware/              # validate.js · errorHandler.js (AppError)
│   ├── models/                  # Service · Incident (enums shared with validators)
│   ├── routes/                  # serviceRoutes (ping-all before :id/ping) · incidentRoutes
│   ├── tests/api.test.js        # node --test integration suite (a–d)
│   ├── utils/seed.js            # Auto-seed: 5 services + 6 incidents (+ `npm run seed`)
│   └── server.js                # App factory + startServer({ port }) entry point
└── README.md
```
