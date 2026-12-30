import { put, get } from '@vercel/blob';

const PATHNAME = 'pings.json';
const MAX_PINGS = parseInt(process.env.WIF_MAX_PINGS || '500', 10);
const DECIMALS = parseInt(process.env.WIF_COORD_DECIMALS || '6', 10);

async function loadPings() {
  try {
    const result = await get(PATHNAME, { access: 'private' });
    if (!result || result.statusCode !== 200) return [];
    const text = await new Response(result.stream).text();
    const data = JSON.parse(text);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function savePings(pings) {
  await put(PATHNAME, JSON.stringify(pings), {
    access: 'private',
    contentType: 'application/json',
    allowOverwrite: true,
    addRandomSuffix: false,
  });
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'POST') {
    const auth = req.headers.authorization || '';
    const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    let basicPass = '';
    if (auth.startsWith('Basic ')) {
      const decoded = Buffer.from(auth.slice(6), 'base64').toString('utf8');
      basicPass = decoded.includes(':') ? decoded.slice(decoded.indexOf(':') + 1) : decoded;
    }
    const token = bearer || basicPass || req.query.token || '';
    if (!process.env.WIF_TOKEN || token !== process.env.WIF_TOKEN) {
      return res.status(401).json({ error: 'unauthorized' });
    }
    const payload = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    if ((payload._type || 'location') !== 'location') {
      return res.status(200).json([]);
    }
    if (payload.lat == null || payload.lon == null) {
      return res.status(400).json({ error: 'lat/lon required' });
    }
    const round = (n) => Math.round(n * 10 ** DECIMALS) / 10 ** DECIMALS;
    const ping = {
      lat: round(Number(payload.lat)),
      lon: round(Number(payload.lon)),
      tst: payload.tst ? Number(payload.tst) : Math.floor(Date.now() / 1000),
      acc: payload.acc != null ? Number(payload.acc) : null,
      batt: payload.batt != null ? Number(payload.batt) : null,
      vel: payload.vel != null ? Number(payload.vel) : null,
      alt: payload.alt != null ? Number(payload.alt) : null,
      cog: payload.cog != null ? Number(payload.cog) : null,
      tid: payload.tid ? String(payload.tid).slice(0, 8) : null,
      received: Math.floor(Date.now() / 1000),
    };
    const pings = await loadPings();
    pings.push(ping);
    await savePings(pings.slice(-MAX_PINGS));
    // OwnTracks expects a JSON array response; empty is fine.
    return res.status(200).json([]);
  }

  if (req.method === 'GET') {
    const pings = await loadPings();
    const lastSeenTst = pings.length ? pings[pings.length - 1].tst : null;
    const recent = parseInt(req.query.recent || '0', 10);
    if (recent > 0) {
      const cutoff = Math.floor(Date.now() / 1000) - recent;
      const fresh = pings.filter((ping) => ping.tst >= cutoff);
      return res.status(200).json({
        latest: fresh.length ? fresh[fresh.length - 1] : null,
        history: fresh.slice(-100),
        lastSeenTst,
      });
    }
    return res.status(200).json({
      latest: pings.length ? pings[pings.length - 1] : null,
      history: pings.slice(-100),
      lastSeenTst,
    });
  }

  return res.status(405).json({ error: 'method not allowed' });
}
