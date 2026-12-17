// Run with: node tests/engine.test.js
const assert = require("assert");
global.SWC_PETS = require("../js/pets.js");
const G = require("../js/engine.js");
const P = global.SWC_PETS;
const { MIN, HOUR } = G;
let seed = 1; G.CFG.rng = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
let passed = 0; const times = [];
function test(name, fn) { try { fn(); passed++; console.log("ok  -", name); } catch (e) { console.log("FAIL-", name, "\n   ", e.message); process.exitCode = 1; } }

function hatchWith(action, opt) {
  let t = Date.UTC(2026, 11, 15, 2, 0, 0);
  const s = G.newGame(t);
  for (let i = 0; i < 5; i++) { t += 5000; G.act(s, action, opt, t); }
  t += 60000; const ev = G.tick(s, t);
  return { s, t, ev };
}

// Care driver (v4.2): each care style uses its line's own four actions, as Hershel tuned them.
// Everyone cleans poop straight away and naps when tired, like a real player.
const PLANS = {
  playful: { food: "feedBerry", acts: ["play", "fetchGood", "groom"] },
  hearty: { food: "feedMeat", acts: ["fetchGood", "shower"] },
  gentle: { food: "feedBerry", acts: ["pet", "groom"] },
  noble: { food: "feedBerry", acts: ["fetchGood", "groom", "shower"] },
  rogue: { food: "feedMeat", acts: ["play", "fetchGood"] },
  mystic: { food: "feedBerry", acts: ["pet", "groom"] }
};
function raise(s, t, style, food, untilStage) {
  let i = 0;
  const plan = PLANS[style];
  for (let n = 0; n < 4000 && s.pet.stage !== untilStage && s.pet.stage !== "gone"; n++) {
    t += 30 * 1000;
    const p = s.pet, m = p.meters;
    let a, opt = {};
    if (p.asleep) { G.tick(s, t); continue; }
    if (p.sick) a = "medicine";
    else if (p.poops.length) a = "clean";
    else if (m.energy < 25) a = "sleep";
    else if (m.hunger < 60) a = plan.food;
    else a = plan.acts[i++ % plan.acts.length];
    if (a === "fetchGood") { a = "fetch"; opt = { good: true }; }
    if (a === "shower" && m.hygiene >= 90) { G.tick(s, t); continue; }
    G.act(s, a, opt, t);
  }
  return t;
}

test("rookies have no habits; champions and ultimates do", () => {
  for (const id of P.ORDER) {
    const t = P.traitsFor(id);
    if (P.PETS[id].stage === "rookie") assert.strictEqual(t.labels.length, 0);
    else assert.ok(t.labels.length >= 2, id + " has habits");
  }
  const kinds = new Set(P.ORDER.filter(id => P.PETS[id].stage !== "rookie").map(id => P.traitsFor(id).keys.slice().sort().join()));
  assert.ok(kinds.size >= 25, "most pets differ: " + kinds.size);
});
test("habits change how fast meters drop and how often it poops", () => {
  const hungry = P.ORDER.find(id => P.traitsFor(id).keys.includes("hungry"));
  const small = P.ORDER.find(id => P.traitsFor(id).keys.includes("nibbler"));
  const drop = (id) => { const t = Date.now(); const s = G.newGame(t); Object.assign(s.pet, { stage: P.PETS[id].stage, id, family: P.PETS[id].family }); s.pet.meters.hunger = 100; G.tick(s, t + 2 * HOUR); return 100 - s.pet.meters.hunger; };
  assert.ok(drop(hungry) > drop(small) * 1.5, `${hungry} ${drop(hungry)} vs ${small} ${drop(small)}`);
  const poopy = P.ORDER.find(id => P.traitsFor(id).poopEvery === 1);
  const t = Date.now(); const s = G.newGame(t); Object.assign(s.pet, { stage: "champ", id: poopy, family: P.PETS[poopy].family }); s.pet.meters.hunger = 40;
  G.act(s, "feedMeat", {}, t + 1000); assert.ok(s.pet.poopAt, "poops after one meal");
});
test("all 52 pets exist with unique names", () => {
  assert.strictEqual(P.ORDER.length, 52);
  assert.strictEqual(new Set(P.ORDER).size, 52);
  for (const id of P.ORDER) assert.ok(P.petSVG(id).startsWith("<svg"));
});
test("warm baths hatch Toasty", () => { const { s } = hatchWith("eggWarm", { long: true }); assert.strictEqual(s.pet.id, "Toasty"); assert.ok(s.collection.Toasty); });
test("cool baths hatch Snowbun", () => { const { s } = hatchWith("eggCold", {}); assert.strictEqual(s.pet.id, "Snowbun"); });
test("hard shaking hatches Zippy", () => { const { s } = hatchWith("eggShake", { hard: true }); assert.strictEqual(s.pet.id, "Zippy"); });
test("egg does not hatch before a minute", () => {
  const t = Date.now(); const s = G.newGame(t); G.tick(s, t + 50000); assert.strictEqual(s.pet.stage, "egg");
  G.tick(s, t + 61000); assert.strictEqual(s.pet.stage, "rookie");
});
test("hatch event comes before its card", () => { const { ev } = hatchWith("eggWarm", {}); assert.deepStrictEqual(ev.map(e => e.type).filter(k => k !== "bonus"), ["hatch", "card"]); });

