// Run with: node tests/looks.test.js
// v3: every pet draws in both looks with outfits on, outfit rules, and the token rule.
const assert = require("assert");
global.SWC_PETS = require("../js/pets.js");
global.SWC_ULTS = require("../js/ults.js");
global.SWC_WEATHER = require("../js/weather.js");
const LK = require("../js/looks.js");
const P = global.SWC_PETS, W = global.SWC_WEATHER, G = require("../js/engine.js");
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log("ok  -", name); } catch (e) { console.log("FAIL-", name, "\n   ", e.stack.split("\n").slice(0, 3).join("\n   ")); process.exitCode = 1; } }

const full = (id) => { const o = {}; for (const k of LK.ORDER) if (LK.fits(id, k)) o[LK.OUTFITS[k].slot] = k; return o; };

for (const theme of ["classic", "td"]) {
  test(`all 39 pets draw in the ${theme} look, bare and dressed`, () => {
    LK.setTheme(theme);
    assert.strictEqual(P.ORDER.length, 39);
    for (const id of P.ORDER) {
      for (const outfit of [null, full(id)]) {
        const svg = LK.petSVG(id, { outfit });
        assert.ok(svg.startsWith("<svg") && svg.endsWith("</svg>"), id);
        assert.ok(!/undefined|NaN/.test(svg), `${id} has a bad value`);
        assert.ok(svg.includes('class="eye"'), `${id} can't blink`);
      }
    }
    assert.ok(LK.eggSVG(false).startsWith("<svg"));
  });
}
LK.setTheme("classic");

test("no outfits on rookies; specials only on ultimates", () => {
  for (const id of P.ORDER) {
    const st = P.PETS[id].stage;
    for (const k of LK.ORDER) {
      if (st === "rookie") assert.ok(!LK.fits(id, k), `${id} ${k}`);
      if (LK.OUTFITS[k].tier === "special" && st !== "ult") assert.ok(!LK.fits(id, k), `${id} ${k}`);
    }
  }
  const champ = P.ORDER.find(id => P.PETS[id].stage === "champ");
  assert.ok(LK.fits(champ, "cap") && LK.fits(champ, "scarf"));
  assert.ok(LK.why(champ, "crown"));
});

test("every ultimate can wear something on its head and neck", () => {
  for (const id of P.ORDER.filter(id => P.PETS[id].stage === "ult")) assert.ok(full(id).head && full(id).neck, id);
});

test("weather items unlock from tokens earned, and the tokens stay to spend", () => {
  const s = G.newGame(Date.now());
  const before = Object.keys(s.items.owned).length;
  W.addTokens(s, 40);
  W.unlockCheck(s, Date.now(), []);
  assert.strictEqual(s.items.tokens, 40);
  assert.ok(Object.keys(s.items.owned).length > before);
});

test("an old save keeps credit for items it already bought", () => {
  const s = G.newGame(Date.now());
  delete s.items.earned; s.items.tokens = 2;
  const extra = W.UNLOCKS ? W.UNLOCKS[0] : null;
  if (extra) s.items.owned[extra[0]] = true;
  assert.strictEqual(W.earnedOf(s), 2 + (extra ? extra[1] : 0));
});

console.log(`\n${passed} passed`);
