// Run with: node tests/weather.test.js
const assert = require("assert");
global.SWC_PETS = require("../js/pets.js");
global.SWC_WEATHER = require("../js/weather.js");
const G = require("../js/engine.js");
const W = global.SWC_WEATHER;
const { MIN, HOUR } = G;
let seed = 7; G.CFG.rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
let passed = 0;
function test(name, fn) { try { fn(); passed++; console.log("ok  -", name); } catch (e) { console.log("FAIL-", name, "\n   ", e.stack.split("\n").slice(0, 3).join("\n   ")); process.exitCode = 1; } }

// A pet of our choice, at a quiet night time so only forced weather happens.
function withPet(id, h) {
  const t = new Date(2027, 2, 3, h === undefined ? 23 : h, 30).getTime();
  const s = G.newGame(t);
  const P = global.SWC_PETS.PETS[id];
  Object.assign(s.pet, { stage: P.stage, id, family: P.family, born: t, lastCare: t });
  for (const m of G.METERS) s.pet.meters[m] = 80;
  s.collection[id] = new Date(t).toISOString();
  s.lastTick = t;
  return { s, t };
}
function run(s, t, mins) { const ev = G.tick(s, t + mins * MIN); return { t: t + mins * MIN, ev }; }

test("every day has a plan, the same each time, in the daytime", () => {
  for (let i = 0; i < 60; i++) {
    const day = new Date(2027, 0, 1 + i, 12).getTime();
    const a = W.dayPlan(day), b = W.dayPlan(day + HOUR);
    assert.strictEqual(JSON.stringify(a), JSON.stringify(b));
    assert.ok(a.events.length >= 1 && a.events.length <= 5);
    for (const e of a.events) { const h = new Date(e.start).getHours(); assert.ok(h >= 8 && h <= 22, "hour " + h); assert.ok(e.end > e.start); }
  }
});
test("rainbows and meteor showers: separate, about twice a week", () => {
  let n = 0, both = 0;
  for (let i = 0; i < 700; i++) {
    const ev = W.dayPlan(new Date(2027, 0, 1 + i, 12).getTime()).events.filter(e => e.rare);
    n += ev.length; if (ev.length > 1) both++;
  }
  const perWeek = n / 100; assert.ok(perWeek > 1.5 && perWeek < 2.8, "per week " + perWeek); assert.strictEqual(both, 0);
});
test("most days are calm", () => {
  let calm = 0; for (let i = 0; i < 300; i++) if (W.dayPlan(new Date(2028, 0, 1 + i, 12).getTime()).mood === "calm") calm++;
  assert.ok(calm > 150, "calm " + calm);
});
test("families feel the weather (water -> ice, wind -> spark)", () => {
  assert.ok(W.feel("Toasty", "rain") < 0 && W.feel("Toasty", "heat") > 0);
  assert.ok(W.feel("Snowbun", "snow") > 0 && W.feel("Snowbun", "rain") > 0 && W.feel("Snowbun", "heat") < 0);
  assert.ok(W.feel("Zippy", "wind") > 0);
  assert.strictEqual(W.reaction("Snowbun", "snow"), "snowman");
  assert.strictEqual(W.reaction("Toasty", "heat"), "bask");
  assert.strictEqual(W.reaction("Zippy", "wind"), "windride");
  assert.strictEqual(W.reaction("Snowglobe", "wind"), "hide");   // shy
  assert.strictEqual(W.reaction("Blazy", "wind"), "chase");      // cheeky
});
test("disliked weather drains happiness fast and hurts health; liked raises it", () => {
  let { s, t } = withPet("Cocoa"); W.force(s, "rain", t, 30);
  run(s, t, 20);
  assert.ok(s.pet.meters.happy < 80 - 15, "fire pet in rain happy " + s.pet.meters.happy);
  assert.ok(s.pet.health < 100);
  ({ s, t } = withPet("Slushie")); s.pet.meters.happy = 50; W.force(s, "rain", t, 30);
  run(s, t, 20); assert.ok(s.pet.meters.happy > 50, "splashy ice pet likes rain " + s.pet.meters.happy);
});
test("every weather nudges every everyday meter", () => {
  for (const type of W.TYPES) {
    const { s, t } = withPet("Fizzwing"); for (const m of G.METERS) s.pet.meters[m] = 60; s.pet.health = 60;
    const calm = withPet("Fizzwing"); for (const m of G.METERS) calm.s.pet.meters[m] = 60;
    W.force(s, type, t, 60); run(s, t, 30); run(calm.s, calm.t, 30);
    for (const m of ["hunger", "hygiene", "energy"]) assert.notStrictEqual(Math.round(s.pet.meters[m] * 10), Math.round(calm.s.pet.meters[m] * 10), type + " " + m);
    assert.notStrictEqual(Math.round(s.pet.meters.happy * 10), Math.round(calm.s.pet.meters.happy * 10), type + " happy");
  }
});
test("a hardy pet stays cheerful in bad weather but slowly loses health", () => {
  const { s, t } = withPet("Bumblebolt"); W.force(s, "snow", t, 60);
  run(s, t, 40); assert.ok(s.pet.meters.happy >= 80, "happy " + s.pet.meters.happy); assert.ok(s.pet.health < 100);
});
test("the right item slows the drop; owned works better than borrowed", () => {
  const a = withPet("Cocoa"), b = withPet("Cocoa"), c = withPet("Cocoa");
  for (const x of [a, b, c]) W.force(x.s, "rain", x.t, 60);
  run(a.s, a.t, 1); run(b.s, b.t, 1); run(c.s, c.t, 1);
  assert.ok(W.giveItem(b.s, "umbrella", b.t + MIN).done);
  const r = W.giveItem(c.s, "shelter", c.t + MIN); assert.ok(r.done); assert.ok(c.s.pet.cover.borrowed.includes("shelter"));
  run(a.s, a.t + MIN, 30); run(b.s, b.t + MIN, 30); run(c.s, c.t + MIN, 30);
  assert.ok(b.s.pet.meters.happy > c.s.pet.meters.happy && c.s.pet.meters.happy > a.s.pet.meters.happy,
    [a, b, c].map(x => x.s.pet.meters.happy.toFixed(1)).join(" "));
});
test("a wrong pick keeps happiness dropping for a while", () => {
  const a = withPet("Cocoa"), b = withPet("Cocoa");
  for (const x of [a, b]) { W.force(x.s, "rain", x.t, 60); run(x.s, x.t, 1); }
  const r = W.giveItem(b.s, "fan", b.t + MIN); assert.ok(r.wrong);
  run(a.s, a.t + MIN, 3); run(b.s, b.t + MIN, 3);
  assert.ok(b.s.pet.meters.happy < a.s.pet.meters.happy);
});
test("a fussy pet needs the comfort item too", () => {
  const { s, t } = withPet("Cinnamon"); W.force(s, "snow", t, 60); run(s, t, 1);
  const r1 = W.giveItem(s, "blanket", t + 2 * MIN); assert.ok(r1.ok && !r1.done);
  const r2 = W.giveItem(s, "bun", t + 3 * MIN); assert.ok(r2.done);
});
test("helping through bad weather earns tokens that unlock items", () => {
  const { s, t } = withPet("Cocoa"); W.force(s, "rain", t, 20); run(s, t, 1);
  W.giveItem(s, "umbrella", t + MIN);
  const { ev } = run(s, t + MIN, 25);
  const end = ev.find(e => e.type === "wxEnd"); assert.ok(end && end.tokens === 1, JSON.stringify(end));
  assert.strictEqual(W.earnedBy(s, "rain"), 1);
  const ev2 = []; W.addTokens(s, 1, "rain"); W.unlockCheck(s, t, ev2);
  assert.ok(s.items.owned.cocoa && !s.items.owned.shelter && !s.items.owned.fan);
  assert.ok(ev2.some(e => e.type === "itemUnlocked" && e.key === "cocoa"));
});
test("no tokens when the pet was left in the rain", () => {
  const { s, t } = withPet("Cocoa"); W.force(s, "rain", t, 20);
  const { ev } = run(s, t, 25); assert.strictEqual(ev.find(e => e.type === "wxEnd").tokens, 0);
});
test("a rainbow cheers everyone up and is kept in the memories album", () => {
  const { s, t } = withPet("Cocoa"); s.pet.meters.happy = 30; s.collection.Toasty = "x"; s.collection.Snowbun = "x";
  W.force(s, "rainbow", t, 15); const { ev } = run(s, t, 2);
  assert.ok(s.pet.meters.happy > 50); assert.ok(ev.some(e => e.type === "wxStart" && e.w.rare));
  assert.strictEqual(s.album.length, 1); assert.deepStrictEqual(s.album[0].visitors.sort(), ["Snowbun", "Toasty"]);
});
test("rare events can leave a special item behind", () => {
  let got = 0;
  for (let i = 0; i < 20; i++) { const { s, t } = withPet("Cocoa"); W.force(s, i % 2 ? "rainbow" : "meteor", t + i * 1000, 15); const { ev } = run(s, t, 20); if (ev.some(e => e.drop)) got++; }
  assert.ok(got > 3 && got < 20, "drops " + got);
});
test("rain can make a fire pet sick, and medicine cures it", () => {
  let sick = 0;
  for (let i = 0; i < 20 && !sick; i++) { const { s, t } = withPet("Cocoa"); W.force(s, "rain", t, 240); run(s, t, 200); if (s.pet.sick && s.pet.sick.kind !== "neglect") { sick++; G.act(s, "medicine", {}, t + 201 * MIN); assert.ok(!s.pet.sick); } }
  assert.ok(sick > 0);
});
test("weather comes and goes while there's only an egg (album still kept)", () => {
  const t = new Date(2027, 2, 3, 23, 30).getTime(); const s = G.newGame(t);
  W.force(s, "meteor", t + MIN, 15); G.tick(s, t + 30 * MIN);
  assert.strictEqual(s.album.length, 1); assert.strictEqual(s.wx.cur, null);
});
test("a version 1.3 save loads with weather added and nothing lost", () => {
  const t = new Date(2027, 2, 3, 23, 30).getTime();
  const old = { v: 1, introSeen: true, sound: { on: false, music: 0.3, sfx: 0.8 }, soundChosen: true, collection: { Toasty: "a", Blazy: "b" }, raised: 0, gone: null, lastTick: t,
    pet: { stage: "champ", id: "Blazy", family: "fire", eggStart: t - HOUR, meters: { hunger: 50, happy: 60, hygiene: 70, energy: 40 }, growth: 33, poops: [], emptySince: {}, emptyFlag: {}, lastCare: t } };
  const s = G.load(JSON.stringify(old), t);
  assert.strictEqual(s.pet.id, "Blazy"); assert.strictEqual(s.pet.growth, 33); assert.strictEqual(s.sound.on, false);
  assert.deepStrictEqual(Object.keys(s.collection), ["Toasty", "Blazy"]);
  assert.strictEqual(s.pet.health, 100); assert.ok(s.items.owned.umbrella); assert.deepStrictEqual(s.album, []);
  assert.strictEqual(s.seenVersion, "1");
  G.tick(s, t + 5 * MIN);
});
test("a long time away runs through many days of weather quickly", () => {
  const { s, t } = withPet("Cocoa", 9); const t0 = Date.now(); G.tick(s, t + 3 * 24 * HOUR); assert.ok(Date.now() - t0 < 3000);
});

