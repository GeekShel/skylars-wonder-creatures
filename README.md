# Skylar's Wonder Creatures

A free, cute virtual-pet game that runs in the browser. You are Skylar, a young keeper at a sanctuary, helping lost eggs find their true form.

- Warm, cool, sunbathe or shake an egg, and it hatches into one of 4 rookies.
- Feed, play, fetch, groom, shower, clean, put to bed and give medicine.
- How you care decides the champion (12) and the ultimate (36): 52 creatures in all.
- Collect every creature in the keeper's book.
- Weather Wonders (v2): rain, heat, snow and wind change every stat by family and personality. Pick the right item to help, earn tokens, unlock more items, and watch rare rainbows and meteor showers with your past pets.
- Version 3: switch between the Classic look and a 3D look in Settings, redrawn ultimates, playful moves, and outfits (from champion up, special ones for ultimates) bought with weather tokens in the keeper's book.
- Version 4: the plant family (13 new creatures), per-pet animations for every action and for sleep, more ways to earn tokens, per-weather item unlocks, and 18 outfits that mix by body spot.
- Saves on your device. No accounts, no ads, no payments.

All names, art, music and sounds are original to this game.

## Play
Play at https://geekshel.github.io/skylars-wonder-creatures/

## Install as an app
- Android (Chrome): open the game, tap the ⋮ menu, then **Install app** (or **Add to Home screen**, then **Install**).
- iPhone (Safari): tap Share, then **Add to Home Screen**.
- Computer (Chrome or Edge): click the install icon in the address bar.
It then opens full screen and works offline.

The 🔄 button beside Settings turns the game sideways and full screen in one tap; tap it again to go back to normal. If the device won't turn its screen (for example with rotation locked), the game turns its own picture so you can turn the device to match.

Sideways view goes truly full screen (no browser bars) on the first tap, on phones and tablets that allow it. It can be switched off in Settings.

## Testing
- `node tests/engine.test.js`, `node tests/weather.test.js`, `node tests/looks.test.js` and `node tests/acts.test.js` run the game-rules tests.
- Add `?debug=1` to the address for test buttons (skip time, hatch now, add growth, catch a cold, unlock all cards, start any weather, add tokens, reset).
