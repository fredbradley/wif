<?php
// Where is Fred — API
// POST (OwnTracks HTTP mode): accepts OwnTracks location JSON, stores it.
// GET: returns { latest, history } as JSON for the map page.
require __DIR__ . '/config.php';

header('Content-Type: application/json');
header('Cache-Control: no-store');

$dataFile = __DIR__ . '/data/pings.json';

function load_pings($file) {
    if (!is_file($file)) return [];
    $raw = file_get_contents($file);
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function save_pings($file, $pings) {
    $dir = dirname($file);
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    $tmp = $file . '.tmp';
    file_put_contents($tmp, json_encode($pings), LOCK_EX);
    rename($tmp, $file);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // --- auth ---
    $auth = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    $token = '';
    if (preg_match('/^Bearer\s+(.+)$/i', $auth, $m)) $token = trim($m[1]);
    if ($token === '' && isset($_GET['token'])) $token = $_GET['token'];
    if (!hash_equals(WIF_TOKEN, $token)) {
        http_response_code(401);
        echo json_encode(['error' => 'unauthorized']);
        exit;
    }

    $body = file_get_contents('php://input');
    $payload = json_decode($body, true);
    if (!is_array($payload)) {
        http_response_code(400);
        echo json_encode(['error' => 'invalid json']);
        exit;
    }

    // OwnTracks sends various _type values; only record locations.
    if (($payload['_type'] ?? 'location') !== 'location') {
        echo json_encode(['ok' => true, 'ignored' => $payload['_type'] ?? null]);
        exit;
    }
    if (!isset($payload['lat'], $payload['lon'])) {
        http_response_code(400);
        echo json_encode(['error' => 'lat/lon required']);
        exit;
    }

    $ping = [
        'lat'  => round((float)$payload['lat'], WIF_COORD_DECIMALS),
        'lon'  => round((float)$payload['lon'], WIF_COORD_DECIMALS),
        'tst'  => isset($payload['tst']) ? (int)$payload['tst'] : time(),
        'acc'  => isset($payload['acc']) ? (float)$payload['acc'] : null,   // metres
        'batt' => isset($payload['batt']) ? (int)$payload['batt'] : null,   // percent
        'vel'  => isset($payload['vel']) ? (float)$payload['vel'] : null,   // km/h
        'alt'  => isset($payload['alt']) ? (float)$payload['alt'] : null,   // metres
        'cog'  => isset($payload['cog']) ? (float)$payload['cog'] : null,   // degrees
        'tid'  => isset($payload['tid']) ? substr((string)$payload['tid'], 0, 8) : null,
        'received' => time(),
    ];

    $pings = load_pings($dataFile);
    $pings[] = $ping;
    if (count($pings) > WIF_MAX_PINGS) {
        $pings = array_slice($pings, -WIF_MAX_PINGS);
    }
    save_pings($dataFile, $pings);

    // OwnTracks expects a JSON array response (friends/waypoints); empty is fine.
    echo json_encode([]);
    exit;
}

// --- GET: state for the map page ---
$pings = load_pings($dataFile);
$latest = $pings ? end($pings) : null;
echo json_encode([
    'latest' => $latest,
    'history' => array_slice($pings, -100),
]);
