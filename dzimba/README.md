# Dzimba: Houses of Stone

An original, Zimbabwe-themed online board game: gather resources by dice, trade, build footpaths,
homesteads and Great Enclosures, and race to the target score. 2 to 8 players on phones and
laptops, plus computer players.

- `index.html`: the page and styles
- `engine.js`: every rule (runs on the host device; also runs in Node for tests)
- `ui.js`: screens, board drawing, and the peer-to-peer link between devices (PeerJS)
- `test/`: `node test/unit.js` and `node test/sim.js` (bot-only games across all settings)

To change a rule, edit `engine.js`: costs are in `E.COST`, the card deck is in `buildDeck`,
house rules are in `E.DEFAULTS` / `E.SETTING_INFO`, and the add-ons are in `E.MODULES`.
