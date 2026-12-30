# Where is Fred?

Live location page: https://whereisfred.vercel.app

Fred's iPhone sends GPS pings via the OwnTracks iOS app (HTTP mode);
the page shows a map, raw coordinates, Plus Code, a what3words
link-out, last-seen time, accuracy, battery and speed.

## How it works

- `index.html` — Leaflet + OpenStreetMap page; polls `/api/location` every 30s.
- `api/location.js` — Vercel serverless function.
  - `POST` accepts OwnTracks location JSON. Auth: `Authorization: Bearer <WIF_TOKEN>`,
    HTTP Basic with the token as password (what OwnTracks iOS sends), or `?token=`.
  - `GET` returns `{ latest, history }`.
  - Pings are stored as JSON in a private Vercel Blob store (`pings.json`),
    capped at `WIF_MAX_PINGS` (default 500).
- `middleware.js` — HTTP Basic auth on the page and the GET readout
  (user `fred`, password from `WIF_VIEW_PASSWORD`). OwnTracks POSTs are
  exempt here and authenticate with `WIF_TOKEN` in the function.

## Environment variables (Vercel project `wif`)

- `WIF_TOKEN` — secret OwnTracks sends as its password.
- `WIF_VIEW_PASSWORD` — password for viewing the map.
- `WIF_MAX_PINGS` — history cap (optional).
- `WIF_COORD_DECIMALS` — coordinate rounding for fuzzing (optional, 6 = precise).
- `BLOB_READ_WRITE_TOKEN` — set automatically by the Blob store.

## OwnTracks iOS setup

1. Mode: **HTTP** (Host/Port fields are MQTT leftovers; leave blank).
2. URL: `https://whereisfred.vercel.app/api/location`
3. Authentication ON, UserID `fred`, Password = the `WIF_TOKEN` value.
4. Tracker ID: `FR`. Location permission: Always.

Runs on Vercel's free Hobby plan.
