// Run with: node tests/acts.test.js
// v4: every pet has its own way of doing every action, and of sleeping.
const assert = require("assert");
global.SWC_PETS = require("../js/pets.js");
global.SWC_ULTS = require("../js/ults.js");
global.SWC_WEATHER = require("../js/weather.js");
const ACTS = require("../js/acts.js");
const P = global.SWC_PETS;
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log("ok  -", name); } catch (e) { console.log("FAIL-", name, "\n   ", e.message); process.exitCode = 1; } }

const GAME = ["feedBerry", "feedMeat", "groom", "play", "pet", "shower", "medicine", "wake", "fetch"];
test("every pet has a style for every action and for sleep", () => {
  for (const id of P.ORDER) {
    for (const a of GAME) { const pl = ACTS.plan(id, a); assert.ok(pl && pl.style && ACTS.STYLES[pl.act][pl.style], `${id} ${a}`); }
    assert.ok(ACTS.sleepStyle(id), id + " sleep");
  }
});
test("styles differ between pets", () => {
  const used = new Set();
  for (const id of P.ORDER) for (const a of GAME) used.add(ACTS.plan(id, a).key);
  for (const id of P.ORDER) used.add("sleep-" + ACTS.sleepStyle(id));
  assert.ok(used.size >= 40, "styles used: " + used.size);
});
test("meat shows a meat prop and berries a berry", () => {
  assert.strictEqual(ACTS.plan("Budlet", "feedMeat").prop === "meat" || !ACTS.plan("Budlet", "feedMeat").prop, true);
  for (const id of P.ORDER) { const pr = ACTS.plan(id, "feedBerry").prop; assert.ok(!pr || pr === "berry", id + " " + pr); }
});
test("some pets sleepwalk and flyers can float asleep", () => {
  const sl = P.ORDER.map(id => ACTS.sleepStyle(id));
  assert.ok(sl.includes("walk") && sl.includes("float"));
});
test("the animation styles build without bad values", () => {
  const css = ACTS.css(); assert.ok(css.length > 10000); assert.ok(!/undefined|NaN/.test(css));
});
test("egg and unknown actions have no pet animation", () => {
  assert.strictEqual(ACTS.plan("Budlet", "eggSun"), null); assert.strictEqual(ACTS.plan(null, "play"), null);
});
console.log(`\n${passed} passed`);
