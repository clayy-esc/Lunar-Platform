<p align="center">
  <img src="client/public/Lunar.png" alt="Lunar Platform logo" width="160" />
</p>

<h1 align="center">Lunar Platform</h1>

<p align="center">A survey platform for creating thoughtful questionnaires, collecting responses, and understanding results.</p>

## About Lunar

Lunar brings survey creation, respondent experience, and response analysis into one workspace. Build a survey, control how questions flow with branching logic, tailor its appearance, then share a public link and review the results from the dashboard.

The platform is designed to support the complete survey lifecycle: authoring and previewing, publishing and collecting, and analyzing and exporting responses.

## What you can do

### Build and refine surveys

- Create surveys with a range of question types and configure their options.
- Use branching rules to direct respondents through relevant questions.
- Preview the survey before publishing it.

### Design the respondent experience

- Customize colors, fonts, corner roundness, and page layout.
- Publish a public respondent page that adapts to different screen sizes.
- Let respondents resume a saved draft when returning to a survey.

### Collect and understand responses

- Share a public survey link and control survey publishing status.
- Review submissions and survey analytics in the dashboard.
- Export response data as CSV or JSON for further analysis.

### Manage surveys in one workspace

- Create and organize surveys from the dashboard.
- Manage account settings and survey configuration.

## Typical workflow

1. Create a survey and add questions.
2. Set up any branching logic and customize the survey's appearance.
3. Preview the respondent experience, then publish and share its link.
4. Review analytics and submissions, and export results when needed.

## Project structure

| Path | Description |
| --- | --- |
| `client/` | React, TypeScript, and Vite frontend |
| `server/` | Express API and MongoDB data layer |
| `shared/` | Logic and CSV-safety helpers shared with the client |

## Run locally

### Requirements

- Node.js 20.19+ or 22.12+ for the frontend toolchain (the API itself supports Node.js 18+).
- npm and a MongoDB database.

### Start the API

```powershell
cd server
npm ci
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env` instead of `Copy-Item`. Set `MONGODB_URI` and a strong, unique `JWT_SECRET` in the new `.env` file. The example uses port `5001` to match the Vite development proxy.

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

Open the local URL printed by Vite (normally `http://localhost:5173`). Requests to `/api` are proxied to the API on port `5001`.

## Configuration

The API reads these variables from `server/.env`:

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection URI |
| `JWT_SECRET` | Yes | Secret used to sign authentication tokens |
| `PORT` | No | API port; defaults to `5000` when unset |
| `JWT_EXPIRES_IN` | No | Token lifetime; defaults to `7d` |
| `CLIENT_URL` | No | Frontend origin used for CORS; defaults to `http://localhost:5173` |

For production frontend builds, set `VITE_API_URL` to the API origin, such as `https://api.example.com`. The client appends `/api` when needed. Do not commit `.env` files or production secrets.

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

1. **API:** deploy `server/` to a Node.js host, install with `npm ci`, and start with `npm start`. Configure `MONGODB_URI`, `JWT_SECRET`, the public frontend origin in `CLIENT_URL`, and any host-provided `PORT`. Check the `/health` endpoint after deployment.
2. **Frontend:** deploy `client/` as a static Vite site. Set `VITE_API_URL`, run `npm ci` and `npm run build`, and publish `dist/`. Configure the static host to send application routes to `index.html`; `client/vercel.json` provides this rewrite for Vercel.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).
