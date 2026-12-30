<?php
// Where is Fred — configuration
// Change this token to something long and random before deploying.
// OwnTracks must send it as: Authorization: Bearer YOUR_TOKEN
// (OwnTracks iOS: Settings > Connection > HTTP, add a header, or
//  append ?token=YOUR_TOKEN to the URL if headers are awkward.)
define('WIF_TOKEN', 'CHANGE-ME-to-a-long-random-string');

// How many pings to keep in history.
define('WIF_MAX_PINGS', 500);

// Optional privacy fuzzing: round coordinates to this many decimal places
// before storing. 6 = precise (~0.1m), 3 = ~110m, 2 = ~1.1km.
// Set to 6 for exact coordinates.
define('WIF_COORD_DECIMALS', 6);
