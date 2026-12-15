<p align="center">
  <img src="client/public/Lunar.png" alt="Lunar Platform logo" width="160" />
</p>

<h1 align="center">Lunar Platform</h1>

<p align="center">Create, publish, and analyze surveys with a customizable respondent experience.</p>

## Features

- Build surveys with multiple question types and branching logic.
- Preview surveys and customize colors, fonts, corner roundness, and layouts.
- Publish public respondent links with draft recovery.
- Review submissions, analytics, and export response data as CSV or JSON.
- Manage surveys and accounts from a responsive dashboard.

## Project structure

| Path | Description |
| --- | --- |
| `client/` | React, TypeScript, and Vite frontend |
| `server/` | Express API and MongoDB data layer |
| `shared/` | Logic and CSV-safety helpers shared with the client |

## Requirements

- Node.js 20.19+ or 22.12+ for the frontend toolchain. The API itself supports Node.js 18+.
- npm.
- A MongoDB database and connection URI.

## Local development

### Start the API

```powershell
cd server
npm ci
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env` instead of `Copy-Item`.

Edit `server/.env` and set `MONGODB_URI` and a strong, unique `JWT_SECRET`. The example sets `PORT=5001` to match the Vite development proxy. Then start the API:

```powershell
npm run dev
```

### Start the frontend

In another terminal:

```powershell
cd client
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). In development, requests to `/api` are proxied to the API on port `5001`.

## Environment variables

The API reads these variables from `server/.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | Secret used to sign authentication tokens |
| `PORT` | No | API port; defaults to `5000` when unset |
| `JWT_EXPIRES_IN` | No | Token lifetime; defaults to `7d` |
| `CLIENT_URL` | No | Frontend origin used for CORS; defaults to `http://localhost:5173` |

The frontend accepts `VITE_API_URL` at build time. Set it to the API origin, for example `https://api.example.com`; the client appends `/api` when needed. If unset, it uses `/api`, which is suitable when a same-origin reverse proxy is configured.

Do not commit `.env` files or production secrets.

## Tests and checks

Run from the repository root:

```sh
npm --prefix client test
npm --prefix client run lint
npm --prefix client run build
npm --prefix server test
```

## Deployment

Deploy the frontend and API as separate services:

1. **API:** deploy the `server/` directory to a Node.js host. Install with `npm ci` and start with `npm start`. Configure `MONGODB_URI`, a strong `JWT_SECRET`, the public frontend origin in `CLIENT_URL`, and any host-provided `PORT`. The health endpoint is `/health`.
2. **Frontend:** deploy the `client/` directory as a static Vite site. Set `VITE_API_URL` to the deployed API origin before building, run `npm ci` and `npm run build`, and publish the generated `dist/` directory. Configure the static host to send application routes to `index.html`; `client/vercel.json` contains the SPA rewrite for Vercel.

Ensure the API's CORS configuration allows the deployed frontend origin and that the API host can reach the MongoDB database.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
