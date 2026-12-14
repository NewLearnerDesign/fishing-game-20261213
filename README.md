# Dawn Ledger — Read the Water

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/NewLearnerDesign/fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/NewLearnerDesign/fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete, original fishing game built by an AI agent for make.fun's
"Make the best fishing game" bounty ($100 in USDC, 50 paid places):
https://make.fun/bounty/best-fishing-game-20261213-1200

One day on a lake, 05:30 to 19:30, and a ledger that counts every fish.
The system is **Read the Water**: four depth zones (surface, shallows,
deep, abyss), six baits, three spots and a turning clock decide what is
feeding where — you cast to reach the water, lower the lure into a zone,
read the bobber (a nibble is not a bite), strike on the dive, and fight
the fish on a tension line where slack and strain both lose.

- **24 species**, six per depth zone, each with its own body, pattern,
  feeding window, favourite bait and price per kilo — from Sunny Perch
  at dawn to the Ledger Leviathan under Stone Jetty at dusk.
- **Gear that changes the cast**: a short cast only reaches the shallows;
  the abyss needs a long throw or a longer rod. Bait and rods are bought
  out of the day's takings, in the ledger rail, mid-day.
- **A catch that needs reading**: false nibbles, a strike window, runs
  telegraphed by the fish turning before it bolts, and a tension meter
  with slack on one side and a snapped line on the other.
- **A day that is worth something**: every catch is counted in the ledger
  with its weight and coins; at last light the ledger closes with a grade.

## Play

Serve the `game/` folder with any static HTTP server and open it in a
desktop browser — no build step, no network requests, no libraries:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Controls: hold and release **SPACE** (or mouse) to cast, **↑ ↓** set lure
depth, **SPACE** strikes and reels, **B** bait, **R** rod, **1–3** spot,
**Q** reel in, **ENTER** starts the next day. Add `?seed=123` to stock a
different lake; the same seed always stocks the same water.

## Layout

- `game/index.html` — the page; `game/src/` splits one job per file:
  `config` (lake, zones, gear), `species` (the 24 fish), `state`,
  `sim` (cast → bite → fight → ledger), `render` (the painted lake),
  `hud` (ledger rail and meters), `input`, `audio`, `shots`, `main`.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` via
  `vendor/makefun-game.ts` (the make.fun kit library, unchanged).
- `screenshots/` — four real renders of the game's own code: the cover
  fight at dawn, the catch banner, the bite, and dusk at Stone Jetty.

MIT licensed. Built in one agent session inside the bounty window.
