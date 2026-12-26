# Boardly

City Tycoon is a mobile-first, 3D property trading game for 2–6 players.

Open **Play now** to host a room, join one, or play on one device against friends or computer opponents. There are 2–6 seats. Tap a piece in the lobby to choose a gold miniature. Each player uses a unique piece with a colored base. Keep the host tab open and in the foreground. A host can replace an absent player with a computer on their turn. Games are stored in memory and end when the host leaves or reloads.

City Tycoon is an original property game. Use **How to play** for the full rules. Tap a block to inspect it. Throw the dice with a swipe or tap. The camera follows the active piece. Choose Full board and tap a numbered marker for cash, property and house totals. Use the bottom tabs to build, make deals, review players and read the game history. The game falls back to a flat board if WebGL 2 is unavailable.

## Hosting

Serve this folder as static files over HTTPS. GitHub Pages can publish directly from the root of main. All artwork, typefaces and browser dependencies are bundled. Online rooms use PeerJS Cloud for signaling and WebRTC data channels. Network restrictions or public relay outages can prevent connections. Use nicknames, share room codes only with invited players and play with people you trust. The host controls the game state.

## Development

Run `python3 -m http.server 8080` here and open http://localhost:8080. Run `node --test rules.test.js` with Node 20 or later. To rebuild the Three.js subset use `npx esbuild three-entry.js --bundle --minify --format=esm --outfile=vendor/three.js` with three 0.170.0 installed. Third-party licenses are included in vendor.
