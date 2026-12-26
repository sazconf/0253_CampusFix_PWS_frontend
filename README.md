# CampusFix Web Frontend

React + Vite + Tailwind CSS frontend consuming the deployed CampusFix Web Service v2.0 REST API.

## Local Development

```bash
npm install
npm run dev
```

Default API base URL (configured in `.env`):
`VITE_API_BASE_URL=https://0253campusfixpws.vercel.app/api/v1`

## Build & Vercel Deploy

```bash
npm run build
```

Push this folder as a separate GitHub repository, import into Vercel, set `VITE_API_BASE_URL` in Vercel Environment Variables, and deploy.
