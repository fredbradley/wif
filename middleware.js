// Password-protect the map page and location readout with HTTP Basic auth.
// OwnTracks POSTs to /api/location are exempt here — they authenticate
// separately with WIF_TOKEN inside the function.
export default function middleware(req) {
  const url = new URL(req.url);
  if (url.pathname === '/api/location' && req.method === 'POST') return;

  const expectedUser = process.env.WIF_VIEW_USER || 'fred';
  const expectedPass = process.env.WIF_VIEW_PASSWORD;
  if (!expectedPass) return; // no password configured: leave open

  const auth = req.headers.get('authorization') || '';
  if (auth.startsWith('Basic ')) {
    const decoded = atob(auth.slice(6));
    const idx = decoded.indexOf(':');
    const user = idx >= 0 ? decoded.slice(0, idx) : decoded;
    const pass = idx >= 0 ? decoded.slice(idx + 1) : '';
    if (user === expectedUser && pass === expectedPass) return;
  }

  return new Response('Authentication required', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="Where is Fred", charset="UTF-8"' },
  });
}

export const config = {
  matcher: ['/', '/index.html', '/kiosk.html', '/api/location'],
};
