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
  test(`all 52 pets draw in the ${theme} look, bare and dressed`, () => {
    LK.setTheme(theme);
    assert.strictEqual(P.ORDER.length, 52);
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
  W.addTokens(s, 40, "all");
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


// ---- v4 ----
test("10 common and 8 special outfits, priced 5 and 12", () => {
  const c = LK.ORDER.filter(k => LK.OUTFITS[k].tier !== "special"), sp = LK.ORDER.filter(k => LK.OUTFITS[k].tier === "special");
  assert.strictEqual(c.length, 10); assert.strictEqual(sp.length, 8);
  for (const k of c) assert.strictEqual(LK.OUTFITS[k].cost, 5, k);
  for (const k of sp) assert.strictEqual(LK.OUTFITS[k].cost, 12, k);
  for (const k of LK.ORDER) assert.ok(LK.SLOTS.includes(LK.OUTFITS[k].slot), k);
});
test("every common outfit fits every grown pet that has that body spot", () => {
  const grown = P.ORDER.filter(id => P.PETS[id].stage !== "rookie");
  for (const k of ["cap", "goggles", "flowers", "scarf", "bowtie", "sunglasses", "headphones"]) for (const id of grown) assert.ok(LK.fits(id, k), `${id} ${k}`);
  // body and feet pieces go on every pet with a body shape for them (same pets as the v3 hoodie)
  for (const id of grown) { if (LK.fits(id, "hoodie")) assert.ok(LK.fits(id, "boots"), `${id} boots`); if (P.PETS[id].stage === "ult") assert.strictEqual(LK.fits(id, "armour"), LK.fits(id, "hoodie"), id); }
  assert.ok(grown.filter(id => LK.fits(id, "hoodie")).length >= 30);
  for (const k of ["crown", "medal", "aura"]) for (const id of grown.filter(id => P.PETS[id].stage === "ult")) assert.ok(LK.fits(id, k), `${id} ${k}`);
});
test("outfits on different spots mix; a piece on the wrong spot is left off", () => {
  const ult = "Sunroar";
  const mixed = LK.petSVG(ult, { outfit: { head: "crown", eyes: "sunglasses", neck: "scarf", aura: "aura" } });
  const crownOnly = LK.petSVG(ult, { outfit: { head: "crown" } });
  assert.ok(mixed.length > crownOnly.length);
  const wrong = LK.petSVG(ult, { outfit: { head: "scarf" } }), bare = LK.petSVG(ult, {});
  assert.strictEqual(wrong, bare);
});
test("plant pets draw with their leaves and flowers", () => {
  for (const id of ["Budlet", "Cloverhop", "Mosswump", "Petalpuff", "Sunroar", "Lilyloom"]) assert.ok(LK.petSVG(id, {}).includes("#9ED98A") || LK.petSVG(id, {}).length > 2000, id);
});
console.log(`\n${passed} passed`);
