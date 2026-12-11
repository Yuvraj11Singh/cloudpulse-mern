# CloudPulse — Microservice Uptime & Incident Tracker

A full-stack MERN (MongoDB, Express, React, Node.js) monorepo for monitoring microservice uptime, latency, and incident lifecycle management.

## Repository Structure

```text
cloudpulse-mern/
├── client/          # React frontend (to be scaffolded)
├── server/          # Node.js + Express + Mongoose REST API
│   ├── config/      # Database connection setup
│   ├── controllers/ # Route handlers & business logic
│   ├── middleware/  # Input validation & centralized error handling
│   ├── models/      # Mongoose schemas (Service, Incident)
│   ├── routes/      # Express API routes
│   ├── utils/       # Database seed script
│   └── server.js    # Express app entry point
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- MongoDB (local instance or MongoDB Atlas URI)

### Server Setup

1. Navigate to `/server` and install dependencies:
   ```bash
   cd server
   npm install
   ```
2. Create a `.env` file from `.env.example`:
   ```bash
   cp .env.example .env
   ```
3. Seed sample services and incidents:
   ```bash
   npm run seed
   ```
4. Start the API server:
   ```bash
   npm run dev   # development with nodemon
   npm start     # production
   ```

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | API health check |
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
