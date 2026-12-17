/* Skylar's Wonder Creatures: game rules (no screen code here, so it can be tested on its own). */
(function (root) {
  "use strict";
  const P = root.SWC_PETS || (typeof require !== "undefined" ? require("./pets.js") : null);
  const W = root.SWC_WEATHER || (typeof require !== "undefined" ? require("./weather.js") : null);

  const MIN = 60 * 1000, HOUR = 60 * MIN;
  const CFG = {
    EGG_MS: 60 * 1000,                 // egg hatches after about a minute
    DECAY_PER_H: { hunger: 6, happy: 5, hygiene: 4, energy: 4 },
    SLEEP_DECAY_FACTOR: 0.5,           // other meters drop slower while asleep
    SLEEP_ENERGY_PER_MIN: 50,          // energy refills fully within 2 minutes of sleep
    POOP_HYGIENE_PER_H: 3,             // each poop left lowers hygiene faster
    POOP_DELAY_MS: [3 * MIN, 6 * MIN], // poop appears a few minutes after every second meal
    POOP_LATE_MS: 1 * HOUR,            // poop left this long = care mistake + sickness
    EMPTY_SICK_MS: 2 * HOUR,           // a meter empty this long = sickness
    COLD_PER_MIN: 1 / (3 * 24 * 60),   // random cold about once every 3 days
    RUNAWAY_MS: 48 * HOUR,
    WARN1_MS: 24 * HOUR,
    WARN2_MS: 36 * HOUR,
    TO_CHAMP: 100,
    TO_ULT: 200,
    rng: Math.random
  };
  const METERS = ["hunger", "happy", "hygiene", "energy"];
  const EGG_NOTES = [
    "Found near the river, still warm.",
    "Left in a basket by the sanctuary gate.",
    "Spotted in a nest of moss after a storm.",
    "Carried here by a very tired postbird.",
    "Rolled down the hill into the garden.",
    "Found glowing softly under a lantern tree.",
    "Tucked inside an old boot by the stream.",
    "Found in the snow, humming a tiny tune."
  ];
  const SPAM = [1, 0.6, 0.35, 0.2, 0.1];
  const clamp = (v) => Math.max(0, Math.min(100, v));
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };

  function newPet(now, note) {
    return {
      stage: "egg", id: null, family: null,
      eggStart: now, eggScores: { warm: 0, cool: 0, spark: 0, leaf: 0 },
      note: note || EGG_NOTES[Math.floor(CFG.rng() * EGG_NOTES.length)],
      meters: { hunger: 80, happy: 80, hygiene: 90, energy: 80 },
      growth: 0,
      style: { playful: 0, hearty: 0, gentle: 0 },
      ultPts: { noble: 0, rogue: 0, mystic: 0 },
      champ: { berries: 0, meat: 0, mistakes: 0, playCare: 0, heartyCare: 0, gentleCare: 0 },
      meals: 0, poopAt: null, poops: [],
      emptySince: {}, emptyFlag: {},
      sick: null, lastColdDay: null, health: 100, cover: null,
      asleep: false,
      lastCare: now, lastAction: null, streak: 0,
      born: null
    };
  }

  function newGame(now) {
    const g = { v: 1, introSeen: false, sound: { on: true, music: 0.5, sfx: 0.8 }, soundChosen: false, collection: {}, pet: newPet(now), lastTick: now, gone: null, raised: 0,
      seenVersion: null, notify: false };
    if (W) W.ensureWx(g);
    return g;
  }

  function load(json, now) {
    let s;
    try { s = JSON.parse(json); } catch (e) { s = null; }
    if (!s || s.v !== 1 || !s.pet) return newGame(now);
    const base = newGame(now);
    s.sound = Object.assign(base.sound, s.sound || {});
    // sound is on unless the player has switched it off themselves
    if (!s.soundChosen) s.sound.on = true;
    s.collection = s.collection || {};
    const hadUlt = !!s.pet.ultPts;
    s.pet = Object.assign(newPet(s.pet.eggStart || now), s.pet);
    // v4.2: a champion from an older save starts its new line points from the berries and meat it has eaten
    if (!hadUlt && s.pet.stage === "champ" && s.pet.champ) {
      const c = s.pet.champ, u = s.pet.ultPts;
      for (const l of ["noble", "rogue", "mystic"]) u[l] = (c.berries || 0) * LINES.ult.berries[l] + (c.meat || 0) * LINES.ult.meat[l];
    }
    if (!s.lastTick) s.lastTick = now;
    if (typeof s.pet.health !== "number") s.pet.health = 100;
    if (s.pet.eggScores && typeof s.pet.eggScores.leaf !== "number") s.pet.eggScores.leaf = 0;
    if (s.seenVersion === undefined) s.seenVersion = s.introSeen ? "1" : null;
    if (W) W.ensureWx(s);
    return s;
  }

  // v4 bonus tokens (only for outfits): a new collector's card, evolving, and now and then from care
  const BONUS = { card: 2, evolve: 1, care: 1, CARE_CHANCE: 1 / 150 };
  function bonus(state, n, why, ev) {
    if (!W || !W.addBonus) return;
    W.addBonus(state, n);
    if (ev) ev.push({ type: "bonus", n, why });
  }
  function collect(state, id, now, ev) {
    if (!state.collection[id]) {
      state.collection[id] = new Date(now).toISOString();
      if (ev) { ev.push({ type: "card", id }); bonus(state, BONUS.card, "card", ev); }
    }
  }

  // ---------- Egg ----------
  function hatch(state, now, ev) {
    const p = state.pet, sc = p.eggScores;
    // the most-used egg care decides the family; nothing done (or a tie) is a random pick among the leaders
    const keys = [["warm", "fire"], ["cool", "ice"], ["spark", "spark"], ["leaf", "leaf"]];
    const top = Math.max(...keys.map(([k]) => sc[k] || 0));
    const leaders = keys.filter(([k]) => (sc[k] || 0) === top).map(x => x[1]);
    const fam = leaders[Math.floor(CFG.rng() * leaders.length)];
    p.stage = "rookie"; p.family = fam; p.id = P.ROOKIE_OF[fam];
    p.born = now; p.lastCare = now; p.growth = 0;
    state.lastTick = now;
    ev.push({ type: "hatch", id: p.id });
    collect(state, p.id, now, ev);
  }

  // ---------- Evolution ----------
  // v4.2: Hershel's tuned line points (Dec 17). Every care action adds points to each line;
  // the line with the most points when it grows up wins, and a tie is a random pick.
  // "poopq" is a poop cleaned within 10 minutes; it counts double for gentle and mystic only.
  const LINES = {
    champ: {
      berries: { gentle: 3, playful: 4, hearty: 1 }, meat: { gentle: 1, playful: 1, hearty: 3 },
      play: { gentle: 1, playful: 3, hearty: 1 }, fetch: { gentle: 1, playful: 4, hearty: 3 },
      pet: { gentle: 3, playful: 1, hearty: 1 }, groom: { gentle: 3, playful: 3, hearty: 1 },
      shower: { gentle: 1, playful: 2, hearty: 4 }, poop: { gentle: 3, playful: 2, hearty: 4 },
      poopq: { gentle: 3, playful: 2, hearty: 4 }
    },
    ult: {
      berries: { noble: 4, rogue: 1, mystic: 3 }, meat: { noble: 1, rogue: 3, mystic: 1 },
      play: { noble: 1, rogue: 2, mystic: 1 }, fetch: { noble: 4, rogue: 4, mystic: 1 },
      pet: { noble: 1, rogue: 1, mystic: 3 }, groom: { noble: 3, rogue: 1, mystic: 3 },
      shower: { noble: 3, rogue: 1, mystic: 1 }, poop: { noble: 1, rogue: 3, mystic: 2 },
      poopq: { noble: 1, rogue: 3, mystic: 2 }
    },
    QUICK_X: { gentle: 2, mystic: 2 },
    MISTAKE: { noble: 0, rogue: 0, mystic: 0 },   // points for each care mistake (champion step)
    CLEAN_RUN: { noble: 0, rogue: 0, mystic: 0 }, // bonus for no mistakes at all (champion step)
    SLEEP_GROWTH: [2, 4, 6]                       // energy above 50%, 20-50%, below 20%
  };
  const LINE_KEY = { feedBerry: "berries", feedMeat: "meat", play: "play", fetch: "fetch", pet: "pet", groom: "groom", shower: "shower" };
  function addLinePoints(p, key) {
    const step = p.stage === "rookie" ? "champ" : p.stage === "champ" ? "ult" : null;
    if (!step) return;
    const row = LINES[step][key]; if (!row) return;
    const into = step === "champ" ? p.style : p.ultPts;
    for (const l in row) into[l] = (into[l] || 0) + row[l] * (key === "poopq" ? (LINES.QUICK_X[l] || 1) : 1);
  }
  function pickTop(sc) {
    const top = Math.max(...Object.values(sc));
    const leaders = Object.keys(sc).filter(k => sc[k] === top);
    return leaders[Math.floor(CFG.rng() * leaders.length)]; // a tie is a random pick
  }
  function pickChampion(p) {
    const s = p.style;
    return pickTop({ playful: s.playful || 0, hearty: s.hearty || 0, gentle: s.gentle || 0 });
  }
  function ultScores(p) {
    const u = p.ultPts || {}, mis = (p.champ && p.champ.mistakes) || 0;
    const sc = {};
    for (const l of ["noble", "rogue", "mystic"]) sc[l] = (u[l] || 0) + LINES.MISTAKE[l] * mis + (mis === 0 ? LINES.CLEAN_RUN[l] : 0);
    return sc;
  }
  function pickUltimate(p) { return pickTop(ultScores(p)); }
  function evolveIfReady(state, now, ev) {
    const p = state.pet;
    if (p.sick || p.asleep) return;
    let next = null;
    if (p.stage === "rookie" && p.growth >= CFG.TO_CHAMP) {
      const br = pickChampion(p);
      next = P.PETS[p.id].children.find(c => P.PETS[c].branch === br);
    } else if (p.stage === "champ" && p.growth >= CFG.TO_ULT) {
      const br = pickUltimate(p);
      next = P.PETS[p.id].children.find(c => P.PETS[c].branch === br);
    }
    if (!next) return;
    const from = p.id;
    p.id = next; p.stage = P.PETS[next].stage; p.growth = 0;
    p.style = { playful: 0, hearty: 0, gentle: 0 };
    p.ultPts = { noble: 0, rogue: 0, mystic: 0 };
    p.champ = { berries: 0, meat: 0, mistakes: 0, playCare: 0, heartyCare: 0, gentleCare: 0 };
    if (p.stage === "ult") state.raised = (state.raised || 0) + 1;
    ev.push({ type: "evolve", from, id: next });
    bonus(state, BONUS.evolve, "evolve", ev);
    collect(state, next, now, ev);
  }

  // ---------- Time passing ----------
  function anyEmpty(p) { return METERS.some(m => p.meters[m] <= 0); }

  const traitCache = {};
  function traits(p) {
    if (!p.id) return P.traitsFor("");
    return traitCache[p.id] || (traitCache[p.id] = P.traitsFor(p.id));
  }

  function step(state, t, dt, ev) {
    const p = state.pet;
    const h = dt / HOUR;
    const tr = traits(p);
    // meters (each pet's habits change how fast they drop)
    for (const m of METERS) {
      let d = CFG.DECAY_PER_H[m] * tr[m] * h;
      if (p.asleep) d *= (m === "energy" ? 0 : CFG.SLEEP_DECAY_FACTOR);
      p.meters[m] = clamp(p.meters[m] - d);
    }
    if (p.poops.length) p.meters.hygiene = clamp(p.meters.hygiene - CFG.POOP_HYGIENE_PER_H * p.poops.length * h);
    if (p.asleep) {
      p.meters.energy = clamp(p.meters.energy + CFG.SLEEP_ENERGY_PER_MIN * dt / MIN);
      if (p.meters.energy >= 100) { p.asleep = false; ev.push({ type: "woke" }); }
    }
    // poop
    if (p.poopAt && t >= p.poopAt) {
      if (p.poops.length < 3) { p.poops.push({ at: p.poopAt, late: false }); ev.push({ type: "poop" }); }
      p.poopAt = null;
    }
    for (const pp of p.poops) {
      if (!pp.late && t - pp.at >= CFG.POOP_LATE_MS) { pp.late = true; p.champ.mistakes++; ev.push({ type: "mistake", why: "poop" }); }
    }
    // empty meters = care mistakes
    for (const m of METERS) {
      if (p.meters[m] <= 0) {
        if (!p.emptyFlag[m]) { p.emptyFlag[m] = true; p.emptySince[m] = t; p.champ.mistakes++; ev.push({ type: "mistake", why: m }); }
      } else { p.emptyFlag[m] = false; p.emptySince[m] = null; }
    }
    if (p.meters.energy <= 0 && !p.asleep) { p.asleep = true; ev.push({ type: "asleep", own: true }); }
    // sickness
    if (!p.sick) {
      const emptyLong = METERS.some(m => p.emptySince[m] && t - p.emptySince[m] >= CFG.EMPTY_SICK_MS);
      const poopLong = p.poops.some(pp => t - pp.at >= CFG.POOP_LATE_MS);
      if (emptyLong || poopLong) { p.sick = { kind: "neglect", since: t, medicated: false }; ev.push({ type: "sick", kind: "neglect" }); }
      else if (p.lastColdDay !== dayKey(t) && CFG.rng() < CFG.COLD_PER_MIN * (dt / MIN)) {
        p.sick = { kind: "cold", since: t, medicated: false }; p.lastColdDay = dayKey(t); ev.push({ type: "sick", kind: "cold" });
      }
    }
    // weather (every weather nudges every meter, by family and personality)
    if (W) W.step(state, t, dt, ev, true);
    checkCured(p, ev);
    // running away after 2 days of neglect
    if (t - p.lastCare >= CFG.RUNAWAY_MS) {
      state.gone = { id: p.id, at: t };
      p.stage = "gone";
      ev.push({ type: "runaway", id: state.gone.id });
    }
  }

  function checkCured(p, ev) {
    if (!p.sick || !p.sick.medicated) return;
    if (p.sick.kind !== "neglect" || (!anyEmpty(p) && !p.poops.some(pp => pp.late))) {
      p.sick = null; ev.push({ type: "cured" });
    }
  }

  // Bring the game up to `now`. Works for a few seconds or days away.
  function tick(state, now) {
    const ev = [];
    const p = state.pet;
    if (p.stage === "egg" || p.stage === "gone") {
      // no pet to care for, but the weather still comes and goes
      if (W) {
        let t = state.lastTick || now;
        if (now - t > 30 * 24 * HOUR) t = now - 30 * 24 * HOUR;
        while (t < now) { const dt = Math.min(5 * MIN, now - t); t += dt; W.step(state, t, dt, ev, false); }
      }
      if (p.stage === "egg" && now - p.eggStart >= CFG.EGG_MS) hatch(state, now, ev);
      state.lastTick = now;
      albumFrom(state, ev);
      return ev;
    }
    let t = state.lastTick || now;
    if (now - t > 30 * 24 * HOUR) t = now - 30 * 24 * HOUR;
    while (t < now && p.stage !== "gone") {
      const dt = Math.min(MIN, now - t);
      t += dt;
      step(state, t, dt, ev);
    }
    state.lastTick = now;
    albumFrom(state, ev);
    return ev;
  }

  // Every rainbow and meteor shower is kept in the memories album, with the pets who would visit.
  function albumFrom(state, ev) {
    for (const e of ev) {
      if (e.type !== "wxStart" || !e.w.rare) continue;
      state.album = state.album || [];
      if (state.album.some(a => a.id === e.w.id)) continue;
      const p = state.pet;
      state.album.push({ id: e.w.id, type: e.w.type, at: e.w.start, end: e.w.end,
        pet: p.id && p.stage !== "gone" ? p.id : null,
        visitors: Object.keys(state.collection || {}).filter(k => k !== p.id),
        seen: false });
      if (state.album.length > 20) state.album.splice(0, state.album.length - 20);
    }
  }

  function neglectLevel(state, now) {
    const p = state.pet;
    if (p.stage === "egg" || p.stage === "gone") return 0;
    const gap = now - p.lastCare;
    return gap >= CFG.WARN2_MS ? 2 : gap >= CFG.WARN1_MS ? 1 : 0;
  }

  // ---------- Actions ----------
  const CARE = {
    feedBerry: { meter: "hunger", pts: 5, cat: "play" },
    feedMeat: { meter: "hunger", pts: 5, cat: "hearty" },
    play: { meter: "happy", pts: 5, cat: "play" },
    fetch: { meter: "happy", pts: 7, cat: "play" },
    groom: { meter: "hygiene", pts: 5, cat: "gentle" },
    pet: { meter: "happy", pts: 3, cat: "gentle" },
    shower: { meter: "hygiene", pts: 5, cat: "hearty" },
    clean: { meter: "hygiene", pts: 5, cat: "hearty" },
    sleep: { meter: "energy", pts: 6, cat: "gentle" },
    medicine: { meter: null, pts: 0, cat: null }
  };

  function act(state, action, opt, now) {
    opt = opt || {};
    const ev = tick(state, now);
    const p = state.pet;
    const res = { ok: false, msg: "", points: 0, events: ev, action };
    if (p.stage === "gone") { res.msg = "There's no pet here right now."; return res; }

    if (p.stage === "egg") {
      const sc = p.eggScores;
      if (action === "eggTap" || action === "eggPet") { res.msg = "The egg wobbles happily."; } // v4: just a wobble, steers nothing
      else if (action === "eggSun") { sc.leaf = (sc.leaf || 0) + (opt.long ? 3 : 2); res.msg = opt.long ? "A long sunbath. The egg glows a soft green." : "A little sunbath. The egg feels warm and green."; }
      else if (action === "eggShake") { sc.spark += opt.hard ? 3 : 1; res.msg = opt.hard ? "You shake the egg hard. It fizzes!" : "A gentle shake. Something tingles inside."; }
      else if (action === "eggWarm") { sc.warm += opt.long ? 3 : 2; res.msg = opt.long ? "A long warm bath. The egg steams cosily." : "A warm bath. The egg steams."; }
      else if (action === "eggCold") { sc.cool += opt.long ? 3 : 2; res.msg = opt.long ? "A long cool bath. The egg shivers and sparkles." : "A cool bath. The egg shivers."; }
      else { res.msg = "The egg can only be sunbathed, shaken or bathed."; return res; }
      res.ok = true; return res;
    }

    if (p.asleep && action !== "wake") { res.msg = "Shh, it's asleep. Wake it first, or let it rest."; return res; }
    const m = p.meters;
    const def = CARE[action];
    let before = def && def.meter ? m[def.meter] : 100;
    let pts = def ? def.pts : 0;
    switch (action) {
      case "wake":
        if (!p.asleep) { res.msg = "It's already awake."; return res; }
        p.asleep = false; res.ok = true; res.msg = "It wakes up with a big yawn."; return res;
      case "feedBerry": case "feedMeat":
        if (m.hunger >= 90) { res.msg = "It turns its head away. It's full!"; res.refuse = true; return res; }
        m.hunger = clamp(m.hunger + 25);
        p.meals++;
        if (p.meals % traits(p).poopEvery === 0 && !p.poopAt) p.poopAt = now + CFG.POOP_DELAY_MS[0] + CFG.rng() * (CFG.POOP_DELAY_MS[1] - CFG.POOP_DELAY_MS[0]);
        if (action === "feedBerry") { m.happy = clamp(m.happy + 3); p.champ.berries++; res.msg = "Chomp! A sweet berry treat."; }
        else { m.energy = clamp(m.energy + 3); p.champ.meat++; res.msg = "Munch! A hearty meat meal."; }
        break;
      case "play":
        if (m.energy < 10) { res.msg = "It's too tired to play. Maybe a nap?"; res.refuse = true; return res; }
        m.happy = clamp(m.happy + 20); m.energy = clamp(m.energy - 6); m.hunger = clamp(m.hunger - 8); m.hygiene = clamp(m.hygiene - 6);
        res.msg = "You play together. So much fun!";
        break;
      case "fetch":
        if (m.energy < 12) { res.msg = "It's too tired to run. Maybe a nap?"; res.refuse = true; return res; }
        m.happy = clamp(m.happy + (opt.good ? 25 : 12)); m.energy = clamp(m.energy - 8); m.hunger = clamp(m.hunger - 9); m.hygiene = clamp(m.hygiene - 7);
        if (opt.good) { res.msg = "Great catch! It brings the ball back."; }
        else { pts = 3; res.msg = "Whoops, it stumbled. Good try!"; }
        break;
      case "groom":
        m.hygiene = clamp(m.hygiene + 12); m.happy = clamp(m.happy + 8);
        res.msg = "Brush, brush. It sparkles!";
        break;
      case "pet":
        m.happy = clamp(m.happy + 6);
        res.msg = "It wiggles and closes its eyes happily.";
        break;
      case "shower":
        if (m.hygiene >= 90) { res.msg = "It's already squeaky clean."; res.refuse = true; return res; }
        m.hygiene = 100; res.msg = "Splash! It shakes off the water.";
        break;
      case "clean": {
        if (!p.poops.length) { res.msg = "Nothing to clean up."; res.refuse = true; return res; }
        const oldest = Math.min(...p.poops.map(x => x.at));
        addLinePoints(p, now - oldest <= 10 * MIN ? "poopq" : "poop");
        p.poops = []; m.hygiene = clamp(m.hygiene + 10); res.msg = "Pop! All cleaned up.";
        break;
      }
      case "sleep":
        if (m.energy >= 80) { res.msg = "It isn't sleepy yet."; res.refuse = true; return res; }
        pts = before > 50 ? LINES.SLEEP_GROWTH[0] : before >= 20 ? LINES.SLEEP_GROWTH[1] : LINES.SLEEP_GROWTH[2];
        p.asleep = true; res.msg = "Lights off. Sweet dreams.";
        break;
      case "medicine":
        if (!p.sick) { res.msg = "It's healthy. No medicine needed."; res.refuse = true; return res; }
        p.sick.medicated = true;
        p.health = clamp((typeof p.health === "number" ? p.health : 100) + 30);
        checkCured(p, res.events);
        res.msg = p.sick ? "Medicine given. Now fill its empty meters and clean up so it can get well." : "A sparkle of medicine. It feels better!";
        break;
      default:
        res.msg = "Unknown action."; return res;
    }
    res.ok = true;
    p.lastCare = now;
    if (LINE_KEY[action]) addLinePoints(p, LINE_KEY[action]);
    if (def.cat) {
      if (p.stage === "champ") p.champ[def.cat === "play" ? "playCare" : def.cat === "hearty" ? "heartyCare" : "gentleCare"]++;
    }
    // growth points
    if (pts > 0) {
      if (before < 30 && action !== "sleep") pts += 3; // v4.2: sleep has its own 2/4/6 growth
      p.streak = p.lastAction === action ? p.streak + 1 : 0;
      p.lastAction = action;
      pts = pts * SPAM[Math.min(p.streak, SPAM.length - 1)];
      for (const mm of METERS) if (m[mm] > 0) { p.emptyFlag[mm] = false; p.emptySince[mm] = null; }
      if (!p.sick && !anyEmpty(p) && p.stage !== "ult") { p.growth += pts; res.points = pts; }
    }
    // very rarely, caring finds a bonus token (at most one a day)
    if (res.ok && action !== "wake" && W && W.addBonus) {
      const it = state.items, day = dayKey(now);
      if (it && it.careDay !== day && CFG.rng() < BONUS.CARE_CHANCE) { it.careDay = day; bonus(state, BONUS.care, "care", res.events); }
    }
    evolveIfReady(state, now, res.events);
    return res;
  }

  function startNewEgg(state, now) {
    state.pet = newPet(now);
    state.gone = null;
    state.lastTick = now;
  }

  if (W) W._setRandom(() => CFG.rng());
  const api = { W, albumFrom, CFG, METERS, MIN, HOUR, traits, newGame, load, tick, act, startNewEgg, neglectLevel, ultScores, pickChampion, pickUltimate, LINES, EGG_NOTES, BONUS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SWC_ENGINE = api;
})(typeof window !== "undefined" ? window : globalThis);