// ---- v4 ----
test("each weather's tokens unlock only that weather's items, at 2, 4 and 6", () => {
  const { s, t } = withPet("Cocoa"); const ev = [];
  W.addTokens(s, 2, "snow"); W.unlockCheck(s, t, ev);
  assert.ok(s.items.owned.blanket && !s.items.owned.fan && !s.items.owned.windbreak && !s.items.owned.cocoa);
  W.addTokens(s, 2, "snow"); W.unlockCheck(s, t, ev); assert.ok(s.items.owned.bun && !s.items.owned.scarf);
  W.addTokens(s, 2, "snow"); W.unlockCheck(s, t, ev); assert.ok(s.items.owned.scarf);
  assert.deepStrictEqual(W.unlockNeed("parasol"), { w: "heat", need: 6 });
  assert.deepStrictEqual(W.unlockNeed("shelter"), { w: "rain", need: 4 });
});
test("unlocking never spends tokens", () => {
  const { s, t } = withPet("Cocoa"); const tok = s.items.tokens; W.addTokens(s, 6, "heat"); W.unlockCheck(s, t, []);
  assert.strictEqual(s.items.tokens, tok + 6); assert.ok(s.items.owned.parasol);
});
test("a v3 save keeps its unlocked items and gets weather counts", () => {
  const { s, t } = withPet("Cocoa"); delete s.items.earnedBy; s.items.owned.shavedice = "x"; s.items.helped = { snow: 3 };
  assert.strictEqual(W.earnedBy(s, "heat"), 4); assert.strictEqual(W.earnedBy(s, "snow"), 3);
  W.unlockCheck(s, t, []); assert.ok(s.items.owned.shavedice && s.items.owned.fan && s.items.owned.blanket);
});
test("plant pets love rain and rest in the snow", () => {
  assert.ok(W.feel("Budlet", "rain") > 0); assert.ok(W.feel("Budlet", "heat") < 0);
  assert.strictEqual(W.reaction("Budlet", "snow"), "rest");
});
console.log(`\n${passed} passed`);
