# Boardly

Boardly includes two original mobile-first 3D games for 2–6 players.

Open **Play now** to host a room, join one, or play on one device against friends or computer opponents. There are 2–6 seats. Tap a hero or piece in the lobby to change it. Keep the host tab open and in the foreground. A host can replace an absent player with a computer on their turn. Games are stored in memory and end when the host leaves or reloads.

## Lootbound

Race to level 7. Kick down doors, fight monsters, share loot for help, hex a rival or flee. Open Loadout to drag and rotate your hero and manage weapons, helmets, armor and potions. Open Party to inspect other heroes. Equip and sell items before kicking or after the encounter. Use How to play for the full rules.

Tap your lobby portrait to start with the Male or Female preset, then customize your face, hair, eyes, skin, details and build. Choose a color for your scarf and trim. Tap Save hero to apply your choices in this room. Gender affects item eligibility in both versions.

Everyone starts as a classless human. Quick uses three gear slots and the same starter equipment for everyone.

Expanded deals four random Door cards and four treasures. The Door deck contains 36 monsters, 12 curses, nine supply caches, 12 classes and nine races. No opening hand guarantees a class or race. Open a door to face a monster, suffer a curse, collect supplies or take a class or race into your hand. Without a fight, you can loot one face-down Door card or hunt a monster from your hand.

In Loadout, play a class or race, use a cache or cast a curse before opening a door, after a peaceful door or at the end of your turn. You can have one class and one race in play. Replacing a card discards the old one. Discarding a class or race restores the default. Incompatible gear returns to your hand. Only changing your class changes your outfit. Armor and helmets still affect stats. Equipping a weapon can change what you hold.

Expanded uses the 70 treasures from the supplied sheet, including both copies of Instant Wall and Wishing Ring. Browse both decks in Card list. Door encounters, combat, curses, the six-sided roll, helper payments and level 7 victory follow Lootbound rules. Escape and dismissal effects resolve against a single foe. Other heroes with playable combat cards respond in turn. Weapons share stylized models by category.

Party shows each hero’s active cards and hand size. The host runs the game and sends each guest their own hand. The host device holds the full game state. On a shared device, pass the phone to the acting player before opening Loadout.

The animated dungeon requires WebGL 2. Players without WebGL can still use the controls and inventories with a static illustration. The game respects reduced motion preferences.

## City Tycoon

City Tycoon is a property trading game. Use **How to play** for the full rules. Tap a block to inspect it. Throw the dice with a swipe or tap. The camera follows the active piece. Choose Full board and tap a numbered marker for cash, property and house totals. Use the bottom tabs to build, make deals, review players and read the game history. The game falls back to a flat board if WebGL 2 is unavailable.

## Hosting

Serve this folder as static files over HTTPS. GitHub Pages can publish directly from the root of main. All artwork, typefaces and browser dependencies are bundled. Online rooms use PeerJS Cloud for signaling and WebRTC data channels. Network restrictions or public relay outages can prevent connections. Use nicknames, share room codes only with invited players and play with people you trust. The host controls the game state.

## Development

Run `python3 -m http.server 8080` here and open http://localhost:8080. Run `node --test` with Node 20 or later. To rebuild the Three.js subset use `npx esbuild three-entry.js --bundle --minify --format=esm --outfile=vendor/three.js` with three 0.170.0 installed. Third-party licenses are included in vendor.
