# Where is Fred? — self-hosted

A tiny PHP + Leaflet page that shows Fred's last reported position:
map, raw coordinates, Plus Code, what3words link-out, last-seen,
accuracy, battery and speed. Location pings come from the OwnTracks
iOS app in HTTP mode. No database, no build step.

## Files

- `index.html` — the map page (Leaflet + OpenStreetMap tiles via CDN)
- `api.php` — POST accepts OwnTracks location JSON; GET returns latest + history
- `config.php` — token, history size, optional coordinate fuzzing
- `data/pings.json` — created automatically on first ping (keep `data/` writable by PHP, not web-readable; the included `.htaccess` denies access on Apache — on nginx, add a `location` deny rule for `/data/`)

## Deploy

1. Upload the folder to any PHP host (7.4+), ideally over HTTPS.
2. Edit `config.php`: set `WIF_TOKEN` to a long random string.
3. Make sure `data/` is writable by the web server.

## OwnTracks iOS setup

1. Install **OwnTracks** from the App Store, allow Location = Always.
2. Settings → Connection → Mode: **HTTP**.
3. URL: `https://your-server.example/where-is-fred/api.php`
4. Authentication: add header `Authorization: Bearer YOUR_TOKEN`
   (or append `?token=YOUR_TOKEN` to the URL).
5. Set a Tracker ID (e.g. `FR`), then tap the publish/arrow button
   to send a test ping. The page should update within seconds;
   it refreshes itself every 30 seconds.

OwnTracks sends pings based on movement/significant-change in the
background; use "Move" monitoring mode for frequent updates
(more battery), "Significant" for gentle updates.

## Test without the phone

```bash
curl -X POST https://your-server.example/where-is-fred/api.php \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"_type":"location","lat":51.1406,"lon":-0.4853,"tst":1767091200,"acc":12,"batt":78,"vel":0,"tid":"FR"}'
```

## Privacy notes

- The map page itself is public to anyone with the URL. Put it behind
  your server's auth (e.g. HTTP basic auth) or a hard-to-guess path if
  you don't want the world watching.
- `WIF_COORD_DECIMALS` in `config.php` can fuzz stored coordinates
  (3 ≈ 110 m, 2 ≈ 1.1 km) if you ever share the page.
- History is capped (default last 500 pings) in `data/pings.json`;
  delete that file to wipe history.
