# Lootbound Expanded gameplay review

**Lootbound Expanded differs from standard Munchkin.** The review checked the supplied 70-card Treasure sheet and the interactions that Lootbound supports. The comparison below covers the base game's usual rules. Individual cards and editions can create exceptions. No complete Door deck or expansion was supplied for a card-by-card comparison.

## What players will notice

| Interaction | Standard Munchkin | Lootbound Expanded |
| --- | --- | --- |
| Start | Four Doors and four Treasures. Race and class come from cards. | Same opening deal. Hoard resolves immediately when drawn. |
| Open a Door | Face-up encounter, then look for trouble or loot the room if eligible. | The same general choice, using a smaller custom Door deck. |
| Combat | Compare strength directly. A tie normally favors the monster. | Add a six-sided die to hero power. Matching the monster wins. Monster power scales with the fighter. |
| Help | One helper adds full strength. Players can negotiate payment. | One request for half strength rounded up, with a fixed treasure payment. Forced help has its own card rules. |
| Opposition | Other players can interfere during combat. Multiple monsters can join. | One monster. Eligible rivals respond in turn. A new fighter or helper reopens responses. The next seat also has a recurring hex. |
| Escape | Usually succeeds on 5 or 6. Each participant runs separately from each monster and faces its own penalty. | A single escape succeeds on 3 or higher before bonuses. Getting caught costs one level above level 1. Ordinary escape awards no treasure. |
| Equipment | Players can carry unequipped items in play and trade eligible items. | Removed equipment returns to hand. No trading or separate area for unequipped items in play. |
| Class and race | Cards grant distinct abilities. | Mostly equipment eligibility, with bonuses or exemptions for specific cards. |
| Curses | Held curses can generally interrupt play. | Cast during your own setup, peaceful Door or end phase. Ring holders can respond. |
| End of turn | Excess cards above the hand limit trigger charity or discard. | No hand limit or charity phase. |
| Levels | A sale gives one level per full 1,000 GP with no change. Level 10 normally requires killing a monster. | Same sale calculation. Combat earns the winning level at 7. |

## Corrections from this review

- A peaceful Door now allows equipment changes, level cards and Wand recovery before a hunt.
- A transferred fight adjusts to the new fighter and includes eligible responders. An Elf helper can activate Yuppie Water. A monster can receive only one hex per fight. Refills preserve extra hexes.
- A helper can play either Instant Wall. Ordinary escapes give no Treasure, and Tuba of Charm gives one. Quick keeps its separate escape reward.
- Sacrificing Hireling loses its extra item. When several items could qualify, Lootbound names the most recently equipped qualifying item before the player commits.
- Mutilate the Bodies can be played after someone else's combat. Passing or using it resumes the original turn, including a pending loot choice.
- Solo Treasure draws stay out of the public log, including Hoard draws. Assisted combat rewards are public. The host browser still holds the full deal.

## Reproduce the checks

Run `node --test --test-isolation=none` for the repository tests. The focused regressions are in `fight-review.test.js`, `gear-review.test.js` and `turn-review.test.js`.

Run `node scripts/check-lootbound.mjs` to simulate 100 games per party size from two to six. At each step the script compares legal card actions in the acting player's view with the host's view, submits the action, counts every physical card and verifies equipped gear. The seeded run completed 96,136 moves across 500 games and played every manually usable Treasure at least once. Hoard resolves automatically and has dedicated tests. This samples interactions and does not exhaust every combination or validate expansion rules.

A separate local two-browser room test checked equipment changes after a Door, private draws, a guest selling both Wishing Rings, a host reacting to the guest's combat and the return of turn control.