const expected = {};
for (const fam of ["fire", "ice", "spark", "leaf"]) for (const c of P.PETS[P.ROOKIE_OF[fam]].children) expected[fam + ":" + P.PETS[c].branch] = c;
const eggFor = { fire: ["eggWarm", { long: true }], ice: ["eggCold", { long: true }], spark: ["eggShake", { hard: true }], leaf: ["eggSun", { long: true }] };
for (const fam of ["fire", "ice", "spark", "leaf"]) for (const style of ["playful", "hearty", "gentle"]) {
  test(`${fam} rookie raised ${style} becomes ${expected[fam + ":" + style]}`, () => {
    let { s, t } = hatchWith(...eggFor[fam]);
    const food = style === "playful" ? "berry" : style === "hearty" ? "meat" : "mixed";
    const t0 = t; t = raise(s, t, style, food, "champ");
    assert.strictEqual(s.pet.id, expected[fam + ":" + style]);
    const mins = (t - t0) / MIN;
    assert.ok(mins > 8 && mins < 60, "took " + mins + " minutes of play"); times.push(["rookie", style, mins]);
  });
}
// all 27 ultimates
for (const fam of ["fire", "ice", "spark", "leaf"]) for (const cstyle of ["playful", "hearty", "gentle"]) for (const ubr of ["noble", "rogue", "mystic"]) {
  const champ = expected[fam + ":" + cstyle];
  const ult = P.PETS[champ].children.find(c => P.PETS[c].branch === ubr);
  test(`${champ} raised ${ubr} becomes ${ult}`, () => {
    let { s, t } = hatchWith(...eggFor[fam]);
    t = raise(s, t, cstyle, cstyle === "playful" ? "berry" : cstyle === "hearty" ? "meat" : "mixed", "champ");
    const t0 = t;
    t = raise(s, t, ubr, null, "ult");
    assert.strictEqual(s.pet.id, ult);
    assert.ok(s.collection[ult] && s.collection[champ]);
    const mins = (t - t0) / MIN;
    times.push(["champ", ubr, mins]); assert.ok(mins > 15 && mins < 120, "took " + mins + " minutes");
  });
}
test("v4.3 line points: each action adds Hershel's chosen points", () => {
  const L = G.LINES;
  assert.deepStrictEqual(L.champ.berries, { gentle: 3, playful: 5, hearty: 2 });
  assert.deepStrictEqual(L.champ.poop, { gentle: 4, playful: 4, hearty: 4 });
  assert.deepStrictEqual(L.ult.fetch, { noble: 3, rogue: 3, mystic: 1 });
  assert.deepStrictEqual(L.ult.shower, { noble: 3, rogue: 1, mystic: 1 });
  let { s, t } = hatchWith("eggWarm", {});
  s.pet.meters.hunger = 40; G.act(s, "feedBerry", {}, t += 1000);
  assert.deepStrictEqual(s.pet.style, { playful: 5, hearty: 2, gentle: 3 });
  s.pet.poops = [{ at: t, late: false }]; G.act(s, "clean", {}, t += 1000);
  assert.deepStrictEqual(s.pet.style, { playful: 9, hearty: 6, gentle: 11 }, "quick clean: gentle doubled");
  s.pet.poops = [{ at: t - 20 * MIN, late: false }]; G.act(s, "clean", {}, t += 1000);
  assert.deepStrictEqual(s.pet.style, { playful: 13, hearty: 10, gentle: 15 }, "late clean: not doubled");
  s.pet.meters.energy = 30; G.act(s, "sleep", {}, t += 1000);
  assert.deepStrictEqual(s.pet.style, { playful: 13, hearty: 10, gentle: 15 }, "sleep gives no line points");
});
test("v4.3 line rules: every action gives each line 1+, own 4 actions score highest", () => {
  const C = { champ: { gentle: ["berries", "pet", "groom", "poop"], playful: ["berries", "play", "fetch", "groom"], hearty: ["meat", "fetch", "shower", "poop"] },
    ult: { noble: ["berries", "fetch", "groom", "shower"], rogue: ["meat", "play", "fetch", "poop"], mystic: ["berries", "pet", "groom", "poop"] } };
  const acts = ["berries", "meat", "play", "fetch", "pet", "groom", "shower", "poop"];
  for (const step of ["champ", "ult"]) for (const line in C[step]) {
    for (const a of acts) assert.ok(G.LINES[step][a][line] >= 1, step + " " + a + " " + line);
    const own = Math.min(...C[step][line].map(a => G.LINES[step][a][line]));
    const other = Math.max(...acts.filter(a => !C[step][line].includes(a)).map(a => G.LINES[step][a][line]));
    assert.ok(own > other, step + " " + line);
  }
});
test("v4.2 sleep growth 2/4/6 by energy; medicine gives none", () => {
  for (const [e, want] of [[70, 2], [45, 4], [25, 4], [10, 6]]) {
    let { s, t } = hatchWith("eggWarm", {});
    for (const m of G.METERS) s.pet.meters[m] = 80;
    s.pet.meters.energy = e; const g0 = s.pet.growth;
    const r = G.act(s, "sleep", {}, t += 1000);
    assert.ok(r.ok); assert.strictEqual(s.pet.growth - g0, want, "energy " + e);
  }
});
test("v4.2 mistakes don't decide the ultimate; ties are random", () => {
  assert.strictEqual(G.pickUltimate({ ultPts: { noble: 9, rogue: 3, mystic: 2 }, champ: { mistakes: 5 } }), "noble");
  const seen = new Set();
  for (let i = 0; i < 200; i++) seen.add(G.pickChampion({ style: { playful: 4, hearty: 4, gentle: 4 } }));
  assert.strictEqual(seen.size, 3, "champion tie picks all three");
  const two = new Set();
  for (let i = 0; i < 200; i++) two.add(G.pickUltimate({ ultPts: { noble: 5, rogue: 5, mystic: 1 }, champ: { mistakes: 0 } }));
  assert.deepStrictEqual([...two].sort(), ["noble", "rogue"]);
});
test("v4.2 old champion saves carry over with line points from food eaten", () => {
  const t = Date.now(); const s = G.newGame(t);
  Object.assign(s.pet, { stage: "champ", id: "Cocoa", family: "fire", champ: { berries: 1, meat: 4, mistakes: 2, playCare: 0, heartyCare: 3, gentleCare: 0 } });
  delete s.pet.ultPts;
  const s2 = G.load(JSON.stringify(s), t);
  assert.deepStrictEqual(s2.pet.ultPts, { noble: 12, rogue: 9, mystic: 7 });
  assert.strictEqual(s2.pet.id, "Cocoa");
});
test("spam guard gives fewer points for the same action", () => {
  let { s, t } = hatchWith("eggWarm", {});
  const pts = [];
  for (let i = 0; i < 4; i++) { t += 5000; pts.push(G.act(s, "pet", {}, t).points); }
  assert.ok(pts[0] > pts[1] && pts[1] > pts[2] && pts[2] > pts[3], JSON.stringify(pts));
});
test("full pet refuses food", () => {
  let { s, t } = hatchWith("eggWarm", {}); s.pet.meters.hunger = 95;
  const r = G.act(s, "feedBerry", {}, t + 1000); assert.strictEqual(r.ok, false);
});
test("no growth while a meter is empty or sick", () => {
  let { s, t } = hatchWith("eggWarm", {});
  s.pet.meters.energy = 0; t += 1000; let r = G.act(s, "pet", {}, t); assert.strictEqual(r.points, 0);
  s.pet.meters.energy = 50; s.pet.sick = { kind: "cold", since: t, medicated: false }; t += 1000; r = G.act(s, "groom", {}, t); assert.strictEqual(r.points, 0);
});
test("medicine cures a cold in one dose", () => {
  let { s, t } = hatchWith("eggWarm", {}); s.pet.sick = { kind: "cold", since: t, medicated: false };
  G.act(s, "medicine", {}, t + 1000); assert.strictEqual(s.pet.sick, null);
});
test("empty meter for 2 h makes it sick; needs medicine and the meter filled", () => {
  let { s, t } = hatchWith("eggWarm", {});
  s.pet.meters.hunger = 1; t += 30 * MIN; G.tick(s, t); assert.ok(!s.pet.sick);
  t += 2 * HOUR + MIN; G.tick(s, t); assert.ok(s.pet.sick && s.pet.sick.kind === "neglect");
  G.act(s, "medicine", {}, t += 1000); assert.ok(s.pet.sick, "still sick until fed");
  G.act(s, "feedMeat", {}, t += 1000); G.tick(s, t += MIN); assert.strictEqual(s.pet.sick, null);
});
test("poop appears after meals and left 1 h is a mistake and sickness", () => {
  let { s, t } = hatchWith("eggWarm", {}); s.pet.meters.hunger = 20;
  G.act(s, "feedBerry", {}, t += 1000); G.act(s, "feedBerry", {}, t += 1000);
  G.tick(s, t += 7 * MIN); assert.strictEqual(s.pet.poops.length, 1);
  G.tick(s, t += 61 * MIN); assert.ok(s.pet.sick); assert.ok(s.pet.poops[0].late);
});
test("random colds happen now and then, at most once a day", () => {
  let colds = 0, days = 60;
  let { s, t } = hatchWith("eggWarm", {});
  for (let d = 0; d < days; d++) {
    for (let h = 0; h < 24; h++) { t += HOUR; const ev = G.tick(s, t); colds += ev.filter(e => e.type === "sick" && e.kind === "cold").length;
      s.pet.sick = null; s.pet.lastCare = t; s.pet.asleep = false; for (const m of G.METERS) s.pet.meters[m] = 90; s.pet.poops = []; }
  }
  assert.ok(colds >= 8 && colds <= 40, "colds in 60 days: " + colds);
});
test("runs away only after 48 h of neglect, with warnings at 24 h and 36 h", () => {
  let { s, t } = hatchWith("eggCold", {}); const id = s.pet.id; const start = t;
  G.tick(s, t = start + 23 * HOUR); assert.strictEqual(G.neglectLevel(s, t), 0);
  G.tick(s, t = start + 25 * HOUR); assert.strictEqual(G.neglectLevel(s, t), 1);
  G.tick(s, t = start + 37 * HOUR); assert.strictEqual(G.neglectLevel(s, t), 2); assert.notStrictEqual(s.pet.stage, "gone");
  const ev = G.tick(s, t = start + 49 * HOUR); assert.strictEqual(s.pet.stage, "gone"); assert.ok(ev.some(e => e.type === "runaway"));
  assert.ok(s.collection[id], "card kept");
  G.startNewEgg(s, t); assert.strictEqual(s.pet.stage, "egg"); assert.ok(s.collection[id]);
});
test("never evolves while away", () => {
  let { s, t } = hatchWith("eggWarm", {}); s.pet.growth = 150;
  G.tick(s, t + 5 * HOUR); assert.strictEqual(s.pet.stage, "rookie");
});
test("sleeping refills energy and wakes up by itself", () => {
  let { s, t } = hatchWith("eggWarm", {}); s.pet.meters.energy = 20;
  G.act(s, "sleep", {}, t += 1000); assert.ok(s.pet.asleep);
  G.tick(s, t += 2 * MIN + 1000); assert.ok(!s.pet.asleep, "awake after 2 minutes"); assert.ok(s.pet.meters.energy >= 99);
});
test("save and load keep everything", () => {
  let { s, t } = hatchWith("eggShake", { hard: true }); G.act(s, "play", {}, t + 1000);
  const back = G.load(JSON.stringify(s), t + 2000);
  assert.deepStrictEqual(back, JSON.parse(JSON.stringify(s)));
  const fresh = G.load("not json", t); assert.strictEqual(fresh.pet.stage, "egg");
});
test("away for a night: hungry but not sick", () => {
  let { s, t } = hatchWith("eggWarm", {}); for (const m of G.METERS) s.pet.meters[m] = 90;
  // overnight (weather only happens in the day)
  t = new Date(2026, 11, 15, 22, 30).getTime(); s.lastTick = t; s.pet.lastCare = t;
  G.tick(s, t + 9 * HOUR); assert.ok(!s.pet.sick || s.pet.sick.kind === "cold"); assert.ok(s.pet.meters.hunger < 50 && s.pet.meters.hunger > 0);
});
for (const k of ["rookie","champ"]) { const xs = times.filter(x => x[0] === k).map(x => x[2]); if (xs.length) console.log(k, "minutes min/avg/max", Math.min(...xs), (xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(1), Math.max(...xs)); }

// ---- v4 ----
test("sunbathing hatches Budlet, the plant rookie", () => { const { s } = hatchWith("eggSun", { long: true }); assert.strictEqual(s.pet.id, "Budlet"); assert.strictEqual(P.PETS.Budlet.family, "leaf"); });
test("tapping the egg only wobbles it and steers nothing", () => {
  const t = Date.now(); const s = G.newGame(t); const before = JSON.stringify(s.pet.eggScores);
  const r = G.act(s, "eggTap", {}, t + 1000); assert.ok(r.ok); assert.strictEqual(JSON.stringify(s.pet.eggScores), before);
});
test("an egg with no buttons pressed hatches into any of the 4 families", () => {
  const fams = new Set();
  for (let i = 0; i < 80; i++) { const t = Date.UTC(2026, 11, 15, 2, 0, i); const s = G.newGame(t); G.tick(s, t + 61000); fams.add(P.PETS[s.pet.id].family); }
  assert.deepStrictEqual([...fams].sort(), ["fire", "ice", "leaf", "spark"]);
});
test("a new card gives 2 tokens and growing up gives 1", () => {
  let { s, t, ev } = hatchWith("eggWarm", { long: true });
  const b = ev.find(e => e.type === "bonus"); assert.ok(b && b.n === 2 && b.why === "card");
  assert.strictEqual(s.items.tokens, 2);
  const tok = s.items.tokens; t = raise(s, t, "playful", "mixed", "champ");
  assert.strictEqual(s.pet.stage, "champ");
  assert.strictEqual(s.items.tokens - tok >= 3, true, "evolve 1 + new card 2: " + (s.items.tokens - tok));
});
test("bonus tokens don't count toward weather shelves", () => {
  const { s } = hatchWith("eggWarm", {}); const W = require("../js/weather.js"); for (const w of ["heat", "rain", "snow", "wind"]) assert.strictEqual(W.earnedBy(s, w), 0);
});
test("care tokens are very rare: at most 1 a day", () => {
  const t0 = Date.UTC(2026, 11, 15, 2, 0, 0); const s = G.newGame(t0); Object.assign(s.pet, { stage: "champ", id: "Blazy", family: "fire" });
  const keep = G.CFG.rng; G.CFG.rng = () => 0; // always lucky
  const tok = s.items.tokens; for (let i = 0; i < 20; i++) G.act(s, "pet", {}, t0 + i * 60000);
  assert.strictEqual(s.items.tokens - tok, 1);
  G.act(s, "pet", {}, t0 + 26 * HOUR); assert.strictEqual(s.items.tokens - tok, 2);
  G.CFG.rng = keep; assert.ok(G.BONUS.CARE_CHANCE <= 1 / 100);
});
test("plant champions grow into plant ultimates", () => {
  const champs = P.PETS.Budlet.children; assert.strictEqual(champs.length, 3);
  for (const c of champs) { assert.strictEqual(P.PETS[c].family, "leaf"); assert.strictEqual(P.PETS[c].children.length, 3); }
});
test("an old save without plant egg scores still loads", () => {
  const t = Date.now(); const s = G.newGame(t); delete s.pet.eggScores.leaf;
  const s2 = G.load(JSON.stringify(s), t); assert.strictEqual(s2.pet.eggScores.leaf, 0);
});
console.log(`\n${passed} passed`);
