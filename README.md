# CloudPulse — Microservice Uptime & Incident Tracker

A full-stack MERN (MongoDB, Express, React, Node.js) monorepo for monitoring microservice uptime, latency, and incident lifecycle management.

## Repository Structure

```text
cloudpulse-mern/
├── client/                  # React (Vite) + Tailwind CSS + Lucide observability UI
│   └── src/
│       ├── api/             # Axios instance & response error interceptors
│       ├── components/      # Navbar, MetricsBar, ServiceCard, Modals, IncidentRow, StatusBadge
│       ├── hooks/           # useCloudPulseData live state & mutation hook
│       ├── pages/           # Dashboard page
│       └── utils/           # Relative time, timestamp & URL formatters
├── server/                  # Node.js + Express + Mongoose REST API
│   ├── config/              # MongoDB connection with mongodb-memory-server fallback
│   ├── controllers/         # Route handlers & incident/service status sync logic
│   ├── middleware/          # Input validation & centralized error handling
│   ├── models/              # Mongoose schemas (Service, Incident)
│   ├── routes/              # Express API routes
│   ├── utils/               # Auto-seed & CLI database seed script
│   └── server.js            # Express app entry point
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB (optional — if `MONGODB_URI` is missing or unreachable, the server automatically falls back to `mongodb-memory-server` and seeds sample data on startup)

### 1. Server Setup

```bash
cd server
npm install
npm run dev   # starts API on http://localhost:5000 (auto-seeds empty DB)
```

Optional: copy `.env.example` to `.env` to point at an external MongoDB instance, or run `npm run seed` to reset and re-seed 5 cloud services and 6 incidents.

### 2. Client Setup

```bash
cd client
npm install
npm run dev   # starts Vite dev server on http://localhost:5173
```

Optional: copy `client/.env.example` to `client/.env` to override `VITE_API_URL` (defaults to `http://localhost:5000/api`).

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | API health check & active database mode (`external` / `memory`) |
| `GET` | `/api/services` | List all monitored services |
| `POST` | `/api/services` | Register a new service (validates URL & required fields) |
| `POST` | `/api/services/:id/ping` | Simulate a health check, updating latency, timestamp, and status |
| `DELETE` | `/api/services/:id` | Delete a service and cascade delete its linked incidents |
| `GET` | `/api/incidents` | List all incidents (populated with service metadata) |
| `POST` | `/api/incidents` | Report an incident and auto-update service status by severity |
| `PATCH` | `/api/incidents/:id/status` | Update incident status; restores service to `Operational` when all incidents resolve |

## Pushing to GitHub

If you have created a public `cloudpulse-mern` repository on GitHub:

```bash
git remote add origin https://github.com/<your-username>/cloudpulse-mern.git
git push -u origin main
```
