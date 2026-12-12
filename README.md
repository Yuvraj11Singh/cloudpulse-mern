# CloudPulse — Microservice Uptime, Incident & AI SRE Observability Console

> A full-stack **MERN** SaaS workspace (MongoDB · Express · React · Node) for monitoring microservice health, latency, and incident lifecycle — organised as a **multi-view workspace** (Overview · Services · Incidents · AI SRE Agent), kept alive by an **Autonomous SRE Auto-Remediation Agent** (`/api/agent/*`) with **30s background auto-maintenance** and automatic **AI Post-Mortems**, an **Agent Notification Center**, a **CloudPulse AI Guide** chat with interactive commands and a 4-step tour, and an **Endpoint Latency & SLA Comparison** chart — with a zero-config local setup, a calm slate interface, and behaviour proven by a **7/7 passing `node --test` integration suite**.

![Node](https://img.shields.io/badge/Node-18%2B-3c873a) ![React](https://img.shields.io/badge/React-18-61dafb) ![Vite](https://img.shields.io/badge/Vite-7-646cff) ![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-3.4-06b6d4) ![Express](https://img.shields.io/badge/Express-4.21-000000) ![Mongoose](https://img.shields.io/badge/Mongoose-8.9-880000) ![Tests](https://img.shields.io/badge/tests-node%20--test%20%C2%B7%207%20passing-brightgreen)

---

## Contents

- [Overview & key features](#overview--key-features)
- [Screenshots](#screenshots)
- [Architecture & tech stack](#architecture--tech-stack)
- [Zero-config local setup & testing](#zero-config-local-setup--testing)
- [REST API reference](#rest-api-reference)
- [Key engineering decisions](#key-engineering-decisions)
- [Development workflow log (CodeZero)](#development-workflow-log-codezero)
- [Repository layout](#repository-layout)

---

## Overview & key features

CloudPulse answers four operational questions at a glance: **what is healthy, how fast is it responding, what is currently broken — and what has the AI SRE agent already fixed?** The console is organised as a multi-view SaaS workspace; a server-side state machine keeps service status consistent with open incidents, and the autonomous agent can triage, remediate, verify, and write the post-mortem for you — while a background maintenance loop and a chat guide keep the fleet (and the operator) permanently in the loop.

### Multi-view SaaS workspace shell

A fixed **left sidebar** (`Sidebar.jsx`, 240px on desktop, slide-over drawer on mobile) provides primary navigation: **Overview**, **Services**, **Incidents**, and **AI SRE Agent** — each with a live count badge (services registered, incidents total with a red dot while any are open, agent runs recorded). The sidebar footer carries the derived system-health pill (*All Systems Operational / Degraded / Outage / API Unreachable*), the `Auto-sync 15s` switch, and the active DB mode (`Atlas` / `Memory` / `Offline`). A sticky `TopHeader` shows the active view's title/subtitle plus global search, refresh, **Ping All Services**, the **Agent Notification Center** bell, and the Register Service / Report Incident actions. The **CloudPulse AI Guide** floats bottom-right on every view (`Cmd/Ctrl + /` toggles it).

| View | What it shows |
|---|---|
| **Overview** | `MetricsBar` fleet KPIs, the compact **AI SRE Autopilot banner** (Routine 30s + Auto-Heal switches, Run SRE Autopilot, last-run latency, Logs shortcut), the **Endpoint Latency & SLA Comparison** chart beside the system breakdown, and the top 3 unhealthy services as cards. |
| **Services** | The full health grid with environment tabs (`All / Production / Staging / Development`), live search, per-card 24-segment heartbeat bars, HTTP status pills, single-service probes, and delete. |
| **Incidents** | The incident board with `All / Open / Resolved` filters, inline status editing, a per-incident **AI Auto-Heal** button on open incidents, and a collapsible AI Post-Mortem on resolved ones. |
| **AI SRE Agent** | The full **Autonomous SRE Agent** command centre (`SreAgentPanel.jsx`): run autopilot sweeps, toggle **Routine Auto-Maintenance** and **Auto-Heal Mode**, and expand any recorded run to inspect its 4-step trace. |

### Autonomous SRE Auto-Remediation Agent (`/api/agent/*`)

The server-side agent (`server/utils/sreAgent.js`) is the remediation brain: `POST /api/agent/autopilot` sweeps every Degraded/Outage service and open incident; `POST /api/agent/remediate/:incidentId` heals one incident; `GET /api/agent/logs` returns the persisted run history. Each run picks a symptom-matched runbook, executes a **4-step trace — `Inspect` → `Diagnose` → `Remediate` → `Verify`** — restores a healthy latency band (18–65 ms), resolves the linked incident(s) through the same status state machine, auto-generates their post-mortems, and is stored as an `AgentAction` record. Four runbooks cover the symptom space: *Connection Pool Rotation & Cache Warm-Up* (high latency), *Traffic Drain, Container Restart & Health Verification* (outages/critical), *Shard Rebalance & Index Compaction* (staging/dev), and *Adaptive Rate-Limit & Endpoint Health Recovery* (general fallback).

Two client-side automations drive it without a human in the loop:

- **Routine 30s Auto-Maintenance** (switch on the Overview banner and the Agent panel, **on by default**): every 30 seconds the hook (`useCloudPulseData.js`) checks for stale endpoints (`lastCheckedAt` older than 2 minutes, or never checked) and bulk-pings them; if any service is then Degraded/Outage or any incident is open it fires a scheduled autopilot sweep (`trigger: "scheduled"`), otherwise it logs an “all clear” routine-sweep activity. Cycles are single-flight, skip hidden tabs, and stand down while the API is unreachable or a sweep is already running.
- **Auto-Heal Mode** (switch, off by default): fires an autopilot sweep *immediately* whenever unhealthy services or open incidents are detected — same single-flight lock, same API-reachability guard. Manual **Run SRE Autopilot** and per-incident **AI Auto-Heal** buttons work regardless of either switch.

### Agent Notification Center

Every automation outcome lands in the bell in the `TopHeader` (`AgentNotifications.jsx`, fed by `agentActivities` in the hook): completed auto-heals with `before → after` latency pills, all-clear routine sweeps, and action-needed failures (autopilot errors, failed maintenance cycles, unhealthy probe results) — each tagged with its source (`background` / `manual`), a relative timestamp, and an unread indicator. The bell badge caps at `9+`, the dropdown supports **Mark all read**, outside-click/`Escape` dismissal, and an empty state that explains routine 30s sweeps will appear there; the feed keeps the newest 40 activities. Transient toasts (bottom-right, auto-dismissing) remain a separate, short-lived channel. Background completions also stream into the AI Guide chat (below) and pulse its launcher while closed.

### CloudPulse AI Guide — chat commands & 4-step tour

The floating **CloudPulse AI Guide** (`CopilotAssistant.jsx` + the deterministic, live-data-grounded parser in `utils/copilotEngine.js`) is a chat front-end over the same hook actions and REST endpoints — no separate LLM backend. It opens with suggestion chips (**Start 4-Step Tour**, **Fleet health**, **How SRE Agent works**, **Run Autopilot**, **Resolve all incidents**) and understands free-text commands:

| Say something like… | What happens |
|---|---|
| `Register service Billing API at https://billing.example.com/health` (optionally `… in staging`) | Registers the service live (environment defaults to Production), then offers **Ping Now** / **Open Drawer** inline. |
| `Report critical incident on Checkout API: 503s from EU cluster` | Reports the incident (severity defaults to High), cascades the service status, then offers **Run Auto-Heal** inline. |
| `Resolve all open incidents` | Resolves every open incident, restores affected services, generates AI Post-Mortems, then links to them. |
| `Inspect <Service Name>` / just name a service | Opens a live telemetry snapshot card (status, latency, heartbeat) in chat. |
| `Run autopilot` / `sweep` / `fix all` | Runs a live Autopilot sweep and lists each runbook with its latency recovery. |
| `Ping all` / `check all` | Probes the fleet and summarises Operational / Degraded / Outage counts. |
| `How does the AI SRE Agent work?` | Explains runbook routing + the 4-phase execution, with the latest recorded run. |
| `Show incidents` / `fleet health` / `services` | Navigates to the matching view with a live-count summary and clickable service pills. |

The **interactive 4-step tour** (chips, welcome card, or say `tour`) walks the workspace tab-by-tab — **1 Overview** (KPIs, autopilot banner, latency/SLA chart), **2 Services** (heartbeats, HTTP pills, probes), **3 Incidents** (cascading health, AI Auto-Heal, post-mortems), **4 AI SRE Agent** (autopilot sweeps, routine maintenance, 4-phase traces, notification bell) — navigating the shell and spotlighting the active view with an emerald ring as each step lands in chat. Toggle the Guide with `Cmd/Ctrl + /`, close with `Escape`, and reset the conversation back to the welcome message at any time.

### Remaining signature features

| Feature | What it does |
|---|---|
| **Endpoint Latency & SLA Comparison** (`LatencyChart`) | On Overview: every service plotted **fastest → slowest** as a proportional bar against dashed **200 ms warning** and **500 ms critical** SLA markers (emerald → amber → rose by threshold/status), with the latency value at the end of each row. Clicking a row opens that service's drawer. |
| **24-segment heartbeat + HTTP status pills** | Every `ServiceCard` renders a **24-segment uptime heartbeat bar** (deterministically derived from service id + status via `client/src/utils/heartbeat.js` — Operational 100% healthy, Degraded 75%, Outage 35% — with an uptime %) beside a mono HTTP-style pill: **`200 OK`** (Operational, emerald), **`429 SLOW`** (Degraded, amber), **`503 ERR`** (Outage, rose). Cards also carry a status accent bar and a mini 8-bar latency sparkline. |
| **Collapsible 4-step runbook traces** | In the agent console each run row shows service, runbook, outcome (`Resolved` / `Mitigated`), and `before → after` latency; expanding it reveals the phase-coloured `Inspect / Diagnose / Remediate / Verify` steps with run id, trigger, duration, and timestamps — collapsed by default so the feed stays scannable (recent 8 shown, expandable to all). |
| **Automatic AI Post-Mortem** (`PostMortemCard`) | Resolving an incident — manually via the status picker, at creation as `Resolved`, or via agent remediation — **auto-generates a structured post-mortem** (`rootCause`, `impactSummary`, `remediationSteps[]`, `preventionAction`, `generatedAt`) on the incident. The card renders collapsibly in the incident board and in the service drawer, derived from the runbook that diagnosed the failure. |
| **`Auto-sync 15s` live polling** | A sidebar switch (on by default) refetches services + incidents + agent logs every 15 seconds; polling pauses automatically while the tab is hidden so a background tab makes no requests. |
| **Live search & filters** | Instant global search (header) filters services by name/URL/environment and incidents by title/description/service; typing on Overview jumps you to the Services grid. Composable with environment and incident-status tabs; counts stay in sync. |
| **Interactive `ServiceDetailDrawer`** | A smooth right-hand drawer (`Escape` / scrim / ✕ to close) showing the **full endpoint URL with copy-to-clipboard**, environment + status + HTTP pill, latency / last-checked / uptime statistics, and a **filtered, newest-first timeline of all open and resolved incidents** for that service — including any `PostMortemCard`s. |
| **Concurrent bulk probes** | **“Ping All Services”** in the header calls `POST /api/services/ping-all`, which health-checks every registered service **concurrently** (`Promise.all`) and returns the updated list; the UI shows a spinner and a summary toast, records a Notification Center activity, then refreshes metrics and the grid. Individual **Run Health Check** probes work per-card too. |
| **Automated incident → status cascading** | Reporting an incident immediately re-derives the linked service’s status from its open incidents (High/Critical → `Outage`, otherwise `Degraded`); resolving the *last* open incident automatically restores `Operational`. The agent reuses the exact same derivation (`server/utils/serviceHealth.js`). See the state machine below. |
| **Calm slate / cool-mist console** | Linear/Stripe-inspired soft-slate aesthetic: `#F8FAFC` canvas, frosted-white cards, hairline borders (`border-[#E2E8F0]`), diffuse shadows, and gentle status tones — sage for *Operational*, honey for *Degraded*, muted rose for *Outage*. Tabular-numeral metrics, smooth hover micro-transitions. |
| **Zero-config data** | With no `MONGODB_URI` (or an unreachable one) the server falls back to an **in-memory MongoDB** and **auto-seeds 5 services + 6 incidents** on first boot — the dashboard is explorable seconds after `npm run dev` with nothing to install. |
| **Hardened validation + tests** | Strict request validation throughout (400s with per-field `errors[]`), and a `node --test` integration suite (**7 tests, all passing**) that boots the real server against in-memory MongoDB and proves health/seeding, validation, pinging, the incident lifecycle, post-mortem generation, and both agent endpoints end-to-end. |

---

## Screenshots

### Overview & SLA Telemetry

Fleet KPIs, compact AI SRE Autopilot banner (with **Routine 30s** and **Auto-Heal** switches), side-by-side **Endpoint Latency & SLA Comparison** (`200ms` warning / `500ms` critical thresholds) and **System Health & Incident Breakdown**, plus top unhealthy services.

![CloudPulse Overview & SLA Telemetry](docs/screenshots/overview.png)

### Services Health Grid, 24-Segment Heartbeats & Service Drawer

Searchable, environment-filterable microservice grid featuring `4px` status accent bars, HTTP status pills (`200 OK`, `429 SLOW`, `503 ERR`), mini 8-bar latency sparklines, and 24-segment **24h Uptime** heartbeat bars, plus the slide-over **ServiceDetailDrawer** with copyable endpoint URL, uptime history, and resolved AI Post-Mortem timeline.

![CloudPulse Services Health Grid & 24-Segment Heartbeats](docs/screenshots/services.png)

![CloudPulse Service Detail Drawer & Post-Mortem Timeline](docs/screenshots/service-drawer.png)

### Incident Management & AI Post-Mortems

Severity-striped incident rows (`Critical`, `High`, `Medium`, `Low`) with inline status transitions, 1-click **AI Auto-Heal** triage on open incidents, and expandable **AI Post-Mortem** write-ups on resolved incidents.

![CloudPulse Incident Management & AI Post-Mortems](docs/screenshots/incidents.png)

### Autonomous SRE Agent, Notification Center & CloudPulse AI Guide

Dedicated **Autonomous SRE Agent** console showing **Routine Auto-Maintenance**, **Auto-Heal Mode**, latency recovery pills, and expandable 4-phase runbook traces (`Inspect → Diagnose → Remediate → Verify`), the **Agent Notification Center** bell listing completed auto-heal runs with `before → after` latency pills, and the **CloudPulse AI Guide** (`Cmd/Ctrl + /`) running live fleet queries and its interactive **4-Step Tour**.

![CloudPulse Agent Notification Center](docs/screenshots/agent-notifications.png)

![CloudPulse Autonomous SRE Agent 4-Step Traces](docs/screenshots/ai-sre-agent-traces.png)

![CloudPulse AI Guide Fleet Summary](docs/screenshots/ai-guide.png)

![CloudPulse AI Guide 4-Step Interactive Tour](docs/screenshots/ai-guide-tour.png)

---

## Architecture & tech stack

```mermaid
flowchart LR
    subgraph Client["client/ — React 18 + Vite 7 + Tailwind 3.4"]
        SHELL["SaaS shell<br/>Sidebar (Overview · Services · Incidents · AI SRE Agent)<br/>TopHeader · Dashboard tabs"]
        COMP["ServiceCard (24-seg heartbeat · 200/429/503 pills)<br/>ServiceDetailDrawer · LatencyChart · PostMortemCard<br/>SreAgentPanel + AutopilotBanner · modals"]
        NOTIF["AgentNotifications<br/>bell · unread badge · Mark all read"]
        GUIDE["CopilotAssistant — CloudPulse AI Guide<br/>chat commands · 4-step tour · inline action cards"]
        HOOK["useCloudPulseData<br/>Auto-sync 15s · Routine 30s maintenance<br/>Auto-Heal Mode · agentActivities · autopilot/remediate/ping"]
        ENG["copilotEngine.js<br/>deterministic intent parser (live-data grounded)"]
        API["api/client.js<br/>Axios + error interceptor<br/>/agent/logs · /agent/autopilot · /agent/remediate"]
        SHELL --> COMP
        SHELL --> NOTIF
        SHELL --> GUIDE
        GUIDE --> ENG
        GUIDE --> HOOK
        SHELL --> HOOK --> API
        HOOK --> NOTIF
    end

    subgraph Server["server/ — Express 4.21 + Mongoose 8.9"]
        R["Routes<br/>/api/health · /api/services<br/>/api/incidents · /api/agent"]
        V["Middleware<br/>validate.js · errorHandler.js"]
        C["Controllers<br/>serviceController · incidentController<br/>agentController"]
        AG["utils/sreAgent.js<br/>runbooks · 4-step traces<br/>post-mortems · autopilot sweep"]
        H["utils/serviceHealth.js<br/>incident → status state machine"]
        R --> V --> C
        C --> AG --> H
        C --> H
    end

    subgraph Data["Data layer"]
        EXT[("External MongoDB<br/>MONGODB_URI")]
        MEM[("mongodb-memory-server<br/>fallback + auto-seed")]
        AA[("AgentAction<br/>runId · steps · outcome")]
    end

    API -->|"REST/JSON"| R
    C --> EXT
    AG --> AA
    C -.->|"when URI unset/unreachable"| MEM
```

**Stack breakdown**

| Layer | Technology | Notes |
|---|---|---|
| Frontend | **React 18 + Vite 7**, **Tailwind CSS 3.4**, **Lucide** icons, **Axios** | Multi-view SaaS shell: `Sidebar` + `TopHeader` frame a tabbed `Dashboard` (Overview / Services / Incidents / AI SRE Agent). `useCloudPulseData` owns fetching, 15s auto-sync polling (hidden-tab aware), the **30s Routine Auto-Maintenance** worker, **Auto-Heal Mode**, Notification Center activities, agent runs, mutations, and toasts. `CopilotAssistant` + `copilotEngine` implement the AI Guide and tour on top of the same hook. `VITE_API_URL` overrides the API origin (defaults to `http://localhost:5000/api`). |
| Backend | **Express 4.21**, **Mongoose 8.9**, **CORS**, **dotenv** | REST API with centralized `AppError` handling; `validate.js` middleware enforces payloads; the status-sync derivation lives in `utils/serviceHealth.js` and is shared by incident writes and the agent. |
| AI SRE Agent | **`server/utils/sreAgent.js`** + `agentController`/`agentRoutes` | Symptom-matched runbooks, 4-phase step generation, incident resolution through the shared state machine, post-mortem synthesis, and a severity-ordered autopilot sweep across all unhealthy services. Every run is persisted as an `AgentAction` (`trigger` ∈ `autopilot` \| `manual_incident` \| `scheduled`). |
| AI Guide | **`CopilotAssistant.jsx`** + **`utils/copilotEngine.js`** (client-only) | Ordered intent parser over live props (services/incidents/logs/metrics): register/report/resolve commands, deep-dives, autopilot/ping execution, view navigation, and the 4-step `TOUR_STEPS` tour with shell spotlighting. Executes through the identical hook callbacks the buttons use. |
| Database | **MongoDB** via Mongoose (external **or** `mongodb-memory-server@12`) | `config/db.js` tries `MONGODB_URI` first (4s selection timeout), then transparently falls back to an in-memory instance. Empty databases are auto-seeded non-destructively on boot. Models: `Service`, `Incident` (with embedded `postMortem`), `AgentAction`. |
| Testing | **Node’s built-in `node --test`** + `node:assert/strict` + global `fetch` | `server/tests/api.test.js` boots the real `startServer()` on an ephemeral port against in-memory MongoDB — no extra test dependencies. **7 passing tests (a–g)**, verified green alongside a clean production client build. |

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

Then open **http://localhost:5173**. You should immediately see the seeded telemetry: 5 services (mixed Operational/Degraded/Outage) and 6 incidents (3 open, 3 resolved). Try **Ping All Services**, switch across the sidebar views, click a card to open its drawer, hit **AI Auto-Heal** on an open incident (watch the 4-step run appear under **AI SRE Agent** and a Post-Mortem land on the incident), toggle **Auto-Heal Mode** and let the agent sweep the fleet itself — or just leave **Routine 30s** on and watch the header bell record the background sweeps. Finally, open the **CloudPulse AI Guide** (`Cmd/Ctrl + /`), take the **4-Step Tour**, and try *“Register service … ”*, *“Report critical incident on … ”*, or *“Resolve all open incidents”* from chat.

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
npm test               # node --test tests/api.test.js — 7 integration tests, all passing (7 pass / 0 fail)
```

The suite boots the real server (`startServer({ port: 0 })`) against a throwaway in-memory MongoDB and covers:

- **(a)** `GET /api/health` (`databaseMode: "memory"`) and the auto-seeded 5 services / 6 incidents (3 open, 3 resolved);
- **(b)** `400` rejections for malformed/non-http URLs, blank names, invalid environments/severities/statuses, and malformed ObjectIds — plus the `url` → `endpointUrl` alias;
- **(c)** `POST /api/services/:id/ping` and `POST /api/services/ping-all` updating and persisting `latencyMs`, `status`, `lastCheckedAt`;
- **(d)** the incident lifecycle: a fresh service goes `Operational → Degraded` on incident creation and returns to `Operational` only when **all** its open incidents are resolved;
- **(e)** resolving an incident automatically generates a structured `postMortem` (`rootCause`, `impactSummary`, `remediationSteps[]` ≥ 4, `preventionAction`, `generatedAt`);
- **(f)** `POST /api/agent/remediate/:incidentId` — `400` on a malformed id, `404` on an unknown incident, otherwise a persisted run with steps exactly `[Inspect, Diagnose, Remediate, Verify]`, before/after latency in the healthy 18–65 ms band, the incident `Resolved` **with** post-mortem, and the service back to `Operational`;
- **(g)** `POST /api/agent/autopilot` + `GET /api/agent/logs` — the sweep remediates every unhealthy service (all services `Operational`, all incidents `Resolved` afterwards), a second sweep reports `remediatedCount: 0`, and the logs come back newest-first with populated service/incident refs.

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

Base URL: `http://localhost:5000/api` (or your `PORT`/`VITE_API_URL`). All responses are JSON. Success envelopes use `{ success: true, … }`; errors use `{ success: false, message, errors? }` (see [Errors & validation](#errors--validation)). The AI Guide and all automation call exactly these endpoints through the same client wrappers — there is no chat-only or automation-only API surface.

### Health

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Liveness + active DB mode. Returns `{ success, service: "cloudpulse-api", databaseMode: "external" \| "memory" \| "uninitialized", timestamp }`. |

### Services

| Method | Path | Request | Response / behaviour |
|---|---|---|---|
| `GET` | `/api/services` | Query (optional): `environment`, `status` | `200 { success, count, data[] }`, newest-first (`createdAt` desc). |
| `POST` | `/api/services` | Body: `{ name*, endpointUrl* \| url*, environment?, status? }` — `*` required; `url` is an alias for `endpointUrl` (normalized server-side) | `201 { success, data }`. Defaults: `environment: "Production"`, `status: "Operational"`, `latencyMs: 0`. → `400` on invalid input. (The AI Guide’s register command posts here.) |
| `POST` | `/api/services/ping-all` | No body. **Registered before `/:id/ping`** so `ping-all` is never parsed as an id. **Ignores list filters** — probes *every* registered service. | `200 { success, count, data[], checkedAt }`. All checks run **concurrently**; each service’s `latencyMs`, `status`, `lastCheckedAt` are updated & persisted (simulated probe: ~80% Operational / 15% Degraded / 5% Outage with matching latency bands). Empty DB → `200` with `count: 0, data: []`. Also fired by the 30s routine worker when endpoints go stale. |
| `POST` | `/api/services/:id/ping` | `:id` must be a valid ObjectId | `200 { success, data, ping: { status, latencyMs, checkedAt } }`; `404` unknown id, `400` malformed id. |
| `DELETE` | `/api/services/:id` | `:id` must be a valid ObjectId | `200 { success, message, deletedIncidentsCount, data }` — **cascade-deletes** all linked incidents; `404` / `400` as above. |

> **Ping note:** probes are *simulated* (`simulateHealthCheck()` + shared `applySimulatedPing()` helper) so the console is fully demoable offline. The HTTP contract — concurrency, persistence, response shapes — is the real one; swapping in actual HTTP probes later changes only the simulation function.

### Incidents

| Method | Path | Request | Response / behaviour |
|---|---|---|---|
| `GET` | `/api/incidents` | Query (optional): `serviceId`, `severity`, `status` | `200 { success, count, data[] }`, newest-first, `serviceId` populated with `{ name, endpointUrl, environment, status }`. Resolved incidents carry their embedded `postMortem` (see below). |
| `POST` | `/api/incidents` | Body: `{ serviceId*, title*, description?, severity*, status? }` | `201 { success, data, serviceStatus }`. Sets `resolvedAt` immediately if created as `Resolved` (and auto-generates the post-mortem); otherwise re-derives the linked service status (**cascading** — see below). `404` if the service doesn’t exist, `400` on invalid input. (The AI Guide’s report command posts here.) |
| `PATCH` | `/api/incidents/:id/status` | Body: `{ status* }`; `:id` must be a valid ObjectId | `200 { success, data, serviceStatus }`. Sets/clears `resolvedAt`; on `Resolved` it **auto-generates the AI post-mortem** if one doesn't exist yet, then re-derives the linked service status (**cascading**). `404` unknown incident, `400` invalid status/id. |

**Status cascading (both incident writes):** after every create/status-change, the server loads *all* non-`Resolved` incidents for the linked service and sets:

- any open incident with severity **High/Critical** → service **`Outage`**;
- else any open incident → **`Degraded`**;
- else (none open) → **`Operational`**.

The derived status is returned as `serviceStatus` in the mutation response, so the client can toast exactly what changed.

**AI Post-Mortem object** (embedded on the incident at resolution, rendered by `PostMortemCard`):

```jsonc
"postMortem": {
  "rootCause": "Connection pool exhaustion and downstream queue backpressure degraded … (incident title/description).",
  "impactSummary": "High severity incident on <Service> (<Environment>) lasted <duration>. Latency recovered from Xms to Yms.",
  "remediationSteps": ["[Inspect] …", "[Diagnose] …", "[Remediate] …", "[Verify] …"],
  "preventionAction": "Enforce bounded connection pool timeouts, enable adaptive circuit breaking, …",
  "generatedAt": "2026-…"
}
```

### AI SRE Agent

| Method | Path | Request | Response / behaviour |
|---|---|---|---|
| `GET` | `/api/agent/logs` | Query (optional): `limit` (default `50`, max `100`) | `200 { success, count, data[] }` — persisted `AgentAction` runs, **newest-first**, with `serviceId` populated (`{ name, endpointUrl, environment, status }`) and `incidentId` populated (`{ title, severity, status }`). Polled by Auto-sync and rendered in the Agent view, Overview banner, and AI Guide summaries. |
| `POST` | `/api/agent/autopilot` | Optional body: `{ trigger?: "autopilot" \| "scheduled" }` (anything else normalizes to `"autopilot"`; the 30s routine worker sends `"scheduled"`) | `200 { success, remediatedCount, actions[], summary }`. Sweeps **every** `Degraded`/`Outage` service plus any service with open incidents, grouped per service and ordered by severity (Critical → Low): each service's open incidents are resolved, its status re-derived via the shared state machine, latency restored to the healthy 18–65 ms band, and one run logged per service. On a healthy fleet it returns `remediatedCount: 0` with an “All systems operational” summary. |
| `POST` | `/api/agent/remediate/:incidentId` | `:incidentId` must be a valid ObjectId (`validateObjectId` → `400`, never a 500) | `200 { success, action, incident, serviceStatus }` — runs the full 4-phase runbook for that one incident, resolves it (with post-mortem), and restores service health. `404` for an unknown incident or a missing linked service. |

**An `AgentAction` run** (`server/models/AgentAction.js`):

```jsonc
{
  "runId": "sre-9f3ac217",
  "trigger": "autopilot" | "manual_incident" | "scheduled",   // sweep vs AI Auto-Heal button vs 30s routine worker
  "serviceId": { "name": "…", "endpointUrl": "…", "environment": "…", "status": "Operational" },
  "incidentId": { "title": "…", "severity": "…", "status": "Resolved" },
  "diagnosis": "…",
  "runbookExecuted": "Connection Pool Rotation & Cache Warm-Up",
  "steps": [                                      // always exactly these four phases, in order
    { "phase": "Inspect",   "message": "Sampled … telemetry: status=…, p95 latency=…", "timestamp": "…" },
    { "phase": "Diagnose",  "message": "Identified …", "timestamp": "…" },
    { "phase": "Remediate", "message": "Rotated … / drained traffic / rebalanced …", "timestamp": "…" },
    { "phase": "Verify",    "message": "Health probe passed with …ms; service confirmed Operational.", "timestamp": "…" }
  ],
  "outcome": "Resolved" | "Mitigated",
  "beforeLatencyMs": 1420, "afterLatencyMs": 41, "durationMs": 37,
  "createdAt": "…"
}
```

**Runbook selection** (`selectRunbook` in `utils/sreAgent.js`) maps symptoms to remediation:

| Runbook | Selected when | Phase narrative |
|---|---|---|
| `HIGH_LATENCY` — *Connection Pool Rotation & Cache Warm-Up* | Latency > 500 ms (non-Outage), or latency/pool/cache symptoms | Pool contention + cold cache → rotate pool, flush stale sockets, pre-warm hot keys |
| `CRITICAL_OUTAGE` — *Traffic Drain, Container Restart & Health Verification* | `Outage`, High/Critical severity, or timeout/502/503/crash symptoms | Unresponsive workers → drain ingress, rolling restart, canary-verify 0% 5xx |
| `STAGING_SLOWDOWN` — *Shard Rebalance & Index Compaction* | Staging/Development, or shard/index/consumer symptoms | Uneven shards → online rebalance, index compaction, offset re-sync |
| `GENERAL_RECOVERY` — *Adaptive Rate-Limit & Endpoint Health Recovery* | Fallback | Transient dependency jitter → adaptive rate-limit, clear dead-letter retries, reset breaker |

The same runbook drives the diagnosis prose, the 4-step trace, and the post-mortem (`rootCause` / `remediationSteps` / `preventionAction`) written onto every incident the run resolves — so the agent's logs, the incident's post-mortem, and the latency recovery always tell the same story.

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
| Any `:id` route param (services, incidents, and agent `:incidentId`) | `validateObjectId` → `400` (never a 500 `CastError`) |
| Unknown routes / malformed JSON / Mongoose `ValidationError` & `CastError` | `notFoundHandler` (404) / `errorHandler` (400) |

---

## Key engineering decisions

### 1. Automated incident → service state machine

Service status is **derived, never hand-edited**: `syncServiceStatusFromOpenIncidents(serviceId)` (in `server/utils/serviceHealth.js`, shared by `incidentController` and the agent) recomputes it from the service’s open incidents after every incident write — `Outage` if any High/Critical incident is open, else `Degraded` if any incident is open, else `Operational`. Deriving (instead of incrementing/decrementing a stored counter) makes the cascade idempotent and self-healing: resolving incidents in any order, or creating an already-`Resolved` incident, always lands on the correct status. The lifecycle test (d) proves the subtle case — resolving *one of two* open incidents must keep the service `Degraded` — and the agent leans on the same derivation so an AI-healed service can never disagree with a manually-resolved one.

### 2. Zero-config in-memory database fallback

`config/db.js` tries `MONGODB_URI` with a short 4s selection timeout, then transparently falls back to `mongodb-memory-server`; `startServer()` then runs a non-forcing seed (only when both collections are empty). The payoff is evaluator-friendly: `npm install && npm run dev` in each folder yields a fully populated console with **no database to install, provision, or migrate** — while production simply sets `MONGODB_URI` and gets the external path with identical code. The same fallback powers the test suite, so tests exercise the real Mongoose models with disposable data.

### 3. One remediation path for manual, autonomous, and scheduled healing

All agent entry points — single-incident `remediate`, fleet-wide `autopilot`, and 30s scheduled sweeps — funnel through a single `executeServiceRemediation()` in `utils/sreAgent.js`: pick runbook → build diagnosis + 4 steps → resolve the target incident(s) and stamp their post-mortems → re-derive service status via the shared state machine → restore healthy latency → persist the `AgentAction`. Because there is exactly one path, the per-incident **AI Auto-Heal** button, a manual sweep, and a background cycle can never drift apart in behaviour, response shape, or logging; they differ only in the persisted `trigger` (`manual_incident` / `autopilot` / `scheduled`). Client-side, both automations are deliberately just triggers: `useCloudPulseData` calls the same `triggerAutopilot()` the buttons call.

### 4. Background automation is guarded, single-flight, and observable

The 30s Routine Auto-Maintenance worker and immediate Auto-Heal Mode share hard guards — a ref lock so overlapping polls/cycles can never double-fire a sweep, hidden-tab skips, a stand-down while loading or the API is unreachable, and a 2-minute staleness threshold so the worker only bulk-pings when telemetry has actually gone stale. Crucially, automation is *observable*, not silent: every cycle records a typed activity (`completed` / `all_clear` / `action_needed`, capped at the newest 40) that feeds both the Notification Center bell and the AI Guide chat stream, so a human can always answer “what did the agent do while I was away?”.

### 5. A grounded Guide and honest, derived telemetry

The CloudPulse AI Guide is a deterministic intent parser over live props — it quotes real counts, latencies, and run history, asks for a URL/service name when a command is underspecified, and executes through the identical hook callbacks as the buttons (register → `POST /api/services`, report → `POST /api/incidents`, heal → `POST /api/agent/remediate/:incidentId`), so chat can never perform an action the UI cannot. The same honesty applies fleet-wide: the 24-segment heartbeat is deterministically derived from service id + current status (shared via `client/src/utils/heartbeat.js` by card and drawer alike), the HTTP pills (`200 OK` / `429 SLOW` / `503 ERR`) are a pure mapping of that same status, `LatencyChart` plots real current `latencyMs` against fixed 200/500 ms SLA thresholds, and health probes are openly simulated behind the real HTTP contract. Pretty *and* consistent — and the moment real check history lands in the database, only the derivation functions need to change.

### 6. Contract-first details worth noticing

- **Route ordering:** `POST /ping-all` is registered *before* `/:id/ping`, and `GET /agent/logs` before `/agent/remediate/:incidentId` — otherwise Express would capture literal segments as `:id`s (→ 400). Bulk probes deliberately ignore list filters: “ping all” means *all*.
- **`url` alias:** the API accepts both `url` and `endpointUrl`, normalizing to the canonical `endpointUrl` in middleware — additive compatibility, zero client breakage.
- **Testable boot:** `startServer({ port })` accepts an ephemeral port and skips signal-handler/`process.exit` wiring unless run directly, so `node --test` can boot and cleanly close a real server; `npm start` shutdown behaviour is unchanged.
- **Shared ping path:** single and bulk pings funnel through one `applySimulatedPing()` helper, so the two endpoints can never drift apart.
- **Post-mortem idempotency:** generation is guarded by `if (!postMortem?.generatedAt)` on every resolution path (manual PATCH, create-as-Resolved, agent remediation), so re-resolving or re-healing an incident never overwrites its original write-up.

---

## Development workflow log (CodeZero)

All activities below were planned, built, and verified incrementally inside VS Code using the **CodeZero AI IDE extension (Frigga Labs)** — each as an approved plan → task tree → per-task evidence (build/test output) → reviewable commits. (These are distinct from the product’s own “activities”/seed data above; the in-app “Auto-sync”, heartbeat, Auto-Heal, Routine Maintenance, Notification Center, and AI Guide features are part of the deliverables below.)

### Activity 1 — Soft-slate UI redesign *(branch: `code0/redesign-client-soft-slate`)*

Rebuilt the entire `/client` around a calm Linear/Stripe-inspired system: cool-mist `#F6F8FA`/`#F8FAFC` canvas with radial gradients, frosted cards with hairline borders and diffuse shadows, muted sage/honey/rose status pills, Inter/Plus Jakarta Sans + tabular-numeral metrics, **live search**, a working **Auto-sync 15s** polling toggle (hidden-tab aware), and **24-segment uptime heartbeat bars**. Verified with `cd client && npm run build` at every step; this pass also caught and fixed a broken toggle state that would have crashed at runtime.

### Activity 2 — ServiceDetailDrawer + bulk health checks *(branch: `code0/service-detail-drawer-bulk-ping`)*

Added `POST /api/services/ping-all` (concurrent `Promise.all` probes returning the full updated list) end-to-end: shared `applySimulatedPing()` helper, `pingAllServices()` API client, `pingAll()`/`pingingAll` hook state, and a spinner-backed **Ping All Services** header button. Made `ServiceCard` clickable with correct `stopPropagation` on its link/buttons (plus keyboard support), extracted the heartbeat into a shared util, and shipped the right-hand **`ServiceDetailDrawer`** — full URL with copy-to-clipboard, stats, and the service’s complete incident timeline. Verified via production build + `node --check` on the server files (no server was listening in that environment, so the live curl smoke test was honestly deferred — Activity 3 later closed that gap with real tests).

### Activity 3 — API hardening + integration tests *(branch: `code0/server-validation-integration-tests`)*

Hardened `POST /api/services` validation (including the `url` → `endpointUrl` alias normalization) and made `startServer({ port })` safely bootable from tests without changing production shutdown. Wrote `server/tests/api.test.js` using **Node’s built-in `node --test`** against in-memory MongoDB, covering (a) health + auto-seeded data, (b) 400 validation rejections and ObjectId guards, (c) single + bulk ping persistence, and (d) the incident lifecycle restoring `Operational` only after *all* open incidents resolve. `cd server && npm test` → green; client build re-verified green.

### Activity 4 — Comprehensive README *(branch as built)*

Synthesized the then-current architecture, API contract (from the live routes/controllers/middleware), setup incl. the macOS `PORT=5001` / `VITE_API_URL` AirPlay workaround, and the decision/workflow record — verified against the codebase and re-proven by re-running `cd server && npm test` and `cd client && npm run build` after writing.

### Activity 5 — Multi-view SaaS shell + Autonomous SRE Agent

Rebuilt the console as a four-view SaaS workspace (left `Sidebar` + `TopHeader`; Overview · Services · Incidents · AI SRE Agent tabs in `Dashboard`), extracted the status-sync state machine into `utils/serviceHealth.js`, and shipped the **Autonomous SRE Auto-Remediation Agent** end-to-end: `models/AgentAction.js` run store, `utils/sreAgent.js` runbooks/post-mortem generator/autopilot sweep, `controllers/agentController.js` + `routes/agentRoutes.js` (`/autopilot`, `/remediate/:incidentId`, `/logs`), the `SreAgentPanel` console with **Auto-Heal Mode** and collapsible `Inspect → Diagnose → Remediate → Verify` traces, per-incident **AI Auto-Heal**, automatic `PostMortemCard` generation on every resolution path, the **Endpoint Latency & SLA Comparison** `LatencyChart`, and `ServiceCard`s carrying the 24-segment heartbeat with `200 OK` / `429 SLOW` / `503 ERR` pills. Tests (e)–(g) were added for post-mortems and both agent endpoints (**7 passing**).

### Activity 6 — Background auto-maintenance, Notification Center & CloudPulse AI Guide *(final architecture, this document)*

Made the agent genuinely autonomous and observable: the **30s Routine Auto-Maintenance** worker in `useCloudPulseData` (stale-endpoint bulk ping → scheduled sweep → all-clear activity, single-flight and hidden-tab/API aware, on by default) alongside immediate **Auto-Heal Mode**; the **Agent Notification Center** bell in `TopHeader` (`AgentNotifications.jsx`: typed completed/all-clear/action-needed activities with latency pills, source tags, unread badge, mark-all-read); and the **CloudPulse AI Guide** (`CopilotAssistant.jsx` + `utils/copilotEngine.js`): a `Cmd/Ctrl + /` chat surface with live-data-grounded commands (register service, report/resolve incidents, deep-dives, autopilot & ping-all execution, inline action cards, background-activity streaming) and the **interactive 4-step tour** spotlighting Overview → Services → Incidents → AI SRE Agent. The `scheduled` trigger was added to the agent contract and `AgentAction` enum so background runs are distinguishable in the logs. This README was rewritten in full to match the final codebase — re-verified with `cd server && npm test` (**7 pass / 0 fail**) and `cd client && npm run build` (clean, zero errors).

---

## Repository layout

```text
cloudpulse-mern/
├── client/                      # React + Vite + Tailwind SaaS workspace UI
│   ├── index.html, vite.config.js, tailwind.config.js
│   └── src/
│       ├── api/client.js        # Axios instance, interceptors, endpoint wrappers (services · incidents · ping-all · agent)
│       ├── components/
│       │   ├── Sidebar.jsx      # Left SaaS shell nav: Overview · Services · Incidents · AI SRE Agent (+ counts, Auto-sync, DB mode, tour spotlight)
│       │   ├── TopHeader.jsx    # Sticky per-view header: search · refresh · Ping All · Notification bell · Report/Register actions
│       │   ├── AgentNotifications.jsx # Notification Center dropdown: typed activities, unread badge, Mark all read
│       │   ├── CopilotAssistant.jsx   # CloudPulse AI Guide: chat UI, suggestion chips, inline cards, background-activity stream
│       │   ├── SreAgentPanel.jsx# Autopilot banner + full agent console (Routine 30s, Auto-Heal Mode, collapsible 4-step traces)
│       │   ├── LatencyChart.jsx # Endpoint Latency & SLA Comparison (fastest→slowest vs 200/500ms markers)
│       │   ├── PostMortemCard.jsx# Collapsible AI post-mortem (root cause · impact · steps · prevention)
│       │   ├── ServiceCard.jsx  # Card w/ 24-seg heartbeat, latency sparkline, 200 OK / 429 SLOW / 503 ERR pill
│       │   ├── SystemBreakdownCard.jsx · MetricsBar.jsx · StatusBadge.jsx · SearchInput.jsx
│       │   ├── ServiceDetailDrawer.jsx   # URL + copy, stats, incident timeline (w/ PostMortemCards)
│       │   ├── IncidentRow.jsx  # Incident row w/ inline status edit + AI Auto-Heal button
│       │   ├── AddServiceModal.jsx · ReportIncidentModal.jsx
│       │   └── Navbar.jsx       # Legacy header (superseded by Sidebar + TopHeader; not mounted)
│       ├── hooks/useCloudPulseData.js  # Fetch/mutate state, Auto-sync 15s, Routine 30s worker, Auto-Heal Mode, agentActivities, toasts
│       ├── pages/Dashboard.jsx  # Shell composition: Overview · Services · Incidents · AI SRE Agent tabs (+ tour spotlight, Copilot mount)
│       └── utils/               # formatters (time/URL) · heartbeat (24-segment, shared) · copilotEngine (AI Guide intents + TOUR_STEPS)
├── server/                      # Express + Mongoose API
│   ├── config/db.js             # MONGODB_URI → mongodb-memory-server fallback
│   ├── controllers/             # serviceController (ping/ping-all) · incidentController (status sync + post-mortem)
│   │                            # agentController (autopilot · remediate · logs)
│   ├── middleware/              # validate.js · errorHandler.js (AppError)
│   ├── models/                  # Service · Incident (embedded postMortem) · AgentAction (runId · steps · outcome · trigger)
│   ├── routes/                  # serviceRoutes (ping-all before :id/ping) · incidentRoutes · agentRoutes (/api/agent/*)
│   ├── tests/api.test.js        # node --test integration suite (a–g, 7 tests)
│   ├── utils/                   # sreAgent.js (runbooks · traces · post-mortems · sweep)
│   │                            # serviceHealth.js (incident → status state machine) · seed.js (5 services + 6 incidents)
│   └── server.js                # App factory + startServer({ port }) entry point (/api/agent mounted)
└── README.md
```
