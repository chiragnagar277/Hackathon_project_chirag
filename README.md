# Autonomous AI Creator

The project is packaged as a single Node.js application that serves the existing browser UI and exposes the backend API.

## Run locally

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and configure PostgreSQL, JWT, and Anthropic settings.
3. Apply the schema: `npm run migrate`
4. Start the app: `npm start`
5. Open `http://localhost:3000`

The health check is available at `GET /api/health`.
