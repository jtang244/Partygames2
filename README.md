# Boardly

Boardly includes three mobile-first games. City Tycoon and Lootbound support 2–6 players. Veilwatch supports 5–10.

Open **Play now** to host a room, join one, or play on one device against friends or computer opponents. For City Tycoon or Lootbound, tap your piece or hero in the lobby to change it. Keep the host tab open and in the foreground. A host can replace an absent player with a computer on their turn. Games are stored in memory and end when the host leaves or reloads.

## Veilwatch

A hidden-role game for 5–10 players. The host can toggle seven special roles in the lobby. Remaining seats fill with basic Keepers and Shadows. Use Computer to fill a room or play with one device. Discuss at the table or over a call.

The captain chooses a Cove voyage worth 1 point or a Ridge voyage worth 2 with an extra crew member. Everyone votes in secret before the ballots are revealed. A strict majority approves a crew. Three consecutive rejections give Shadows 1 point. Crew members light or secretly douse the beacon. An unblocked douse scores for Shadows. Otherwise Keepers score. First to 4 wins.

The host browser holds the entire deal. Each guest receives their own role and clues. Only aggregate mission results are shared. In local multiplayer, pass the screen to the named player before opening private information. The voyage log shows each proposal, completed vote and result. The host can return the group to the lobby to change roles and play again.

## Lootbound

[Gameplay review and comparison with standard Munchkin](LOOTBOUND-REVIEW.md)

Expanded is the default version. Swipe through your hand during play. Tap an illustrated card to inspect its effects and choose an available action. Cards with a gold corner have actions. Combat and reaction prompts show only eligible cards. Open Loadout for your equipment, full hand or backpack, and supplies. On a shared phone, use Show hand or Show cards after passing the phone.

### Game mode

Choose **Quick** or **Expanded**, then open **Game mode** in the lobby. The host saves the mode and add-ons before starting. Guests can inspect the settings. Local play uses the same options. The default is Expanded with Standard turns and no add-ons.

| Mode | Start of turn |
| --- | --- |
| Standard | Open the door when ready. |
| Crossroads | Choose your lane or an adjacent one. Ridge gives +2 combat power. Grove gives +1 combat power and +2 on escape rolls. Ruins grants one hex. The paths rotate each round. |
| Dice Run | Roll before the door. A roll of 2–4 adds 1 power and 5–6 adds 2. Stop to keep the bonus or roll again. A 1 loses it. At +3 it banks automatically. |

Path and dice bonuses apply once per encounter and expire at turn end. Hexes remain available until used. **Weather** changes once per round and applies to the whole table. Tap the indicator in the scene to check active effects.

Expanded also supports **Runestones** and **Secret goals**. Tap equipped gear in Loadout outside combat to bind or move your +1 rune. Removing or selling that item frees the rune. Tap your private objective card to check progress or claim a permanent +1 power. An opponent sees only the earned bonus. The host browser holds the complete game state. Switching to Quick clears both card add-ons.

### Playing a turn

Race to level 7. Kick down doors, fight monsters, share loot for help, hex a rival or flee. Open Loadout to drag and rotate your hero and manage your equipment. Open Party to inspect other heroes. Equip items before kicking, after a peaceful Door in Expanded, or after the encounter. Use How to play for the full rules.

Tap your lobby portrait to start with the Male or Female preset, then customize your face, hair, eyes, skin, details and build. Choose a color for your scarf and trim. Tap Save hero to apply your choices in this room. Gender affects item eligibility in both versions.

Everyone starts as a classless human. Quick uses three gear slots and the same starter equipment for everyone. Discard spare items to free space in your six-item backpack. Duplicate items are left behind.

Expanded deals four random Door cards and four treasures. The Door deck contains 36 monsters, six curses, three supply caches, 12 classes and nine races. No opening hand guarantees a class or race. Open a door to face a monster, suffer a curse, collect supplies or take a class or race into your hand. Without a fight, you can loot one face-down Door card or hunt a monster from your hand.

In Loadout, play a class or race, use a cache or cast a curse before opening a door, after a peaceful door or at the end of your turn. You can have one class and one race in play. Replacing a card discards the old one. Discarding a class or race restores the default. Incompatible gear returns to your hand. Only changing your class changes your outfit. Armor and helmets still affect stats. Equipping a weapon can change what you hold.

Expanded uses the 70 treasures from the supplied sheet, including both copies of Instant Wall and Wishing Ring. Browse both decks in Card list. Door encounters, combat, curses, the six-sided roll, helper payments and level 7 victory follow Lootbound rules. Escape and dismissal effects resolve against a single foe. Other heroes with playable combat cards respond in turn. Changing the fighter or adding a helper reopens reactions. Solo rewards stay private and assisted combat rewards are public. Escaping in Expanded gives no treasure unless the Tuba of Charm grants one. Sacrificing a Hireling discards its extra item. When several items qualify, the newest qualifying item is shown on the escape action. Weapons share stylized models by category.

Only named potion cards in Expanded have potion effects. On your turn outside combat, select **Sell items** in Loadout or **Sell…** on an item. Combine items from your hand and equipment. Every full 1,000 GP in that sale earns one level, up to level 6. No change carries over. Cancel to keep every item.

Party shows each hero’s active cards and hand size. The host runs the game and sends each guest their own hand. The host device holds the full game state. On a shared device, pass the phone to the acting player before opening Loadout.

The animated dungeon requires WebGL 2. Players without WebGL can still use the controls and inventories with a static illustration. The game respects reduced motion preferences.

## City Tycoon

City Tycoon is a property trading game. Use **How to play** for the full rules. Tap a block to inspect it. Throw the dice with a swipe or tap. The camera follows the active piece. Choose Full board and tap a numbered marker for cash, property and house totals. Use the bottom tabs to build, make deals, review players and read the game history. The game falls back to a flat board if WebGL 2 is unavailable.

## Hosting

Serve this folder as static files over HTTPS. GitHub Pages can publish directly from the root of main. All artwork, typefaces and browser dependencies are bundled. Online rooms use PeerJS Cloud for signaling and WebRTC data channels. Network restrictions or public relay outages can prevent connections. Use nicknames, share room codes only with invited players and play with people you trust. The host controls the game state.

## Development

Run `python3 -m http.server 8080` here and open http://localhost:8080. Run `node --test` with Node 20 or later. To rebuild the Three.js subset use `npx esbuild three-entry.js --bundle --minify --format=esm --outfile=vendor/three.js` with three 0.170.0 installed. Third-party licenses are included in vendor.
