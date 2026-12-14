/* Skylar's Wonder Creatures: screen, controls and saving. */
(function () {
  "use strict";
  const P = window.SWC_PETS, G = window.SWC_ENGINE, A = window.SWC_AUDIO;
  const SAVE_KEY = "swc-save-v1";
  const $ = (id) => document.getElementById(id);
  // Storage can be missing or blocked (private mode, some embedded viewers): never let it break the game.
  const store = {
    get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* blocked */ } },
    del(k) { try { window.localStorage.removeItem(k); } catch (e) { /* blocked */ } }
  };
  // Test tools: ?debug=1, #test, or the switch in Settings.
  let DEBUG = false;
  try { DEBUG = new URLSearchParams(location.search).has("debug") || location.hash === "#test"; } catch (e) { /* ignore */ }
  if (store.get("swc-test-mode") === "1") DEBUG = true;

  // Clock (test tools can move time forward)
  let timeOffset = 0;
  // Keep any skipped time even after test tools are switched off, so the clock never runs backwards.
  timeOffset = Number(store.get("swc-debug-offset") || 0) || 0;
  const now = () => Date.now() + timeOffset;

  let state;
  const loaded = store.get(SAVE_KEY);
  state = G.load(loaded, now());
  const firstVisit = !loaded;
  function save() { try { store.set(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ } }

  // ---------- Scenes ----------
  const SCENE_OF = { egg: "nest", rookie: "garden", champ: "forest", ult: "sky", gone: "nest" };
  const SCENES = {
    nest: `<svg viewBox="0 0 400 328" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="lampG" cx="78%" cy="18%" r="60%"><stop offset="0" stop-color="#FFE9B0"/><stop offset="1" stop-color="#C9A27E"/></radialGradient></defs>
      <rect width="400" height="328" fill="url(#lampG)"/>
      <rect x="0" y="0" width="400" height="200" fill="#B48A66" opacity=".25"/>
      <rect x="40" y="30" width="90" height="70" rx="8" fill="#7FB4D9" stroke="#8a6a5a" stroke-width="4"/><line x1="85" y1="30" x2="85" y2="100" stroke="#8a6a5a" stroke-width="3"/><line x1="40" y1="65" x2="130" y2="65" stroke="#8a6a5a" stroke-width="3"/>
      <circle cx="105" cy="48" r="4" fill="#fff"/><circle cx="60" cy="44" r="2" fill="#fff"/>
      <line x1="320" y1="0" x2="320" y2="40" stroke="#6b4a3a" stroke-width="2"/><path d="M296 40 h48 l-8 22 h-32z" fill="#F2C230" stroke="#8a6a5a" stroke-width="2"/><circle cx="320" cy="66" r="14" fill="#FFF3A0" opacity=".8"/>
      <rect x="0" y="230" width="400" height="98" fill="#A87C58"/>
      <ellipse cx="200" cy="282" rx="130" ry="34" fill="#D9B56A"/>
      <g stroke="#B88F3E" stroke-width="3" stroke-linecap="round">
        <path d="M80 280 q40 -18 80 -6"/><path d="M110 296 q50 -20 110 -4"/><path d="M200 270 q50 -10 110 8"/><path d="M150 300 q60 10 130 -6"/><path d="M90 268 q30 6 60 -2"/></g>
      <g fill="#7DBB6A"><ellipse cx="90" cy="262" rx="14" ry="6" transform="rotate(-20 90 262)"/><ellipse cx="312" cy="268" rx="14" ry="6" transform="rotate(25 312 268)"/><ellipse cx="250" cy="300" rx="12" ry="5" transform="rotate(10 250 300)"/></g>
    </svg>`,
    garden: `<svg viewBox="0 0 400 328" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <rect width="400" height="328" fill="#BFE6FF"/>
      <circle cx="340" cy="56" r="30" fill="#FFE07A"/><circle cx="340" cy="56" r="42" fill="#FFE07A" opacity=".3"/>
      <g fill="#fff"><ellipse cx="80" cy="60" rx="38" ry="14"/><ellipse cx="110" cy="52" rx="26" ry="14"/><ellipse cx="220" cy="90" rx="30" ry="10"/></g>
      <path d="M0 200 Q100 170 200 196 T400 186 V328 H0Z" fill="#9FD98A"/>
      <path d="M0 236 Q120 214 240 236 T400 230 V328 H0Z" fill="#8ACF74"/>
      <ellipse cx="320" cy="292" rx="70" ry="18" fill="#7CC8FF" stroke="#5aa6d8" stroke-width="3"/>
      <ellipse cx="300" cy="288" rx="14" ry="4" fill="#fff" opacity=".7"/>
      <g><line x1="40" y1="250" x2="40" y2="228" stroke="#4f9a4a" stroke-width="3"/><circle cx="40" cy="224" r="7" fill="#FF8FA0"/><circle cx="40" cy="224" r="3" fill="#FFE07A"/>
      <line x1="70" y1="270" x2="70" y2="250" stroke="#4f9a4a" stroke-width="3"/><circle cx="70" cy="246" r="6" fill="#B79CFF"/><circle cx="70" cy="246" r="2.5" fill="#FFE07A"/>
      <line x1="360" y1="240" x2="360" y2="220" stroke="#4f9a4a" stroke-width="3"/><circle cx="360" cy="216" r="7" fill="#FFB27E"/><circle cx="360" cy="216" r="3" fill="#fff"/>
      <line x1="150" y1="230" x2="150" y2="214" stroke="#4f9a4a" stroke-width="3"/><circle cx="150" cy="210" r="5" fill="#fff"/><circle cx="150" cy="210" r="2" fill="#FFE07A"/></g>
    </svg>`,
    forest: `<svg viewBox="0 0 400 328" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <rect width="400" height="328" fill="#CDEBD2"/>
      <g fill="#7BB98A" opacity=".55"><path d="M20 200 L60 70 L100 200Z"/><path d="M300 200 L345 60 L390 200Z"/><path d="M150 200 L180 110 L210 200Z"/></g>
      <rect x="40" y="110" width="22" height="130" fill="#8B6244"/><circle cx="51" cy="100" r="46" fill="#5DA66B"/><circle cx="30" cy="125" r="28" fill="#5DA66B"/><circle cx="78" cy="122" r="30" fill="#6BB577"/>
      <rect x="330" y="100" width="24" height="140" fill="#8B6244"/><circle cx="342" cy="88" r="50" fill="#5DA66B"/><circle cx="370" cy="118" r="30" fill="#6BB577"/>
      <path d="M0 220 Q200 200 400 222 V328 H0Z" fill="#88C37A"/>
      <path d="M150 328 Q190 280 170 250 Q220 236 260 222 L290 222 Q250 250 230 270 Q210 300 230 328Z" fill="#8FD3F5" stroke="#5aa6d8" stroke-width="2"/>
      <g fill="#fff" opacity=".7"><ellipse cx="200" cy="270" rx="8" ry="2"/><ellipse cx="240" cy="246" rx="6" ry="1.5"/></g>
      <g fill="#E86A6A"><circle cx="100" cy="270" r="6"/><circle cx="320" cy="290" r="5"/></g><g fill="#fff"><circle cx="98" cy="268" r="1.5"/><circle cx="322" cy="288" r="1.5"/></g>
    </svg>`,
    sky: `<svg viewBox="0 0 400 328" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9EC9FF"/><stop offset="1" stop-color="#F5D9FF"/></linearGradient></defs>
      <rect width="400" height="328" fill="url(#skyG)"/>
      <g fill="#fff"><circle cx="60" cy="40" r="2"/><circle cx="140" cy="24" r="1.5"/><circle cx="300" cy="30" r="2"/><circle cx="360" cy="70" r="1.5"/><circle cx="220" cy="50" r="1.5"/></g>
      <g fill="#fff" opacity=".9"><ellipse cx="60" cy="300" rx="80" ry="26"/><ellipse cx="340" cy="306" rx="90" ry="28"/><ellipse cx="200" cy="320" rx="120" ry="22"/><ellipse cx="330" cy="120" rx="40" ry="12"/><ellipse cx="70" cy="140" rx="34" ry="10"/></g>
      <path d="M70 226 Q200 206 330 226 L300 260 Q250 300 200 304 Q150 300 100 260Z" fill="#B48A66"/>
      <path d="M70 226 Q200 206 330 226 Q200 244 70 226Z" fill="#9FD98A"/>
      <path d="M190 300 L200 324 L210 300Z" fill="#B48A66"/>
      <g fill="#FFE07A"><path d="M110 210 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3z"/><path d="M290 200 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2z"/></g>
    </svg>`
  };
  const POOP_SVG = `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg"><path class="stink" d="M14 8 q4 -4 0 -8 M22 8 q4 -4 0 -8" stroke="#9a8a5a" stroke-width="2" fill="none"/><path d="M8 36 Q4 36 6 30 Q8 26 12 26 Q10 20 16 19 Q16 13 22 14 Q28 15 26 21 Q32 22 30 28 Q36 30 32 36Z" fill="#9B6B43" stroke="#6b4a3a" stroke-width="1.5"/><circle cx="16" cy="28" r="1.5" fill="#3a2a2a"/><circle cx="23" cy="28" r="1.5" fill="#3a2a2a"/></svg>`;
  const SKYLAR_SVG = `<svg class="intro-art" viewBox="0 0 400 220" xmlns="http://www.w3.org/2000/svg">
    <rect width="400" height="220" fill="#BFE6FF"/><path d="M0 150 Q200 120 400 150 V220 H0Z" fill="#9FD98A"/>
    <rect x="250" y="70" width="110" height="80" fill="#F5E1C8" stroke="#8a6a5a" stroke-width="3"/><path d="M240 74 L305 30 L370 74Z" fill="#E86A6A" stroke="#8a6a5a" stroke-width="3"/><rect x="292" y="108" width="26" height="42" rx="12" fill="#A87C58"/><text x="305" y="98" text-anchor="middle" font-size="11" fill="#6b4a3a" font-family="sans-serif">SANCTUARY</text>
    <g transform="translate(110 70)">
      <rect x="-22" y="56" width="44" height="54" rx="18" fill="#6CC070"/><path d="M-16 60 q16 12 32 0" stroke="#F2C230" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="0" cy="28" r="32" fill="#FFE0C8" stroke="#8a6a5a" stroke-width="2"/>
      <path d="M-32 24 Q-30 -10 0 -6 Q30 -10 32 24 Q24 6 6 6 Q-6 14 -32 24Z" fill="#5B3A2A"/>
      <ellipse cx="-11" cy="30" rx="4" ry="5" fill="#3a2a2a"/><ellipse cx="11" cy="30" rx="4" ry="5" fill="#3a2a2a"/><circle cx="-9.5" cy="28" r="1.5" fill="#fff"/><circle cx="12.5" cy="28" r="1.5" fill="#fff"/>
      <ellipse cx="-19" cy="40" rx="5" ry="3" fill="#FF8FA0" opacity=".6"/><ellipse cx="19" cy="40" rx="5" ry="3" fill="#FF8FA0" opacity=".6"/>
      <path d="M-6 44 q6 6 12 0" stroke="#3a2a2a" stroke-width="2" fill="none" stroke-linecap="round"/>
      <rect x="-30" y="104" width="14" height="16" rx="6" fill="#5B3A2A"/><rect x="16" y="104" width="14" height="16" rx="6" fill="#5B3A2A"/>
    </g>
    <g transform="translate(190 140) scale(.55)">${P.eggSVG(false).replace(/<\/?svg[^>]*>/g, "")}</g>
  </svg>`;

  // ---------- Building the screen ----------
  const METER_INFO = { hunger: ["🍽️", "Food"], happy: ["💛", "Happy"], hygiene: ["🧼", "Clean"], energy: ["⚡", "Energy"] };
  const ACTIONS_CARE = [
    ["feedBerry", "🍓", "Berry"], ["feedMeat", "🍖", "Meat"], ["play", "🧸", "Play"], ["fetch", "🎾", "Fetch"], ["groom", "✨", "Groom"],
    ["shower", "🚿", "Shower"], ["clean", "🧹", "Clean"], ["sleep", "🌙", "Sleep"], ["medicine", "💊", "Medicine"], ["pet", "✋", "Pet"]
  ];
  const ACTIONS_EGG = [["eggPet", "✋", "Pet"], ["eggShake", "💫", "Shake"], ["eggWarm", "♨️", "Warm bath"], ["eggCold", "❄️", "Cool bath"]];

  function stars(stage) { return { rookie: "★", champ: "★★", ult: "★★★" }[stage] || ""; }
  function stageName(stage) { return { rookie: "Rookie", champ: "Champion", ult: "Ultimate", egg: "Egg" }[stage]; }

  let renderedKey = "", actionsKey = "";
  const meterEls = {};
  function buildMeters() {
    const box = $("meters"); box.innerHTML = "";
    for (const m of G.METERS) {
      const d = document.createElement("div"); d.className = "meter";
      d.innerHTML = `<span class="m-icon">${METER_INFO[m][0]}</span><span class="m-name">${METER_INFO[m][1]}</span><div class="bar"><div class="bar-fill"></div></div>`;
      box.appendChild(d); meterEls[m] = d;
    }
  }

  function buildActions() {
    const p = state.pet;
    const key = p.stage === "egg" ? "egg" : p.stage === "gone" ? "gone" : p.stage === "ult" ? "ult" : "care";
    if (key === actionsKey) return;
    actionsKey = key;
    const box = $("actions"); box.innerHTML = ""; box.className = "actions" + (key === "egg" ? " egg" : "");
    if (key === "gone") {
      box.innerHTML = `<div class="ult-row"><button class="act" data-a="newEgg"><span class="a-icon">🥚</span><span class="a-label">Welcome a new egg</span></button></div>`;
    } else {
      const list = key === "egg" ? ACTIONS_EGG : ACTIONS_CARE;
      for (const [a, icon, label] of list) {
        const b = document.createElement("button");
        b.className = "act"; b.dataset.a = a;
        b.innerHTML = `<span class="a-icon">${icon}</span><span class="a-label">${label}</span><span class="hold"></span>`;
        box.appendChild(b);
      }
      if (key === "egg") box.insertAdjacentHTML("beforeend", `<p class="hint">Tap for a quick go. Press and hold Shake or a bath for a hard shake or a long bath.</p>`);
      if (key === "ult") box.insertAdjacentHTML("beforeend", `<div class="ult-row"><button class="act" data-a="newEgg"><span class="a-icon">🥚</span><span class="a-label">Start a new egg</span></button></div>`);
    }
    wireActionButtons();
  }

  function renderPet() {
    const p = state.pet;
    const key = p.stage + ":" + (p.id || "") + ":" + (p.stage === "egg" ? (eggNear() ? "c" : "n") : "");
    const el = $("pet");
    if (key !== renderedKey) {
      renderedKey = key;
      if (p.stage === "egg") el.innerHTML = P.eggSVG(eggNear());
      else if (p.stage === "gone") el.innerHTML = "";
      else el.innerHTML = P.petSVG(p.id);
      const sc = SCENE_OF[p.stage];
      $("sceneBg").innerHTML = SCENES[sc];
      A.setScene(sc);
      // pet size grows with each stage
      $("petWrap").style.width = { egg: "34%", rookie: "40%", champ: "50%", ult: "62%", gone: "40%" }[p.stage];
    }
    el.classList.toggle("egg", p.stage === "egg");
    el.classList.toggle("near", p.stage === "egg" && eggNear());
    el.classList.toggle("sleeping", !!p.asleep);
    el.classList.toggle("sick", !!p.sick);
    const low = p.stage !== "egg" && G.METERS.some(m => p.meters[m] < 25);
    el.classList.toggle("sad", low && !p.asleep);
    $("scene").classList.toggle("sleeping", !!p.asleep);
    $("zzz").classList.toggle("hidden", !p.asleep);
  }
  function eggNear() { const p = state.pet; return p.stage === "egg" && now() - p.eggStart > G.CFG.EGG_MS * 0.7; }

  function renderPoops() {
    const box = $("poops"); const n = state.pet.stage === "gone" || state.pet.stage === "egg" ? 0 : state.pet.poops.length;
    if (box.childElementCount === n) return;
    box.innerHTML = "";
    const spots = [12, 74, 28];
    for (let i = 0; i < n; i++) { const d = document.createElement("div"); d.className = "poop"; d.style.left = spots[i] + "%"; d.innerHTML = POOP_SVG; box.appendChild(d); }
  }

  function renderStatus() {
    const p = state.pet;
    if (p.stage === "egg") {
      $("petName").textContent = "A lost egg";
      $("petStage").innerHTML = "Egg";
      $("growthRow").classList.add("hidden");
      $("meters").classList.add("hidden");
      $("sickBadge").classList.add("hidden");
      const left = Math.max(0, Math.ceil((G.CFG.EGG_MS - (now() - p.eggStart)) / 1000));
      $("eggInfo").classList.remove("hidden");
      $("eggInfo").textContent = `"${p.note}" Hatching in about ${left} s`;
      return;
    }
    $("eggInfo").classList.add("hidden");
    if (p.stage === "gone") {
      $("petName").textContent = "The nest is empty";
      $("petStage").textContent = "";
      $("growthRow").classList.add("hidden"); $("meters").classList.add("hidden"); $("sickBadge").classList.add("hidden");
      return;
    }
    const info = P.PETS[p.id];
    $("petName").textContent = p.id;
    $("petStage").innerHTML = `<span class="stars">${stars(info.stage)}</span> ${stageName(info.stage)} · ${P.FAMILY_NAME[info.family]} family`;
    $("sickBadge").classList.toggle("hidden", !p.sick);
    $("sickBadge").textContent = p.sick ? (p.sick.kind === "cold" ? "Has a cold" : "Unwell") : "";
    $("meters").classList.remove("hidden");
    $("growthRow").classList.remove("hidden");
    if (p.stage === "ult") {
      $("growthBar").style.width = "100%";
      $("growthText").textContent = "True form";
    } else {
      const need = p.stage === "rookie" ? G.CFG.TO_CHAMP : G.CFG.TO_ULT;
      $("growthBar").style.width = Math.min(100, p.growth / need * 100) + "%";
      $("growthText").textContent = Math.floor(p.growth) + " / " + need;
    }
    for (const m of G.METERS) {
      const v = p.meters[m];
      meterEls[m].querySelector(".bar-fill").style.width = v + "%";
      meterEls[m].classList.toggle("low", v < 30 && v > 0);
      meterEls[m].classList.toggle("empty", v <= 0);
    }
    // highlight what it needs
    document.querySelectorAll(".act").forEach(b => {
      const a = b.dataset.a;
      const need = (a === "feedBerry" || a === "feedMeat") ? p.meters.hunger < 30
        : a === "shower" ? p.meters.hygiene < 30 : a === "clean" ? p.poops.length > 0
        : a === "sleep" ? p.meters.energy < 30 && !p.asleep : a === "medicine" ? !!p.sick
        : (a === "play" || a === "fetch") ? p.meters.happy < 30 : false;
      b.classList.toggle("need", need);
      if (a === "sleep") { b.querySelector(".a-icon").textContent = p.asleep ? "☀️" : "🌙"; b.querySelector(".a-label").textContent = p.asleep ? "Wake" : "Sleep"; }
    });
    // thought bubble
    let need = "";
    if (p.sick) need = "🤒"; else if (p.asleep) need = "";
    else if (p.meters.hunger < 25) need = "🍽️"; else if (p.meters.hygiene < 25 || p.poops.length) need = "🧼";
    else if (p.meters.energy < 25) need = "😴"; else if (p.meters.happy < 25) need = "💔";
    $("bubble").textContent = need; $("bubble").classList.toggle("hidden", !need);
  }

  function render() {
    buildActions(); renderPet(); renderPoops(); renderStatus(); renderBanner();
    $("btnSound").textContent = state.sound.on ? "🔊" : "🔇";
    if (DEBUG) renderDebug();
  }

  function renderBanner() {
    const lvl = G.neglectLevel(state, now());
    const b = $("banner");
    if (!lvl) { b.classList.add("hidden"); return; }
    b.classList.remove("hidden"); b.classList.toggle("bad", lvl === 2);
    b.textContent = lvl === 2 ? `${state.pet.id} misses you a lot. Please look after it soon, or it may wander off.` : `${state.pet.id} misses you. A little care would cheer it up.`;
  }

  // ---------- Skylar and messages ----------
  let sayTimer = null;
  function say(text) { $("skylarText").textContent = text; clearTimeout(sayTimer); sayTimer = setTimeout(idleLine, 9000); }
  function idleLine() {
    const p = state.pet;
    let t;
    if (p.stage === "egg") t = "Each egg is different. Warm baths, cool baths or shaking may change who hatches.";
    else if (p.stage === "gone") t = "The nest is quiet. A new lost egg is waiting whenever you're ready.";
    else if (p.asleep) t = `${p.id} is fast asleep. It will wake up when it's rested.`;
    else if (p.sick) t = p.sick.kind === "cold" ? `${p.id} has a little cold. Some medicine will help.` : `${p.id} is unwell. It needs medicine, and its empty meters filled.`;
    else if (p.poops.length) t = `Oops, ${p.id} made a mess. Let's clean it up.`;
    else if (p.meters.hunger < 30) t = `I think ${p.id} is hungry.`;
    else if (p.meters.energy < 30) t = `${p.id} looks sleepy. Time for a nap?`;
    else if (p.meters.hygiene < 30) t = `${p.id} could do with a shower.`;
    else if (p.meters.happy < 30) t = `${p.id} looks a bit sad. Let's play!`;
    else if (p.stage === "ult") t = `${p.id} has found its true form. It can stay with you as long as you like.`;
    else t = ["How you care for it decides who it grows into.", "Berries and meat lead to different forms.", "Gentle care, like petting and grooming, counts too.", `${p.id} is doing well!`][Math.floor(Math.random() * 4)];
    $("skylarText").textContent = t;
  }
  let toastTimer = null;
  function toast(t, ms) { const el = $("toast"); el.textContent = t; el.classList.remove("hidden"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), ms || 2600); }

  function petAnim(cls, ms) {
    const el = $("pet");
    el.classList.remove("act-chomp", "act-wiggle", "act-shake", "act-hop", "act-refuse", "act-stumble", "act-sneeze", "act-wobble", "act-rock", "act-shiver", "happy");
    void el.offsetWidth;
    cls.split(" ").forEach(c => c && el.classList.add(c));
    setTimeout(() => cls.split(" ").forEach(c => c && el.classList.remove(c)), ms || 1200);
  }
  function fx(symbol, n, opts) {
    const box = $("fx"); const wrap = $("petWrap");
    const left = parseFloat(wrap.style.left || "50");
    for (let i = 0; i < (n || 1); i++) {
      const s = document.createElement("div"); s.className = "fx-item"; s.textContent = symbol;
      s.style.left = (left - 8 + Math.random() * 16) + "%"; s.style.top = (40 + Math.random() * 25) + "%";
      s.style.animationDelay = (i * 0.12) + "s";
      box.appendChild(s); setTimeout(() => s.remove(), 1600 + i * 120);
    }
  }
  function drops(n) {
    const box = $("fx"); const left = parseFloat($("petWrap").style.left || "50");
    for (let i = 0; i < n; i++) { const d = document.createElement("div"); d.className = "fx-drop"; d.style.left = (left - 15 + Math.random() * 30) + "%"; d.style.top = (10 + Math.random() * 20) + "%"; d.style.animationDelay = (Math.random() * 0.6) + "s"; box.appendChild(d); setTimeout(() => d.remove(), 1700); }
  }
  function flash() { const f = document.createElement("div"); f.className = "fx-flash"; $("fx").appendChild(f); setTimeout(() => f.remove(), 1300); }

  // ---------- Actions ----------
  let busy = false;
  function voice() { const p = state.pet; if (p.id) { const i = P.PETS[p.id]; A.voice(i.family, i.stage, i.branch); } }

  function doAction(a, opt) {
    if (busy) return;
    if (a === "newEgg") return confirmNewEgg();
    if (a === "fetch") { const p = state.pet; if (!p.asleep && p.meters.energy >= 12) return fetchGame(); }
    if (a === "sleep" && state.pet.asleep) a = "wake";
    const res = G.act(state, a, opt, now());
    save();
    handleEvents(res.events);
    say(res.msg);
    if (!res.ok) { A.play("refuse"); petAnim("act-refuse", 600); render(); return; }
    busy = true; setTimeout(() => { busy = false; }, 650);
    const anim = {
      eggPet: ["act-wobble", "tap"], eggShake: [opt && opt.hard ? "act-rock" : "act-wobble", "shake"],
      eggWarm: ["act-wobble", "steam"], eggCold: ["act-shiver", "shiver"],
      feedBerry: ["act-chomp", "crunch"], feedMeat: ["act-chomp", "crunch"], play: ["act-hop", "bounce"],
      fetch: [opt && opt.good ? "act-hop" : "act-stumble", "bounce"], groom: ["act-wiggle happy", "brush"],
      pet: ["act-wiggle happy", "purr"], shower: ["act-shake", "splash"], clean: ["act-hop", "pop"],
      sleep: ["", "snore"], wake: ["act-hop", "tap"], medicine: ["act-hop", "sparkle"]
    }[a] || ["", "tap"];
    if (anim[0]) petAnim(anim[0], a === "groom" || a === "pet" ? 1100 : 1300);
    A.play(anim[1]);
    if (["feedBerry", "feedMeat", "play", "pet", "fetch", "wake"].includes(a)) setTimeout(voice, 400);
    if (a === "feedBerry") fx("🍓", 1); if (a === "feedMeat") fx("🍖", 1);
    if (a === "play") fx("💛", 3); if (a === "pet") fx("💗", 2); if (a === "groom") fx("✨", 4);
    if (a === "shower") drops(14); if (a === "medicine") fx("✨", 3);
    if (a === "eggWarm") fx("♨️", 2); if (a === "eggCold") fx("❄️", 3); if (a === "eggPet") fx("💗", 1);
    if (res.points) fx("+" + Math.round(res.points), 1);
    render();
  }

  function handleEvents(evs) {
    if (!evs || !evs.length) return;
    const queue = [];
    for (const e of evs) {
      if (e.type === "hatch") queue.push(() => hatchScene(e.id));
      else if (e.type === "evolve") queue.push(() => evolveScene(e.from, e.id));
      else if (e.type === "card") queue.push(() => cardFlip(e.id));
      else if (e.type === "runaway") queue.push(() => goodbye(e.id));
      else if (e.type === "sick") { A.play("sneeze"); petAnim("act-sneeze", 600); }
      else if (e.type === "poop") { /* shown by render */ }
    }
    runQueue(queue);
  }
  const overlayQueue = [];
  let overlayOpen = false;
  function runQueue(q) { overlayQueue.push(...q); if (!overlayOpen) nextOverlay(); }
  function nextOverlay() { const f = overlayQueue.shift(); if (f) f(); }

  function openOverlay(html, onClose) {
    overlayOpen = true;
    $("overlayBox").innerHTML = html;
    $("overlay").classList.remove("hidden");
    const close = () => { $("overlay").classList.add("hidden"); overlayOpen = false; if (onClose) onClose(); render(); nextOverlay(); };
    $("overlayBox").querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", close));
    return close;
  }

  function hatchScene(id) {
    A.play("hatch"); flash();
    const info = P.PETS[id];
    openOverlay(`<div class="evo-stage appear">${P.petSVG(id)}</div>
      <div class="evo-banner">It's ${id}!</div>
      <p style="text-align:center">A ${P.FAMILY_DESC[info.family]} ${P.FAMILY_NAME[info.family].toLowerCase()} baby. ${info.desc}.</p>
      <p style="text-align:center;font-size:.9rem">Care for it well and it will grow. How you care for it decides who it becomes.</p>
      <div class="btn-row"><button class="btn primary" data-close>Hello, ${id}!</button></div>`);
    setTimeout(voice, 900);
  }

  function evolveScene(from, to) {
    const info = P.PETS[to];
    openOverlay(`<div id="evoBox" class="evo-stage spin">${P.petSVG(from)}</div>
      <div id="evoBanner" class="evo-banner">${from} is glowing…</div>
      <p id="evoText" style="text-align:center"></p>
      <div class="btn-row"><button id="evoBtn" class="btn primary hidden" data-close>Wonderful!</button></div>`);
    A.play("fanfare");
    setTimeout(() => {
      const box = document.getElementById("evoBox"); if (!box) return;
      flash();
      box.className = "evo-stage appear"; box.innerHTML = P.petSVG(to);
      document.getElementById("evoBanner").textContent = `${from} grew into ${to}!`;
      document.getElementById("evoText").textContent = `${stars(info.stage)} ${stageName(info.stage)}. ${info.desc}.` + (info.stage === "ult" ? " It has found its true form!" : "");
      document.getElementById("evoBtn").classList.remove("hidden");
      voice();
    }, 1700);
  }

  function cardFlip(id) {
    const info = P.PETS[id];
    const count = Object.keys(state.collection).length;
    openOverlay(`<h2 style="text-align:center">New collector's card!</h2>
      <div id="flipCard" class="flip-card"><div class="flip-inner">
        <div class="flip-face flip-back">Keeper's<br>book</div>
        <div class="flip-face flip-front">${P.petSVG(id)}<div class="c-name" style="font-weight:800">${id}</div><div class="c-meta">${stars(info.stage)} ${stageName(info.stage)}</div></div>
      </div></div>
      <p style="text-align:center">${count} of 39 collected</p>
      <div class="btn-row"><button class="btn primary" data-close>Add to book</button></div>`);
    setTimeout(() => { const c = document.getElementById("flipCard"); if (c) { c.classList.add("flipped"); A.play("cardflip"); } }, 500);
  }

  function goodbye(id) {
    A.play("goodbye");
    openOverlay(`<h2>A little note</h2>
      <p>"Thank you for looking after me. I waited a long time, so I've gone off to find my own way. I'll always remember you."</p>
      <p style="text-align:right">— ${id}</p>
      <p style="font-size:.9rem">${id}'s card stays in your keeper's book. A new lost egg has arrived at the sanctuary.</p>
      <div class="btn-row"><button class="btn primary" data-close>Welcome the new egg</button></div>`, () => {
      G.startNewEgg(state, now()); save(); renderedKey = ""; actionsKey = ""; say("A new lost egg! " + state.pet.note);
    });
  }

  function confirmNewEgg() {
    if (state.pet.stage === "gone") { G.startNewEgg(state, now()); save(); renderedKey = ""; actionsKey = ""; render(); say("A new lost egg! " + state.pet.note); return; }
    const p = state.pet;
    const what = p.stage === "egg" ? "this egg" : p.id;
    const close = openOverlay(`<h2>Start a new egg?</h2>
      <p>${p.stage === "ult" ? `${p.id} will go to live happily in the sanctuary's sky meadow.` : `You'll say goodbye to ${what}.`} Your keeper's book and all its cards are kept.</p>
      <div class="btn-row"><button class="btn" data-close>Not now</button><button id="yesEgg" class="btn primary">Start a new egg</button></div>`);
    document.getElementById("yesEgg").addEventListener("click", () => {
      G.startNewEgg(state, now()); save(); renderedKey = ""; actionsKey = ""; close(); say("A new lost egg! " + state.pet.note);
    });
  }

  // ---------- Fetch mini-game ----------
  function fetchGame() {
    let pos = 0, dir = 1, raf = null, done = false;
    const zoneL = 30 + Math.random() * 40, zoneW = 18;
    const speed = 0.9 + Math.random() * 0.5;
    const close = openOverlay(`<h2>Fetch!</h2>
      <p>Tap <b>Throw</b> when the ball is in the green zone for a great catch.</p>
      <div class="fetch-bar"><div class="fetch-zone" style="left:${zoneL}%;width:${zoneW}%"></div><div id="fMarker" class="fetch-marker"></div></div>
      <div class="btn-row"><button class="btn" data-close>Cancel</button><button id="fThrow" class="btn primary">Throw</button></div>`);
    const marker = document.getElementById("fMarker");
    function frame() { if (done) return; pos += dir * speed; if (pos >= 100) { pos = 100; dir = -1; } if (pos <= 0) { pos = 0; dir = 1; } marker.style.left = `calc(${pos}% - ${pos * 0.28}px)`; raf = requestAnimationFrame(frame); }
    raf = requestAnimationFrame(frame);
    document.getElementById("fThrow").addEventListener("click", () => {
      if (done) return; done = true; cancelAnimationFrame(raf);
      const good = pos >= zoneL - 2 && pos <= zoneL + zoneW + 2;
      close();
      throwBall(good);
    });
  }
  function throwBall(good) {
    const ball = document.createElement("div"); ball.className = "fx-ball";
    const wrap = $("petWrap"); const start = parseFloat(wrap.style.left || "50");
    const target = start > 50 ? 18 : 82;
    ball.style.left = start + "%"; ball.style.top = "60%";
    $("fx").appendChild(ball);
    ball.animate([{ left: start + "%", top: "60%" }, { left: (start + target) / 2 + "%", top: "10%" }, { left: target + "%", top: "75%" }], { duration: 700, easing: "ease-in-out", fill: "forwards" });
    A.play("bounce");
    setTimeout(() => { wrap.style.transition = "left .7s ease-in-out"; wrap.style.left = target + "%"; }, 300);
    setTimeout(() => { ball.remove(); wrap.style.left = start + "%"; }, 1100);
    setTimeout(() => { wrap.style.transition = ""; busy = false; doActionFetch(good); }, 1800);
    busy = true;
  }
  function doActionFetch(good) {
    const res = G.act(state, "fetch", { good }, now());
    save(); handleEvents(res.events); say(res.msg);
    petAnim(good ? "act-hop" : "act-stumble", 1000);
    A.play("bounce"); if (good) setTimeout(voice, 300);
    if (res.points) fx("+" + Math.round(res.points), 1);
    fx(good ? "🎾" : "💫", 1);
    render();
  }

  // ---------- Buttons ----------
  function wireActionButtons() {
    document.querySelectorAll(".act").forEach(b => {
      const a = b.dataset.a;
      const holdable = ["eggShake", "eggWarm", "eggCold"].includes(a);
      if (!holdable) { b.addEventListener("click", () => doAction(a)); return; }
      let t0 = 0, raf = null;
      const bar = b.querySelector(".hold");
      const down = (e) => { e.preventDefault(); t0 = performance.now(); const tick = () => { const f = Math.min(1, (performance.now() - t0) / 900); bar.style.width = f * 100 + "%"; raf = requestAnimationFrame(tick); }; tick(); };
      const up = (e) => { if (!t0) return; e.preventDefault(); cancelAnimationFrame(raf); const long = performance.now() - t0 >= 900; t0 = 0; bar.style.width = "0"; doAction(a, a === "eggShake" ? { hard: long } : { long }); };
      b.addEventListener("pointerdown", down);
      b.addEventListener("pointerup", up);
      b.addEventListener("pointerleave", () => { if (t0) { cancelAnimationFrame(raf); t0 = 0; bar.style.width = "0"; } });
      b.addEventListener("contextmenu", e => e.preventDefault());
      b.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); doAction(a, {}); } });
    });
  }
  $("pet").addEventListener("click", () => { const s = state.pet.stage; if (s === "egg") doAction("eggPet"); else if (s !== "gone") doAction("pet"); });
  $("pet").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("pet").click(); } });

  $("btnSound").addEventListener("click", () => {
    state.sound.on = !state.sound.on; A.set(state.sound); save(); render();
    if (state.sound.on) { A.play("sparkle"); toast("Sound on"); } else toast("Sound off");
  });
  $("btnBook").addEventListener("click", openBook);
  $("btnSettings").addEventListener("click", openSettings);
  $("overlay").addEventListener("click", (e) => { if (e.target === $("overlay")) { const c = $("overlayBox").querySelector("[data-close]"); if (c && !$("overlayBox").querySelector("#yesEgg")) c.click(); } });

  function openBook() {
    const have = state.collection;
    const n = Object.keys(have).length;
    let html = `<h2>Sanctuary keeper's book</h2><p>Every creature you have helped find its way. <span class="book-count">${n} of 39</span> collected.</p>`;
    for (const fam of ["fire", "ice", "spark"]) {
      html += `<h3 class="fam-head">${P.FAMILY_NAME[fam]} family</h3><div class="cards">`;
      const rookie = P.ROOKIE_OF[fam];
      const ids = [rookie, ...P.PETS[rookie].children, ...P.PETS[rookie].children.flatMap(c => P.PETS[c].children)];
      ids.forEach((id, i) => {
        if (i === 0) html += `<div class="stage-label">★ Rookie</div>`;
        if (i === 1) html += `<div class="stage-label">★★ Champions</div>`;
        if (i === 4) html += `<div class="stage-label">★★★ Ultimates</div>`;
        const info = P.PETS[id];
        const got = have[id];
        const cls = `card ${fam}${got ? "" : " locked"}${i === 0 ? " rookie-card" : ""}`;
        if (got) {
          const d = new Date(got).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
          html += `<button class="${cls}" data-id="${id}">${P.petSVG(id)}<span class="c-name">${id}</span><span class="c-meta">First met ${d}</span></button>`;
        } else {
          html += `<button class="${cls}" data-id="${id}">${P.petSVG(id)}<span class="lock">🔒</span><span class="c-name">???</span><span class="c-meta">${stars(info.stage)}</span></button>`;
        }
      });
      html += `</div>`;
    }
    html += `<div class="btn-row"><button class="btn primary" data-close>Close</button></div>`;
    openOverlay(html);
    $("overlayBox").querySelectorAll(".card").forEach(c => c.addEventListener("click", () => {
      const id = c.dataset.id; const info = P.PETS[id];
      if (have[id]) toast(`${id}: ${info.desc}.`, 3500); else toast("Hint: " + P.hintFor(id) + ".", 3500);
    }));
  }

  function openSettings() {
    const s = state.sound;
    openOverlay(`<h2>Settings</h2>
      <div class="set-row"><span>Sound</span><button id="sOn" class="btn">${s.on ? "On 🔊" : "Off 🔇"}</button></div>
      <div class="set-row"><label for="sMusic">Music volume</label><input id="sMusic" type="range" min="0" max="1" step="0.05" value="${s.music}"></div>
      <div class="set-row"><label for="sSfx">Effects volume</label><input id="sSfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}"></div>
      <div class="set-row"><span>Start again with a new egg</span><button id="sEgg" class="btn">New egg</button></div>
      <div class="set-row"><span>Test tools (skip time, hatch now)</span><button id="sTest" class="btn">${DEBUG ? "On" : "Off"}</button></div>
      <p style="font-size:.85rem;color:#8a6a5a">Skylar's Wonder Creatures is free, with no ads. Your game is saved on this device only. All creatures, pictures, music and sounds are original.</p>
      <div class="btn-row"><button class="btn primary" data-close>Done</button></div>`);
    document.getElementById("sOn").addEventListener("click", (e) => { s.on = !s.on; A.set(s); save(); e.target.textContent = s.on ? "On 🔊" : "Off 🔇"; if (s.on) A.play("sparkle"); render(); });
    document.getElementById("sMusic").addEventListener("input", (e) => { s.music = +e.target.value; A.set(s); save(); });
    document.getElementById("sSfx").addEventListener("input", (e) => { s.sfx = +e.target.value; A.set(s); save(); A.play("pop"); });
    document.getElementById("sTest").addEventListener("click", (e) => {
      DEBUG = !DEBUG; store.set("swc-test-mode", DEBUG ? "1" : "0"); e.target.textContent = DEBUG ? "On" : "Off";
      if (!DEBUG) $("debug").classList.add("hidden");
      render(); toast(DEBUG ? "Test tools are under the buttons." : "Test tools hidden.");
    });
    document.getElementById("sEgg").addEventListener("click", () => { $("overlay").classList.add("hidden"); overlayOpen = false; confirmNewEgg(); });
  }

  function intro() {
    openOverlay(`${SKYLAR_SVG}
      <h2 style="margin-top:10px">Welcome to the sanctuary</h2>
      <p>This is Skylar, a young keeper at a quiet sanctuary where lost eggs are brought to be cared for.</p>
      <p>Each egg holds a creature that hasn't found its true form yet. The care you give helps it grow into who it's meant to be.</p>
      <p><b>A lost egg has just arrived.</b> "${state.pet.note}"</p>
      <div class="btn-row"><button class="btn primary" data-close>Meet the egg</button></div>`, () => { state.introSeen = true; save(); });
  }

  // ---------- Wandering ----------
  function wander() {
    const p = state.pet; const wrap = $("petWrap");
    if (p.stage === "egg" || p.stage === "gone" || p.asleep || busy) { if (p.stage === "egg") wrap.style.left = "50%"; return; }
    const cur = parseFloat(wrap.style.left || "50");
    const next = 25 + Math.random() * 50;
    $("pet").classList.toggle("flip", next < cur);
    wrap.style.left = next + "%";
  }

  // ---------- Debug tools (open the game with ?debug=1) ----------
  function renderDebug() {
    const box = $("debug"); box.classList.remove("hidden");
    if (!box.dataset.built) {
      box.dataset.built = "1";
      const btns = [["+10 min", () => skip(10 * G.MIN)], ["+1 h", () => skip(G.HOUR)], ["+6 h", () => skip(6 * G.HOUR)], ["+24 h", () => skip(24 * G.HOUR)],
        ["Hatch now", () => { if (state.pet.stage === "egg") { state.pet.eggStart = now() - G.CFG.EGG_MS; tickNow(); } }],
        ["+50 growth", () => { state.pet.growth += 50; const r = G.act(state, "pet", {}, now()); handleEvents(r.events); save(); render(); }],
        ["Catch cold", () => { if (state.pet.stage !== "egg") { state.pet.sick = { kind: "cold", since: now(), medicated: false }; save(); render(); } }],
        ["Unlock all cards", () => { P.ORDER.forEach(id => { if (!state.collection[id]) state.collection[id] = new Date(now()).toISOString(); }); save(); }],
        ["Reset all", (e) => {
          const b = e.currentTarget;
          if (b.dataset.armed !== "1") { b.dataset.armed = "1"; b.textContent = "Tap again to wipe"; setTimeout(() => { b.dataset.armed = ""; b.textContent = "Reset all"; }, 4000); return; }
          store.del(SAVE_KEY); store.del("swc-debug-offset"); timeOffset = 0;
          state = G.newGame(now()); save(); b.dataset.armed = ""; b.textContent = "Reset all"; render(); toast("Save wiped. A fresh egg is here.");
        }]];
      for (const [t, f] of btns) { const b = document.createElement("button"); b.textContent = t; b.addEventListener("click", f); box.appendChild(b); }
      const info = document.createElement("div"); info.className = "dbg-info"; info.id = "dbgInfo"; box.appendChild(info);
    }
    const p = state.pet;
    $("dbgInfo").textContent = `stage=${p.stage} id=${p.id} growth=${Math.round(p.growth)} egg=${JSON.stringify(p.eggScores)}\nstyle=${JSON.stringify(p.style)} champ=${JSON.stringify(p.champ)}\nmeters=${JSON.stringify(Object.fromEntries(Object.entries(p.meters).map(([k, v]) => [k, Math.round(v)])))} poops=${p.poops.length} sick=${p.sick ? p.sick.kind : "no"} asleep=${p.asleep}\nult scores=${JSON.stringify(G.ultScores(p))} cards=${Object.keys(state.collection).length}`;
  }
  function skip(ms) { timeOffset += ms; store.set("swc-debug-offset", String(timeOffset)); tickNow(true); }

  // ---------- Main loop ----------
  function tickNow(showAway) {
    const before = state.lastTick;
    const evs = G.tick(state, now());
    save();
    if (showAway && now() - before > 10 * G.MIN) awaySummary(evs, now() - before);
    handleEvents(evs);
    render();
  }
  function awaySummary(evs, gap) {
    if (state.pet.stage === "egg") return;
    const bits = [];
    if (evs.some(e => e.type === "poop")) bits.push("made a mess");
    if (evs.some(e => e.type === "sick")) bits.push("got sick");
    if (evs.some(e => e.type === "asleep")) bits.push("fell asleep");
    const hrs = gap / G.HOUR;
    const away = hrs >= 1 ? `${Math.floor(hrs)} h` : `${Math.round(gap / G.MIN)} min`;
    if (state.pet.id && state.pet.stage !== "gone") say(`Welcome back! You were away ${away}.` + (bits.length ? ` While you were gone, ${state.pet.id} ${bits.join(", ")}.` : ` ${state.pet.id} is glad to see you.`));
  }

  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") tickNow(true); else save(); });
  window.addEventListener("pagehide", save);

  // Start
  buildMeters();
  A.set(state.sound);
  const awayGap = now() - (state.lastTick || now());
  const startEvents = G.tick(state, now());
  save();
  render();
  idleLine();
  if (!state.introSeen) intro();
  if (awayGap > 10 * G.MIN) awaySummary(startEvents, awayGap);
  handleEvents(startEvents);
  // browsers only allow sound after a tap, so sound starts off
  if (state.sound.on) document.addEventListener("pointerdown", function once() { A.set(state.sound); document.removeEventListener("pointerdown", once); });

  setInterval(() => {
    const evs = G.tick(state, now());
    if (evs.length) { save(); handleEvents(evs); }
    if (state.pet.sick && !state.pet.asleep && Math.random() < 0.08) { A.play("sneeze"); petAnim("act-sneeze", 600); }
    render();
  }, 1000);
  setInterval(save, 10000);
  setInterval(wander, 5000);
  window.SWC_STATE = () => state;
})();
