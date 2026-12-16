/* Skylar's Wonder Creatures: weather rules (no screen code, so it can be tested on its own
   and read by the offline helper for gentle reminders). */
(function (root) {
  "use strict";
  const P = root.SWC_PETS || (typeof require !== "undefined" ? (function () { try { return require("./pets.js"); } catch (e) { return null; } })() : null);
  const MIN = 60 * 1000, HOUR = 60 * MIN, DAY = 24 * HOUR;

  const TYPES = ["rain", "heat", "snow", "wind"];
  const RARE = ["rainbow", "meteor"];
  const NAME = { rain: "Rain", heat: "Heatwave", snow: "Snow", wind: "Strong wind", rainbow: "Rainbow", meteor: "Meteor shower" };
  const ICON = { rain: "🌧️", heat: "☀️", snow: "❄️", wind: "🌬️", rainbow: "🌈", meteor: "🌠" };

  // How each family feels about each weather: above 0 likes it, below 0 dislikes it.
  const FEEL = {
    fire: { heat: 2, rain: -2, snow: -1, wind: 0 },
    ice: { heat: -2, rain: 1, snow: 2, wind: 0 },
    spark: { heat: 0, rain: -1, snow: -1, wind: 2 },
    leaf: { heat: -2, rain: 2, snow: -1, wind: 0 } // plants: rain is their favourite, heat wilts them, snow makes them sleepy
  };
  // Every weather nudges the everyday meters (points per hour), for every pet.
  const BASE = {
    rain: { hygiene: -5, hunger: -2, energy: -1 },
    heat: { energy: -6, hunger: -3, hygiene: -3 },
    snow: { hunger: -6, energy: -3, hygiene: -1 },
    wind: { energy: -4, hunger: -3, hygiene: -3 }
  };
  // Weather personalities from champion stage, picked from the pet's branch.
  const PERSONA_POOL = {
    playful: ["cheeky", "splashy"], hearty: ["hardy", "cheeky"], gentle: ["shy", "fussy"],
    noble: ["fussy", "hardy"], rogue: ["cheeky", "hardy"], mystic: ["shy", "fussy"]
  };
  const PERSONA_TEXT = { cheeky: "Chases gusts", splashy: "Loves puddles", hardy: "Hardy", shy: "Shy in the wind", fussy: "Fussy" };

  // Weather items. "main" items shelter the pet; a fussy pet also wants the "comfort" item.
  const ITEMS = {
    umbrella: { w: "rain", kind: "main", name: "Umbrella" },
    shelter: { w: "rain", kind: "main", name: "Little shelter" },
    cocoa: { w: "rain", kind: "comfort", name: "Warm cocoa" },
    fan: { w: "heat", kind: "main", name: "Paper fan" },
    parasol: { w: "heat", kind: "main", name: "Shady parasol" },
    shavedice: { w: "heat", kind: "comfort", name: "Shaved ice" },
    blanket: { w: "snow", kind: "main", name: "Cosy blanket" },
    scarf: { w: "snow", kind: "main", name: "Knitted scarf" },
    bun: { w: "snow", kind: "comfort", name: "Warm snack" },
    windbreak: { w: "wind", kind: "main", name: "Windbreak" },
    burrow: { w: "wind", kind: "main", name: "Snug burrow" },
    hat: { w: "wind", kind: "comfort", name: "Woolly hat" },
    goldumbrella: { w: "rain", kind: "main", name: "Golden umbrella", special: "rainbow" },
    starblanket: { w: "snow", kind: "main", name: "Starry blanket", special: "meteor" }
  };
  const START_ITEM = "umbrella";
  // v4: each weather's items unlock only from that weather's own tokens (tokens are not used up).
  // [item, tokens of that weather needed]. The umbrella is free from the start.
  const UNLOCKS = {
    heat: [["fan", 2], ["shavedice", 4], ["parasol", 6]],
    snow: [["blanket", 2], ["bun", 4], ["scarf", 6]],
    wind: [["windbreak", 2], ["hat", 4], ["burrow", 6]],
    rain: [["cocoa", 2], ["shelter", 4]]
  };
  // v3 order and costs, only used to read old saves
  const OLD_UNLOCKS = [["fan", 3], ["blanket", 3], ["windbreak", 3], ["cocoa", 4], ["shavedice", 4], ["bun", 4], ["hat", 4], ["shelter", 5], ["parasol", 5], ["scarf", 5], ["burrow", 5]];

  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function dayStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function dayKey(t) { const d = new Date(t); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
  // a clock time on the day of `ds`, safe across daylight-saving changes
  function at(ds, hours) { const d = new Date(ds); d.setHours(0, 0, 0, 0); d.setMinutes(Math.round(hours * 60)); return d.getTime(); }

  // ---------- The day's weather plan ----------
  const planCache = new Map();
  function dayPlan(t) {
    const ds = dayStart(t), key = dayKey(ds);
    if (planCache.has(key)) return planCache.get(key);
    const r = rng(hash("swc-weather-" + key));
    const x = r();
    const mood = x < 0.62 ? "calm" : "busy";
    const count = mood === "calm" ? (r() < 0.45 ? 2 : 1) : 3 + (r() < 0.4 ? 1 : 0);
    const events = [];
    const slots = [];
    for (let i = 0; i < count; i++) {
      const type = TYPES[Math.floor(r() * TYPES.length)];
      let startH = 8 + r() * 12.5;
      const len = 20 + Math.floor(r() * 21); // minutes
      // keep events apart
      for (let k = 0; k < 6 && slots.some(s => Math.abs(s - startH) < 1.2); k++) startH = 8 + r() * 12.5;
      slots.push(startH);
      events.push({ type, start: at(ds, startH), end: at(ds, startH) + len * MIN });
    }
    events.sort((a, b) => a.start - b.start);
    // rare events: about twice a week in total, never on the same day
    const y = r();
    let rare = null;
    if (y < 0.145) {
      const rain = events.find(e => e.type === "rain" && e.end < at(ds, 19.5));
      const s = rain ? rain.end + 2 * MIN : at(ds, 16 + r() * 2);
      rare = { type: "rainbow", start: s, end: s + 15 * MIN };
    } else if (y < 0.29) {
      const s = at(ds, 20 + r() * 2);
      rare = { type: "meteor", start: s, end: s + 20 * MIN };
    }
    if (rare) {
      // nothing else overlaps a rare event
      for (let i = events.length - 1; i >= 0; i--) if (events[i].start < rare.end && events[i].end > rare.start) events.splice(i, 1);
      events.push(rare); events.sort((a, b) => a.start - b.start);
    }
    events.forEach((e, i) => { e.id = key + "#" + i + e.type; e.rare = RARE.includes(e.type); });
    const plan = { key, mood, events };
    planCache.set(key, plan);
    if (planCache.size > 60) planCache.delete(planCache.keys().next().value);
    return plan;
  }

  // The weather at time t (test tools can force one).
  function weatherAt(state, t) {
    const f = state && state.wx && state.wx.forced;
    if (f && t >= f.start && t < f.end) return f;
    for (const e of dayPlan(t).events) if (t >= e.start && t < e.end) return e;
    return null;
  }
  function nextEvent(state, t, rareOnly, within) {
    const lim = t + (within || DAY * 2);
    for (let d = dayStart(t); d <= lim; d += DAY) {
      for (const e of dayPlan(d + HOUR * 12).events) if (e.end > t && e.start <= lim && (!rareOnly || e.rare)) return e;
    }
    return null;
  }

  // ---------- Pets and weather ----------
  function persona(id) {
    const out = { tag: null, label: null, fav: "rainbow" };
    if (!id || !P || !P.PETS[id]) return out;
    const pet = P.PETS[id], h = hash(id + "-weather");
    out.fav = (h >> 3) % 2 ? "meteor" : "rainbow";
    if (pet.stage === "rookie" || !pet.branch) return out;
    const pool = PERSONA_POOL[pet.branch];
    out.tag = pool[h % pool.length]; out.label = PERSONA_TEXT[out.tag];
    return out;
  }
  function familyOf(id) { return P && P.PETS[id] ? P.PETS[id].family : null; }
  function feel(id, type) {
    const fam = familyOf(id); if (!fam || !FEEL[fam] || FEEL[fam][type] === undefined) return 0;
    let f = FEEL[fam][type];
    const tag = persona(id).tag;
    if (type === "wind" && tag === "shy") f = -2;
    if (type === "wind" && tag === "cheeky") f = 2;
    if (type === "rain" && tag === "splashy") f = 2;
    return f;
  }
  // How the pet shows its feelings: drives the picture and the hint bubble.
  function reaction(id, type) {
    const fam = familyOf(id), tag = persona(id).tag, f = feel(id, type);
    if (type === "wind" && tag === "shy") return "hide";
    if (type === "wind" && tag === "cheeky") return "chase";
    if (type === "rain" && (tag === "splashy" || fam === "ice")) return "splash";
    if (fam === "fire" && type === "heat") return "bask";
    if (fam === "ice" && type === "snow") return "snowman";
    if (fam === "ice" && type === "heat") return "droop";
    if (fam === "spark" && type === "wind") return "windride";
    if (fam === "leaf" && type === "snow") return "rest"; // winter rest: curls up sleepy
    if (type === "rain") return "huddle";
    if (type === "snow") return f < 0 ? "shiver" : "play";
    if (type === "heat") return f < 0 ? "droop" : "play";
    return "sway";
  }
  // What the pet needs right now (for the item choices).
  function needs(state) {
    const p = state.pet;
    if (!p || !p.id || p.stage === "egg" || p.stage === "gone") return null;
    const e = weatherAt(state, state.lastTick || Date.now());
    if (!e || e.rare) return null;
    const f = feel(p.id, e.type), per = persona(p.id);
    const bad = f < 0;
    const mains = Object.keys(ITEMS).filter(k => ITEMS[k].w === e.type && ITEMS[k].kind === "main");
    const comfort = Object.keys(ITEMS).find(k => ITEMS[k].w === e.type && ITEMS[k].kind === "comfort");
    return { event: e, type: e.type, feel: f, bad, tag: per.tag, fussy: per.tag === "fussy", hardy: per.tag === "hardy",
      mains, comfort, reaction: reaction(p.id, e.type), cover: coverOf(state, e) };
  }

  function ensureWx(state) {
    if (!state.wx) state.wx = { cur: null, forced: null, forecastDay: null };
    if (!state.items) state.items = { owned: {}, tokens: 0, unlocked: 0, helped: {} };
    if (!state.items.owned[START_ITEM]) state.items.owned[START_ITEM] = new Date().toISOString();
    if (!state.album) state.album = [];
    if (!state.items.earnedBy) migrateEarnedBy(state.items);
    return state.wx;
  }

  function coverOf(state, e) {
    const p = state.pet;
    const c = p.cover && p.cover.id === e.id ? p.cover : null;
    const items = c ? c.items : [];
    const hasMain = items.some(k => ITEMS[k] && ITEMS[k].w === e.type && ITEMS[k].kind === "main");
    const hasComfort = items.some(k => ITEMS[k] && ITEMS[k].w === e.type && ITEMS[k].kind === "comfort");
    const fussy = persona(p.id).tag === "fussy";
    const done = hasMain && (!fussy || hasComfort);
    const borrowed = c ? c.borrowed.length > 0 : false;
    const special = items.some(k => ITEMS[k] && ITEMS[k].special);
    // how much of the bad effect still gets through
    let factor = 1;
    if (done) factor = special ? 0 : borrowed ? 0.5 : 0.15;
    else if (hasMain) factor = 0.6; // a fussy pet with only half of what it wants
    return { items, hasMain, hasComfort, done, borrowed, special, factor, wrongUntil: c ? c.wrongUntil : 0 };
  }

  // Give an item during bad weather. Returns { ok, msg, done, wrong }.
  function giveItem(state, key, t) {
    ensureWx(state);
    const p = state.pet; const e = weatherAt(state, t);
    const res = { ok: false, msg: "", done: false, wrong: false };
    if (!e || e.rare || !p.id) { res.msg = "There's no bad weather right now."; return res; }
    if (!p.cover || p.cover.id !== e.id) p.cover = { id: e.id, items: [], borrowed: [], wrongUntil: 0, wrongCount: 0 };
    const it = ITEMS[key];
    if (!it) return res;
    if (it.w !== e.type) {
      p.cover.wrongUntil = t + 3 * MIN; p.cover.wrongCount++;
      res.wrong = true; res.msg = `The ${it.name.toLowerCase()} doesn't help in ${NAME[e.type].toLowerCase()}. ${p.id} is upset.`;
      return res;
    }
    if (feel(p.id, e.type) > 0) { res.msg = `${p.id} loves ${{ rain: "the rain", heat: "the heat", snow: "the snow", wind: "the wind" }[e.type]} and doesn't need the ${it.name.toLowerCase()}.`; return res; }
    if (p.cover.items.includes(key)) { res.msg = "It already has that."; return res; }
    p.cover.items.push(key);
    if (!state.items.owned[key]) p.cover.borrowed.push(key);
    p.lastCare = t;
    const c = coverOf(state, e);
    res.ok = true; res.done = c.done;
    state.items.helped[e.type] = (state.items.helped[e.type] || 0) + (c.done ? 1 : 0);
    const what = { rain: "the rain", heat: "the heat", snow: "the snow", wind: "the wind" }[e.type];
    res.msg = c.done ? `${p.id} feels much better with the ${it.name.toLowerCase()}.`
      : !c.hasMain ? `${p.id} likes the ${it.name.toLowerCase()}, but it still needs shelter from ${what}.`
      : `${p.id} is sheltered, but it's a fussy one. Maybe a little treat too?`;
    return res;
  }

  // ---------- Every minute of game time ----------
  const clamp = (v) => Math.max(0, Math.min(100, v));
  // Called by the rules engine for each step. `live` is false for an egg or an empty nest.
  function step(state, t, dt, ev, live) {
    const wx = ensureWx(state);
    const p = state.pet;
    const e = weatherAt(state, t);
    if (wx.cur && (!e || e.id !== wx.cur.id)) endEvent(state, t, ev);
    if (e && !wx.cur) startEvent(state, e, t, ev, live);
    if (!live || !p.id || !p.meters) return;
    const h = dt / HOUR;
    if (typeof p.health !== "number") p.health = 100;
    if (!e || e.rare) { // calm weather: health slowly comes back
      const avg = (p.meters.hunger + p.meters.happy + p.meters.hygiene + p.meters.energy) / 4;
      if (p.sick) p.health = clamp(p.health - 1 * h);
      else if (avg > 40) p.health = clamp(p.health + 3 * h);
      return;
    }
    const f = feel(p.id, e.type), per = persona(p.id), c = coverOf(state, e);
    const base = BASE[e.type];
    const soft = c.done ? 0.5 : 1;
    for (const m in base) p.meters[m] = clamp(p.meters[m] + base[m] * soft * h);
    let dHappy = 0, dHealth = 0;
    if (f > 0) { dHappy = 8 * f; dHealth = 2 * f; }
    else if (f < 0) {
      if (per.tag === "hardy") { dHappy = 6; dHealth = -8 * -f * c.factor; }
      else { dHappy = -30 * -f * c.factor; dHealth = -6 * -f * c.factor; }
    } else dHappy = 1;
    if (c.special) dHappy += 3;
    if (c.wrongUntil && t < c.wrongUntil) dHappy -= 20;
    p.meters.happy = clamp(p.meters.happy + dHappy * h);
    p.health = clamp(p.health + dHealth * h);
    if (c.done && f < 0) wx.cur.coveredMin = (wx.cur.coveredMin || 0) + dt / MIN;
    // getting sick: cold, wet weather, or health running out
    if (!p.sick && !p.asleep) {
      const chill = f < 0 && (e.type === "rain" || e.type === "snow") ? 0.003 * -f * c.factor : 0;
      if (p.health <= 0 || (chill && rnd() < chill * dt / MIN)) {
        p.sick = { kind: p.health <= 0 ? "weak" : "chill", since: t, medicated: false };
        ev.push({ type: "sick", kind: p.sick.kind });
      }
    }
  }
  let rnd = Math.random;

  function startEvent(state, e, t, ev, live) {
    const wx = state.wx, p = state.pet;
    wx.cur = { id: e.id, type: e.type, start: e.start, end: e.end, rare: !!e.rare, live: !!live, pet: p.id || null, coveredMin: 0 };
    if (live && p.id && !e.rare) p.cover = { id: e.id, items: [], borrowed: [], wrongUntil: 0, wrongCount: 0 };
    if (e.rare && live && p.meters) { // every pet gets a happy boost
      p.meters.happy = clamp(p.meters.happy + 25); p.meters.energy = clamp(p.meters.energy + 10);
      p.health = clamp((typeof p.health === "number" ? p.health : 100) + 10);
    }
    ev.push({ type: "wxStart", w: { id: e.id, type: e.type, start: e.start, end: e.end, rare: !!e.rare }, at: t });
  }
  function endEvent(state, t, ev) {
    const wx = state.wx, cur = wx.cur, p = state.pet;
    wx.cur = null;
    if (wx.forced && t >= wx.forced.end) wx.forced = null;
    const out = { type: "wxEnd", w: { id: cur.id, type: cur.type, rare: cur.rare, start: cur.start, end: cur.end }, tokens: 0, at: t };
    if (!cur.rare && p.id && p.cover && p.cover.id === cur.id && feel(p.id, cur.type) < 0) {
      const c = coverOf(state, cur);
      if (c.done) {
        out.tokens = 1; // v4: one token per weather, counted for that weather's own shelf
        addTokens(state, out.tokens, cur.type);
      }
    }
    if (cur.rare) { // rare events can leave a special item behind
      const special = Object.keys(ITEMS).find(k => ITEMS[k].special === cur.type);
      if (special && !state.items.owned[special] && rng(hash(cur.id + "drop"))() < 0.6) {
        state.items.owned[special] = new Date(t).toISOString(); out.drop = special;
      }
    }
    ev.push(out);
    unlockCheck(state, t, ev);
  }
  // Tokens: weather tokens count toward that weather's shelf and can be spent on outfits.
  // Bonus tokens (new cards, evolving, rare care) can only be spent on outfits.
  function earnedOf(state) {
    const it = state.items;
    if (typeof it.earned !== "number") { // v2 saves: count what was spent unlocking items as earned
      let spent = 0;
      for (const [k, cost] of OLD_UNLOCKS) if (it.owned[k]) spent += cost;
      it.earned = (it.tokens || 0) + spent;
    }
    return it.earned;
  }
  // tokens earned from each weather. Old saves: at least what their unlocked items need, or how often they helped in it.
  function migrateEarnedBy(it) {
    it.earnedBy = {};
    for (const w of TYPES) {
      let n = (it.helped && it.helped[w]) || 0;
      for (const [k, need] of UNLOCKS[w]) if (it.owned[k]) n = Math.max(n, need);
      it.earnedBy[w] = n;
    }
  }
  function earnedBy(state, type) {
    ensureWx(state);
    return type ? state.items.earnedBy[type] || 0 : state.items.earnedBy;
  }
  // type: the weather it came from ("all" for test tools), or none for a bonus token
  function addTokens(state, n, type) {
    earnedOf(state); earnedBy(state);
    state.items.tokens += n; state.items.earned += n;
    if (type === "all") for (const w of TYPES) state.items.earnedBy[w] += n;
    else if (type && state.items.earnedBy[type] !== undefined) state.items.earnedBy[type] += n;
  }
  function addBonus(state, n) { ensureWx(state); earnedOf(state); state.items.tokens += n; }
  // the next item still locked on this weather's shelf
  function nextUnlock(state, type) {
    for (const [k, need] of UNLOCKS[type] || []) if (!state.items.owned[k]) return { key: k, need, have: earnedBy(state, type) };
    return null;
  }
  function unlockCheck(state, t, ev) {
    for (const w of TYPES) {
      const have = earnedBy(state, w);
      for (const [k, need] of UNLOCKS[w]) {
        if (state.items.owned[k] || have < need) continue;
        state.items.owned[k] = new Date(t).toISOString();
        ev.push({ type: "itemUnlocked", key: k });
      }
    }
  }
  function unlockNeed(key) { for (const w of TYPES) for (const [k, need] of UNLOCKS[w]) if (k === key) return { w, need }; return null; }

  // Make a weather happen now (test tools).
  function force(state, type, t, minutes) {
    ensureWx(state);
    const len = (minutes || (RARE.includes(type) ? 15 : 20)) * MIN;
    state.wx.forced = { id: "forced-" + t + type, type, start: t, end: t + len, rare: RARE.includes(type) };
  }
  function clearForced(state, t) { ensureWx(state); if (state.wx.forced) state.wx.forced.end = t; }

  function forecastText(t) {
    const plan = dayPlan(t);
    const fmt = (ms) => new Date(ms).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(":00", "").toUpperCase().replace(/\s/g, " ");
    const plain = plan.events.filter(e => !e.rare);
    const rare = plan.events.find(e => e.rare);
    const lines = plain.map(e => `${ICON[e.type]} ${NAME[e.type]} around ${fmt(e.start)}`);
    return { mood: plan.mood, lines, magic: rare ? (rare.type === "rainbow" ? "the afternoon" : "tonight") : null };
  }

  const api = { TYPES, RARE, NAME, ICON, FEEL, BASE, ITEMS, UNLOCKS, START_ITEM, PERSONA_TEXT, hash, rng, dayPlan, dayKey, weatherAt, nextEvent, earnedOf, earnedBy, addTokens, addBonus, unlockNeed, persona, feel, reaction, needs, coverOf, giveItem,
    step, ensureWx, force, clearForced, nextUnlock, unlockCheck, forecastText, _setRandom(f) { rnd = f; } };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SWC_WEATHER = api;
})(typeof window !== "undefined" ? window : (typeof self !== "undefined" ? self : globalThis));
