# Boardly

Boardly includes two original mobile-first 3D games for 2–6 players.

Open **Play now** to host a room, join one, or play on one device against friends or computer opponents. There are 2–6 seats. Tap a hero or piece in the lobby to change it. Keep the host tab open and in the foreground. A host can replace an absent player with a computer on their turn. Games are stored in memory and end when the host leaves or reloads.

## Lootbound

Race to level 7. Kick down doors, fight monsters, share loot for help, hex a rival or flee. Open Loadout to drag and rotate your knight and manage weapons, helmets, armor and potions. Open Party to inspect other heroes. Equip and sell items before kicking or after the encounter. Use How to play for the full rules.

The host picks Quick or Expanded in the lobby. Tap a hero portrait to edit face, hair, eyes, skin, details, build and headgear visibility. Save hero to apply it in this room. Visual changes do not modify stats. Gender affects item eligibility in both versions. In Expanded, select race and class for equipment and card effects.

Quick uses three gear slots. Expanded uses the 70 treasures from the supplied sheet, including both copies of Instant Wall and Wishing Ring. Browse them in Card list. The sheet supplies treasures only. Door encounters, combat, curses, the six-sided roll, helper payments and level 7 victory follow Lootbound rules. Escape and dismissal effects resolve against a single foe. Other heroes with playable combat cards respond in turn. Hands are visible. Equipped items share stylized models by category.

The animated dungeon requires WebGL 2. Players without WebGL can still use the controls and inventories with a static illustration. The game respects reduced motion preferences.

## City Tycoon

City Tycoon is a property trading game. Use **How to play** for the full rules. Tap a block to inspect it. Throw the dice with a swipe or tap. The camera follows the active piece. Choose Full board and tap a numbered marker for cash, property and house totals. Use the bottom tabs to build, make deals, review players and read the game history. The game falls back to a flat board if WebGL 2 is unavailable.

## Hosting

Serve this folder as static files over HTTPS. GitHub Pages can publish directly from the root of main. All artwork, typefaces and browser dependencies are bundled. Online rooms use PeerJS Cloud for signaling and WebRTC data channels. Network restrictions or public relay outages can prevent connections. Use nicknames, share room codes only with invited players and play with people you trust. The host controls the game state.

## Development

Run `python3 -m http.server 8080` here and open http://localhost:8080. Run `node --test` with Node 20 or later. To rebuild the Three.js subset use `npx esbuild three-entry.js --bundle --minify --format=esm --outfile=vendor/three.js` with three 0.170.0 installed. Third-party licenses are included in vendor.
