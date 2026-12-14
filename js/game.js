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

  const NEST_SVG = `<svg viewBox="0 0 400 328" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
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
    </svg>`;
  // ---------- Scenes: each family has its own look at each stage ----------
  const PAL = {
    fire: { sky1: "#FFC79A", sky2: "#FFF0D8", sun: "#FF9A4D", cloud: "#FFE9D6", hill1: "#E7D58A", hill2: "#D5C374", ground: "#C9B868",
      water: "#9ADDE8", flowers: ["#FF6B4A", "#FFB000", "#FF8FA0", "#FFD27A"], leaf1: "#F0964A", leaf2: "#F6B65E", far: "#E9A46A", trunk: "#8B5A3C",
      ult1: "#FF9E7A", ult2: "#FFE2B0", isle: "#E7C66A" },
    ice: { sky1: "#BFE3FF", sky2: "#F2FAFF", sun: "#FFFFFF", cloud: "#FFFFFF", hill1: "#F4FAFF", hill2: "#E1F0FA", ground: "#EAF5FD",
      water: "#CFEFFF", flowers: ["#A9DBF7", "#C9B8FF", "#FFFFFF", "#8FC8F0"], leaf1: "#6FAFC0", leaf2: "#8FC4D2", far: "#BCD9E6", trunk: "#7A6A6A",
      ult1: "#9CC2FF", ult2: "#EAF4FF", isle: "#F0F8FF" },
    spark: { sky1: "#D9C9FF", sky2: "#FFF6C8", sun: "#FFE45C", cloud: "#E7DEFF", hill1: "#DDEB8C", hill2: "#C9DC72", ground: "#C4D66A",
      water: "#B9A8FF", flowers: ["#FFE45C", "#B79CFF", "#FFFFFF", "#FFB0E0"], leaf1: "#A6D35E", leaf2: "#C3E06E", far: "#B7A6E8", trunk: "#7E5A4A",
      ult1: "#7D6BE0", ult2: "#FFE9A8", isle: "#D8EA86" }
  };
  const SVG_OPEN = `<svg viewBox="0 0 400 328" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">`;
  function flowers(c, spots) {
    return spots.map(([x, y], i) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 20}" stroke="#4f9a4a" stroke-width="3"/><circle cx="${x}" cy="${y - 24}" r="7" fill="${c[i % c.length]}"/><circle cx="${x}" cy="${y - 24}" r="2.6" fill="#FFE07A"/>`).join("");
  }
  function landmark(fam) {
    if (fam === "fire") return `<path d="M250 200 L292 128 Q300 118 308 128 L350 200Z" fill="#C98A62"/><path d="M286 138 Q300 128 314 138 L306 150 Q300 144 294 150Z" fill="#FF7A3D"/>
      <g class="smoke" fill="#fff" opacity=".7"><circle cx="300" cy="112" r="9"/><circle cx="308" cy="98" r="7"/><circle cx="300" cy="86" r="5"/></g>`;
    if (fam === "ice") return `<path d="M200 200 L262 108 L320 200Z" fill="#CFE6F5"/><path d="M262 108 L246 132 L256 128 L262 138 L270 128 L280 134Z" fill="#fff"/>
      <path d="M290 200 L336 132 L384 200Z" fill="#DCEFFA"/><path d="M336 132 L324 150 L336 146 L346 152Z" fill="#fff"/>`;
    return `<g class="storm"><ellipse cx="290" cy="70" rx="56" ry="20" fill="#B9A6E6"/><ellipse cx="260" cy="62" rx="30" ry="16" fill="#C9B8F0"/><ellipse cx="318" cy="60" rx="28" ry="15" fill="#C9B8F0"/>
      <path class="bolt" d="M290 86 L280 108 L292 108 L284 130 L304 100 L292 100 L300 86Z" fill="#FFE45C" stroke="#E0A800" stroke-width="1"/></g>`;
  }
  function pond(fam, c) {
    if (fam === "fire") return `<ellipse cx="320" cy="292" rx="70" ry="18" fill="${c.water}" stroke="#7cbfc9" stroke-width="3"/><g class="steam" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"><path d="M300 278 q6 -8 0 -16"/><path d="M322 280 q6 -8 0 -16"/><path d="M344 278 q6 -8 0 -16"/></g>`;
    if (fam === "ice") return `<ellipse cx="320" cy="292" rx="70" ry="18" fill="${c.water}" stroke="#9cc9e3" stroke-width="3"/><path d="M290 290 l14 -4 l10 6 l16 -5 M318 292 l6 8" stroke="#fff" stroke-width="2" fill="none"/>`;
    return `<ellipse cx="320" cy="292" rx="70" ry="18" fill="${c.water}" stroke="#8f7ae0" stroke-width="3"/><g fill="#FFE45C"><circle cx="300" cy="290" r="2"/><circle cx="330" cy="295" r="1.6"/><circle cx="350" cy="288" r="2"/></g>`;
  }
  function tree(fam, x, y, c, big) {
    const k = big ? 1.15 : 1;
    if (fam === "ice") return `<rect x="${x - 8}" y="${y}" width="16" height="${60 * k}" fill="${c.trunk}"/>` +
      [0, 1, 2].map(i => `<path d="M${x - (52 - i * 12) * k} ${y + 20 - i * 34 * k} L${x} ${y - 30 - i * 34 * k} L${x + (52 - i * 12) * k} ${y + 20 - i * 34 * k}Z" fill="${i % 2 ? c.leaf2 : c.leaf1}"/><path d="M${x - 14 * k} ${y - 18 - i * 34 * k} L${x} ${y - 30 - i * 34 * k} L${x + 14 * k} ${y - 18 - i * 34 * k}Z" fill="#fff"/>`).join("");
    const fruit = fam === "spark" ? `<g class="glowfruit" fill="#FFE45C"><circle cx="${x - 20}" cy="${y - 30}" r="5"/><circle cx="${x + 18}" cy="${y - 50}" r="4"/><circle cx="${x + 26}" cy="${y - 14}" r="4.5"/></g>`
      : `<g fill="#FFD27A" opacity=".9"><ellipse cx="${x - 22}" cy="${y - 20}" rx="5" ry="3" transform="rotate(30 ${x - 22} ${y - 20})"/><ellipse cx="${x + 20}" cy="${y - 46}" rx="5" ry="3"/></g>`;
    return `<rect x="${x - 11}" y="${y - 10}" width="22" height="${130 * k}" fill="${c.trunk}"/><circle cx="${x}" cy="${y - 20}" r="${46 * k}" fill="${c.leaf1}"/><circle cx="${x - 22}" cy="${y + 4}" r="${28 * k}" fill="${c.leaf1}"/><circle cx="${x + 26}" cy="${y + 2}" r="${30 * k}" fill="${c.leaf2}"/>${fruit}`;
  }
  function islandThing(fam) {
    if (fam === "fire") return `<rect x="194" y="186" width="12" height="34" rx="4" fill="#8B5A3C"/><path class="torch" d="M200 160 Q214 176 206 190 Q200 196 194 190 Q186 176 200 160Z" fill="#FF7A3D"/><path d="M200 172 Q206 182 202 190 Q200 192 198 190 Q194 182 200 172Z" fill="#FFD27A"/>`;
    if (fam === "ice") return `<g fill="#CFEFFF" stroke="#8fc0e0" stroke-width="1.5"><path d="M176 222 L184 170 L192 222Z"/><path d="M196 222 L206 150 L216 222Z"/><path d="M220 222 L226 182 L232 222Z"/></g><path d="M202 160 L206 150 L208 168Z" fill="#fff"/>`;
    return `<rect x="197" y="170" width="6" height="52" fill="#8a7a9a"/><circle class="orb" cx="200" cy="164" r="11" fill="#FFE45C" stroke="#E0A800" stroke-width="2"/><path d="M194 160 l6 6 l-2 -6 l6 4" stroke="#fff" stroke-width="1.5" fill="none"/>`;
  }
  function sceneSVG(stage, fam) {
    if (stage === "egg" || stage === "gone" || !fam) return NEST_SVG;
    const c = PAL[fam];
    const grad = `<defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${stage === "ult" ? c.ult1 : c.sky1}"/><stop offset="1" stop-color="${stage === "ult" ? c.ult2 : c.sky2}"/></linearGradient></defs><rect width="400" height="328" fill="url(#sg)"/>`;
    if (stage === "rookie") return SVG_OPEN + grad +
      `<circle cx="70" cy="56" r="28" fill="${c.sun}"/><circle cx="70" cy="56" r="40" fill="${c.sun}" opacity=".3"/>
      <g fill="${c.cloud}"><ellipse cx="150" cy="60" rx="38" ry="14"/><ellipse cx="178" cy="52" rx="26" ry="14"/></g>` + landmark(fam) +
      `<path d="M0 200 Q100 170 200 196 T400 186 V328 H0Z" fill="${c.hill1}"/><path d="M0 236 Q120 214 240 236 T400 230 V328 H0Z" fill="${c.hill2}"/>` +
      pond(fam, c) + flowers(c.flowers, [[40, 250], [70, 270], [150, 236], [360, 244], [110, 290]]) + `</svg>`;
    if (stage === "champ") return SVG_OPEN + grad +
      `<g fill="${c.far}" opacity=".6"><path d="M120 210 L160 110 L200 210Z"/><path d="M200 210 L236 130 L272 210Z"/><path d="M250 210 L290 100 L330 210Z"/></g>
      <path d="M0 222 Q200 202 400 224 V328 H0Z" fill="${c.ground}"/>` + tree(fam, 52, 116, c, false) + tree(fam, 346, 104, c, true) +
      `<path d="M150 328 Q190 280 170 250 Q220 236 260 222 L290 222 Q250 250 230 270 Q210 300 230 328Z" fill="${c.water}" stroke="#ffffff" stroke-opacity=".6" stroke-width="2"/>` +
      flowers(c.flowers, [[110, 300], [300, 300], [130, 262]]) + `</svg>`;
    return SVG_OPEN + grad +
      `<g fill="#fff"><circle cx="60" cy="40" r="2"/><circle cx="140" cy="24" r="1.5"/><circle cx="300" cy="30" r="2"/><circle cx="360" cy="70" r="1.5"/><circle cx="220" cy="50" r="1.5"/></g>
      <g fill="${c.cloud}" opacity=".95"><ellipse cx="60" cy="300" rx="80" ry="26"/><ellipse cx="340" cy="306" rx="90" ry="28"/><ellipse cx="200" cy="320" rx="120" ry="22"/><ellipse cx="330" cy="120" rx="40" ry="12"/><ellipse cx="70" cy="140" rx="34" ry="10"/></g>
      <path d="M70 226 Q200 206 330 226 L300 260 Q250 300 200 304 Q150 300 100 260Z" fill="#B48A66"/>
      <path d="M70 226 Q200 206 330 226 Q200 244 70 226Z" fill="${c.isle}"/><path d="M190 300 L200 324 L210 300Z" fill="#B48A66"/>` + islandThing(fam) +
      `<g fill="#FFE07A"><path d="M110 210 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3z"/><path d="M290 200 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2z"/></g></svg>`;
  }
  // Drifting embers, falling snow or twinkling sparks over the scene
  function weather(fam) {
    const box = $("weather"); box.innerHTML = ""; box.className = "weather" + (fam ? " " + fam : "");
    if (!fam) return;
    const sym = { fire: "", ice: "", spark: "" }[fam];
    for (let i = 0; i < 12; i++) {
      const d = document.createElement("i");
      d.style.left = (Math.random() * 100) + "%"; d.style.animationDelay = (-Math.random() * 6) + "s";
      d.style.animationDuration = (4 + Math.random() * 4) + "s"; d.textContent = sym;
      if (fam === "spark") d.style.top = (Math.random() * 70) + "%";
      box.appendChild(d);
    }
  }
  const POOP_SVG = `<svg viewBox="0 0 40 40" overflow="visible" xmlns="http://www.w3.org/2000/svg"><path class="stink" d="M14 8 q4 -4 0 -8 M22 8 q4 -4 0 -8" stroke="#9a8a5a" stroke-width="2" fill="none"/><path d="M8 36 Q4 36 6 30 Q8 26 12 26 Q10 20 16 19 Q16 13 22 14 Q28 15 26 21 Q32 22 30 28 Q36 30 32 36Z" fill="#9B6B43" stroke="#6b4a3a" stroke-width="1.5"/><circle cx="16" cy="28" r="1.5" fill="#3a2a2a"/><circle cx="23" cy="28" r="1.5" fill="#3a2a2a"/>
    ${[["fa", 16], ["fb", 12], ["fc", 19]].map(([k, r]) => `<g class="fly ${k}"><g transform="translate(${20 + r} 20)"><ellipse rx="2.3" ry="1.7" fill="#2a2a30"/><ellipse class="fw" cx="-1" cy="-2" rx="1.8" ry="1.1" fill="#e8f6ff" opacity=".85"/><ellipse class="fw" cx="1.2" cy="-2" rx="1.8" ry="1.1" fill="#e8f6ff" opacity=".85"/></g></g>`).join("")}</svg>`;
  // ---------- Building the screen ----------
  const METER_INFO = { hunger: ["🍽️", "Food"], happy: ["💛", "Happy"], hygiene: ["🧼", "Clean"], energy: ["⚡", "Energy"] };
  // Five main buttons. Feed, Play and Clean open a small menu of choices.
  const GROUPS = [
    { g: "feed", icon: "🍽️", label: "Feed", choices: [["feedBerry", "🍓", "Sweet berry", "A tasty treat"], ["feedMeat", "🍖", "Hearty meat", "A big, filling meal"]] },
    { g: "play", icon: "🧸", label: "Play", choices: [["play", "🧸", "Play", "Run around together"], ["fetch", "🎾", "Fetch", "Throw the ball"], ["pet", "✋", "Pet", "Gentle cuddles"]] },
    { g: "clean", icon: "🧼", label: "Clean", choices: [["groom", "✨", "Groom", "Brush it until it shines"], ["shower", "🚿", "Shower", "A full wash"], ["clean", "🧹", "Clean up", "Tidy up the mess"]] },
    { g: "sleep", icon: "🌙", label: "Sleep", single: "sleep" },
    { g: "medicine", icon: "💊", label: "Medicine", single: "medicine" }
  ];
  const VERSION = "1.3.0";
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
      if (key === "egg") {
        for (const [a, icon, label] of ACTIONS_EGG) {
          const b = document.createElement("button");
          b.className = "act"; b.dataset.a = a;
          b.innerHTML = `<span class="a-icon">${icon}</span><span class="a-label">${label}</span><span class="hold"></span>`;
          box.appendChild(b);
        }
        box.insertAdjacentHTML("beforeend", `<p class="hint">Tap for a quick go. Press and hold Shake or a bath for a hard shake or a long bath.</p>`);
      } else {
        for (const gr of GROUPS) {
          const b = document.createElement("button");
          b.className = "act main"; b.dataset.g = gr.g; if (gr.single) b.dataset.a = gr.single;
          b.innerHTML = `<span class="a-icon">${gr.icon}</span><span class="a-label">${gr.label}</span>`;
          box.appendChild(b);
        }
      }
    }
    wireActionButtons();
  }

  function renderPet() {
    const p = state.pet;
    const fam = p.stage === "egg" || p.stage === "gone" ? null : P.PETS[p.id].family;
    const key = p.stage + ":" + (p.id || "") + ":" + (p.stage === "egg" ? (eggNear() ? "c" : "n") : "");
    const el = $("pet");
    if (key !== renderedKey) {
      renderedKey = key;
      if (p.stage === "egg") el.innerHTML = P.eggSVG(eggNear());
      else if (p.stage === "gone") el.innerHTML = "";
      else el.innerHTML = P.petSVG(p.id);
      $("sceneBg").innerHTML = sceneSVG(p.stage, fam);
      weather(fam);
      A.setScene(fam ? fam + "-" + p.stage : "nest");
      const tr = P.traitsFor(p.id);
      $("petWrap").style.setProperty("--move", (2.4 / tr.speed).toFixed(2) + "s");
      $("pet").style.setProperty("--bob", (2.2 / Math.sqrt(tr.jump)).toFixed(2) + "s");
      // pet size grows with each stage
      $("petWrap").style.width = { egg: "34%", rookie: "40%", champ: "50%", ult: "62%", gone: "40%" }[p.stage];
    }
    el.classList.toggle("egg", p.stage === "egg");
    el.classList.toggle("near", p.stage === "egg" && eggNear());
    el.classList.toggle("sleeping", !!p.asleep);
    el.classList.toggle("sick", !!p.sick);
    $("petWrap").classList.toggle("sick", !!p.sick);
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
      $("sickBadge").classList.add("hidden"); $("traitRow").classList.add("hidden");
      const left = Math.max(0, Math.ceil((G.CFG.EGG_MS - (now() - p.eggStart)) / 1000));
      $("eggInfo").classList.remove("hidden");
      $("eggInfo").textContent = `"${p.note}" Hatching in about ${left} s`;
      return;
    }
    $("eggInfo").classList.add("hidden");
    if (p.stage === "gone") {
      $("petName").textContent = "The nest is empty";
      $("petStage").textContent = "";
      $("growthRow").classList.add("hidden"); $("meters").classList.add("hidden"); $("sickBadge").classList.add("hidden"); $("traitRow").classList.add("hidden");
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
    document.querySelectorAll(".act, .choice").forEach(b => {
      b.classList.toggle("need", needs(b.dataset.g || b.dataset.a));
      if (b.dataset.g === "sleep") { b.querySelector(".a-icon").textContent = p.asleep ? "☀️" : "🌙"; b.querySelector(".a-label").textContent = p.asleep ? "Wake" : "Sleep"; }
    });
    // habits (from champion on)
    const tr = P.traitsFor(p.id);
    $("traitRow").innerHTML = tr.labels.map(l => `<span class="trait">${l}</span>`).join("");
    $("traitRow").classList.toggle("hidden", !tr.labels.length);
    // thought bubble
    let need = "";
    if (p.sick) need = "🤒"; else if (p.asleep) need = "";
    else if (p.meters.hunger < 25) need = "🍽️"; else if (p.meters.hygiene < 25 || p.poops.length) need = "🧼";
    else if (p.meters.energy < 25) need = "😴"; else if (p.meters.happy < 25) need = "💔";
    $("bubble").textContent = need; $("bubble").classList.toggle("hidden", !need);
  }

  function needs(k) {
    const p = state.pet; if (p.stage === "egg" || p.stage === "gone") return false;
    const m = p.meters;
    switch (k) {
      case "feed": case "feedBerry": case "feedMeat": return m.hunger < 30;
      case "play": case "fetch": return m.happy < 30;
      case "clean": return p.poops.length > 0 || m.hygiene < 30;
      case "shower": case "groom": return m.hygiene < 30;
      case "sleep": return m.energy < 30 && !p.asleep;
      case "medicine": return !!p.sick;
      default: return false;
    }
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
    else if (p.stage === "ult") t = `${p.id} has found its true form. It can stay with you as long as you like. You can start a new egg from ⚙️ Settings.`;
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

  function openOverlay(html, onClose, cls) {
    overlayOpen = true;
    closeChoices();
    $("overlayBox").className = "overlay-box" + (cls ? " " + cls : "");
    $("overlay").className = "overlay" + (cls ? " ov-" + cls : "");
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

  // A slow build-up: glow, shaking, flickering between old and new shapes, then a flash and the reveal
  function evolveScene(from, to) {
    const info = P.PETS[to];
    const tr = P.traitsFor(to);
    A.duck(true); A.play("evoBuild");
    let done = false; const timers = [];
    const close = openOverlay(`<div id="evoBox" class="evo-show phase1"><div class="rays"></div><div class="evo-glow"></div>
        <div class="evo-old">${P.petSVG(from)}</div><div class="evo-new">${P.petSVG(to)}</div><div id="evoSparks" class="evo-sparks"></div></div>
      <div id="evoBanner" class="evo-banner">What's happening to ${from}?!</div>
      <p id="evoText" class="evo-text"></p>
      <div class="btn-row"><button id="evoSkip" class="btn small">Skip</button><button id="evoBtn" class="btn primary hidden" data-close>Wonderful!</button></div>`, () => { done = true; timers.forEach(clearTimeout); A.duck(false); }, "evo");
    const box = document.getElementById("evoBox");
    const at = (ms, f) => timers.push(setTimeout(() => { if (!done) f(); }, ms));
    at(1800, () => { box.className = "evo-show phase2"; document.getElementById("evoBanner").textContent = `${from} is evolving…`; });
    at(3600, () => { box.className = "evo-show phase3"; });
    at(5200, reveal);
    function reveal() {
      if (box.classList.contains("phase4")) return;
      timers.forEach(clearTimeout);
      box.className = "evo-show phase4";
      flashBox(); A.play("evoReveal");
      const sp = document.getElementById("evoSparks");
      for (let i = 0; i < 14; i++) { const e = document.createElement("i"); const ang = i / 14 * Math.PI * 2; e.style.setProperty("--dx", Math.cos(ang) * 120 + "px"); e.style.setProperty("--dy", Math.sin(ang) * 100 + "px"); e.textContent = i % 2 ? "✨" : "⭐"; sp.appendChild(e); }
      document.getElementById("evoBanner").textContent = `${from} evolved into ${to}!`;
      document.getElementById("evoText").innerHTML = `${stars(info.stage)} ${stageName(info.stage)}. ${info.desc}.` + (info.stage === "ult" ? " It has found its true form!" : "") +
        (tr.labels.length ? `<br><span class="evo-habits">Its habits: ${tr.labels.join(" · ")}</span>` : "");
      document.getElementById("evoSkip").classList.add("hidden");
      document.getElementById("evoBtn").classList.remove("hidden");
      setTimeout(voice, 600);
    }
    document.getElementById("evoSkip").addEventListener("click", reveal);
  }
  function flashBox() { const f = document.createElement("div"); f.className = "fx-flash big"; $("overlayBox").appendChild(f); setTimeout(() => f.remove(), 1300); }

  function cardFlip(id) {
    const info = P.PETS[id];
    const count = Object.keys(state.collection).length;
    openOverlay(`<h2 style="text-align:center">New collector's card!</h2>
      <div id="flipCard" class="flip-card"><div class="flip-inner">
        <div class="flip-face flip-back">Keeper's<br>book</div>
        <div class="flip-face flip-front">${P.petSVG(id)}<div class="c-name" style="font-weight:800">${id}</div><div class="c-meta">${stars(info.stage)} ${stageName(info.stage)}</div></div>
      </div></div>
      <p style="text-align:center">${count} of 39 collected</p>
      <div class="btn-row"><button id="addBook" class="btn primary">Add to book</button></div>`);
    setTimeout(() => { const c = document.getElementById("flipCard"); if (c) { c.classList.add("flipped"); A.play("cardflip"); } }, 500);
    document.getElementById("addBook").addEventListener("click", () => {
      // the book opens straight away, so the card can fly into its place
      overlayOpen = false; openBook(id);
    });
  }

  function goodbye(id) {
    A.play("goodbye");
    openOverlay(`<h2>A little note</h2>
      <p>"Thank you for looking after me. I waited a long time, so I've gone off to find my own way. I'll always remember you."</p>
      <p style="text-align:right">— ${id}</p>
      <p style="font-size:.9rem">${id}'s card stays in your keeper's book. A new lost egg has arrived at the sanctuary.</p>
      <div class="btn-row"><button class="btn primary" data-close>Welcome the new egg</button></div>`, () => {
      beginNewEgg();
    });
  }

  function beginNewEgg() {
    G.startNewEgg(state, now()); save(); renderedKey = ""; actionsKey = "";
    overlayQueue.push(() => storyIntro(() => say("A new lost egg! " + state.pet.note)));
  }
  function confirmNewEgg() {
    if (state.pet.stage === "gone") { beginNewEgg(); render(); if (!overlayOpen) nextOverlay(); return; }
    const p = state.pet;
    const what = p.stage === "egg" ? "this egg" : p.id;
    const close = openOverlay(`<h2>Start a new egg?</h2>
      <p>${p.stage === "ult" ? `${p.id} will go to live happily in the sanctuary's sky meadow.` : `You'll say goodbye to ${what}.`} Your keeper's book and all its cards are kept.</p>
      <div class="btn-row"><button class="btn" data-close>Not now</button><button id="yesEgg" class="btn primary">Start a new egg</button></div>`);
    document.getElementById("yesEgg").addEventListener("click", () => { beginNewEgg(); close(); });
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
  function openChoices(g) {
    const gr = GROUPS.find(x => x.g === g); if (!gr) return;
    const sheet = $("choices");
    sheet.innerHTML = `<div class="ch-head"><span>${gr.icon} ${gr.label}</span><button class="ch-x" aria-label="Close">✕</button></div><div class="ch-list">` +
      gr.choices.map(([a, icon, label, hint]) => `<button class="choice" data-a="${a}"><span class="a-icon">${icon}</span><span class="ch-text"><b>${label}</b><small>${hint}</small></span></button>`).join("") + `</div>`;
    $("choiceBack").classList.remove("hidden"); sheet.classList.remove("hidden");
    sheet.querySelector(".ch-x").addEventListener("click", closeChoices);
    sheet.querySelectorAll(".choice").forEach(b => b.addEventListener("click", () => { closeChoices(); doAction(b.dataset.a); }));
    A.play("tap"); renderStatus();
  }
  function closeChoices() { const c = $("choices"); if (c) { c.classList.add("hidden"); $("choiceBack").classList.add("hidden"); } }
  $("choiceBack").addEventListener("click", closeChoices);

  function wireActionButtons() {
    document.querySelectorAll(".act").forEach(b => {
      if (b.dataset.g && !b.dataset.a) { b.addEventListener("click", () => openChoices(b.dataset.g)); return; }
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
    state.sound.on = !state.sound.on; state.soundChosen = true; A.set(state.sound); save(); render();
    if (state.sound.on) { A.play("sparkle"); toast("Sound on"); } else toast("Sound off");
  });
  $("btnBook").addEventListener("click", openBook);
  $("btnSettings").addEventListener("click", openSettings);
  $("overlay").addEventListener("click", (e) => { if (e.target === $("overlay")) { const c = $("overlayBox").querySelector("[data-close]"); if (c && !$("overlayBox").querySelector("#yesEgg")) c.click(); } });

  function openBook(focus) {
    const have = state.collection;
    const n = Object.keys(have).length;
    if (typeof focus !== "string") focus = null;
    let html = `<h2>Sanctuary keeper's book</h2>` + (focus
      ? `<p class="placed">New card placed: <b>${focus}</b>, ${P.FAMILY_NAME[P.PETS[focus].family]} family, ${{ rookie: "Rookie", champ: "Champions", ult: "Ultimates" }[P.PETS[focus].stage]} row. <span class="book-count">${n} of 39</span></p>`
      : `<p>Every creature you have helped find its way. <span class="book-count">${n} of 39</span> collected.</p>`);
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
    html += `<div class="btn-row"><button class="btn primary" data-close>${focus ? "Lovely!" : "Close"}</button></div>`;
    openOverlay(html);
    if (focus) {
      const card = $("overlayBox").querySelector(`.card[data-id="${CSS.escape(focus)}"]`);
      if (card) {
        card.classList.add("arrive");
        setTimeout(() => { try { card.scrollIntoView({ block: "center", behavior: "smooth" }); } catch (e) { card.scrollIntoView(); } }, 50);
        setTimeout(() => {
          A.play("whoosh");
          for (let i = 0; i < 10; i++) { const e = document.createElement("i"); e.className = "card-spark"; const ang = i / 10 * Math.PI * 2; e.style.setProperty("--dx", Math.cos(ang) * 70 + "px"); e.style.setProperty("--dy", Math.sin(ang) * 70 + "px"); e.textContent = "✨"; card.appendChild(e); }
        }, 700);
        setTimeout(() => A.play("sparkle"), 1100);
      }
    }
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
    document.getElementById("sOn").addEventListener("click", (e) => { s.on = !s.on; state.soundChosen = true; A.set(s); save(); e.target.textContent = s.on ? "On 🔊" : "Off 🔇"; if (s.on) A.play("sparkle"); render(); });
    document.getElementById("sMusic").addEventListener("input", (e) => { s.music = +e.target.value; A.set(s); save(); });
    document.getElementById("sSfx").addEventListener("input", (e) => { s.sfx = +e.target.value; A.set(s); save(); A.play("pop"); });
    document.getElementById("sTest").addEventListener("click", (e) => {
      DEBUG = !DEBUG; store.set("swc-test-mode", DEBUG ? "1" : "0"); e.target.textContent = DEBUG ? "On" : "Off";
      if (!DEBUG) $("debug").classList.add("hidden");
      render(); toast(DEBUG ? "Test tools are under the buttons." : "Test tools hidden.");
    });
    document.getElementById("sEgg").addEventListener("click", () => { $("overlay").classList.add("hidden"); overlayOpen = false; confirmNewEgg(); });
  }

  // ---------- Intro story (plays at the start and before each new egg) ----------
  // Skylar: original character, black hair in one tied-back ponytail.
  function girl(opts) {
    opts = opts || {};
    const egg = opts.egg ? `<g transform="translate(0 70) scale(.32)">${P.eggSVG(false).replace(/<\/?svg[^>]*>/g, "")}</g>` : "";
    const legs = opts.kneel ? `<rect x="-22" y="104" width="44" height="12" rx="6" fill="#4a3a5a"/>`
      : `<g class="legL"><rect x="-14" y="100" width="10" height="26" rx="5" fill="#4a3a5a"/><ellipse cx="-9" cy="127" rx="8" ry="4" fill="#7a4a3a"/></g><g class="legR"><rect x="4" y="100" width="10" height="26" rx="5" fill="#4a3a5a"/><ellipse cx="9" cy="127" rx="8" ry="4" fill="#7a4a3a"/></g>`;
    const arms = opts.egg ? `<path d="M-20 64 Q-26 80 -8 80" stroke="#FFE0C8" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M20 64 Q26 80 8 80" stroke="#FFE0C8" stroke-width="8" fill="none" stroke-linecap="round"/>`
      : `<g class="armL"><path d="M-20 62 Q-30 78 -26 92" stroke="#FFE0C8" stroke-width="8" fill="none" stroke-linecap="round"/></g><g class="armR"><path d="M20 62 Q30 78 26 92" stroke="#FFE0C8" stroke-width="8" fill="none" stroke-linecap="round"/></g>`;
    return `<g class="girl">
      ${legs}
      <g class="pony"><path d="M22 10 Q48 14 46 40 Q44 58 34 66 Q38 44 26 26Z" fill="#1E1A22"/><circle cx="25" cy="14" r="5" fill="#E8556A"/></g>
      <rect x="-22" y="56" width="44" height="50" rx="18" fill="#6CC070"/><path d="M-16 60 q16 12 32 0" stroke="#F2C230" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${arms}${egg}
      <circle cx="0" cy="28" r="30" fill="#FFE0C8" stroke="#8a6a5a" stroke-width="1.5"/>
      <path d="M-31 26 Q-32 -6 0 -4 Q30 -6 31 22 Q26 6 10 8 Q2 2 -4 10 Q-14 4 -22 12 Q-26 18 -31 26Z" fill="#1E1A22"/>
      <path d="M-4 10 Q-2 2 6 0" stroke="#3a3440" stroke-width="1.5" fill="none"/>
      <ellipse cx="-11" cy="31" rx="4" ry="5" fill="#2a2030"/><ellipse cx="11" cy="31" rx="4" ry="5" fill="#2a2030"/><circle cx="-9.5" cy="29" r="1.5" fill="#fff"/><circle cx="12.5" cy="29" r="1.5" fill="#fff"/>
      <ellipse cx="-19" cy="40" rx="5" ry="3" fill="#FF8FA0" opacity=".6"/><ellipse cx="19" cy="40" rx="5" ry="3" fill="#FF8FA0" opacity=".6"/>
      ${opts.wow ? `<ellipse cx="0" cy="45" rx="4" ry="5" fill="#8a3a3a"/>` : `<path d="M-6 44 q6 6 12 0" stroke="#2a2030" stroke-width="2" fill="none" stroke-linecap="round"/>`}
    </g>`;
  }
  const STORY_SVG = `<svg class="story-svg" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">`;
  const WOODS = `<defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A6BB0"/><stop offset="1" stop-color="#FFB38A"/></linearGradient></defs>
    <rect width="400" height="240" fill="url(#dusk)"/><circle cx="330" cy="50" r="18" fill="#FFF3C8" opacity=".9"/>
    <g fill="#4E4A7A" opacity=".7"><path d="M10 180 L40 70 L70 180Z"/><path d="M90 180 L130 50 L170 180Z"/><path d="M230 180 L262 80 L294 180Z"/><path d="M330 180 L365 60 L400 180Z"/></g>
    <rect x="0" y="176" width="400" height="64" fill="#5D8A5A"/><path d="M0 214 Q200 190 400 214 V240 H0Z" fill="#C9A77A"/>`;
  const STORY = [
    { cap: "One misty evening, Skylar was walking home through the woods.",
      svg: () => STORY_SVG + WOODS + `<g class="st-walk"><g transform="translate(0 70) scale(.85)">${girl()}</g></g></svg>` },
    { cap: "Under the old oak tree, something was glowing…",
      svg: () => STORY_SVG + WOODS + `<rect x="290" y="80" width="22" height="110" fill="#5A3F33"/><circle cx="300" cy="78" r="48" fill="#3F6B4A"/><circle cx="270" cy="100" r="28" fill="#3F6B4A"/>
        <circle class="st-glow" cx="302" cy="190" r="26" fill="#FFF3A0" opacity=".6"/><g class="st-egg" transform="translate(302 186) scale(.28)">${P.eggSVG(false).replace(/<\/?svg[^>]*>/g, "")}</g>
        <g transform="translate(130 70) scale(.85)">${girl({ wow: true })}</g><text class="st-pop" x="150" y="62" font-size="34" font-weight="800" fill="#FFE07A" stroke="#8a6a5a" stroke-width="1.5" font-family="sans-serif">!</text></svg>` },
    { cap: "A mysterious egg, all alone. \"Are you lost, little one?\"",
      svg: () => STORY_SVG + `<rect width="400" height="240" fill="#3F5A6E"/><circle cx="200" cy="130" r="110" fill="#FFF3A0" opacity=".18"/><circle cx="200" cy="130" r="70" fill="#FFF3A0" opacity=".2"/>
        <g class="st-zoom"><g transform="translate(200 54) scale(1.25)">${girl({ egg: true, kneel: true })}</g></g>
        <g class="st-spark" fill="#FFE07A"><path d="M110 80 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3z"/><path d="M290 70 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2z"/><path d="M300 170 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3z"/></g></svg>` },
    { cap: "She wrapped it in her scarf and carried it carefully home.",
      svg: () => STORY_SVG + `<rect width="400" height="240" fill="#2E3560"/><circle cx="70" cy="46" r="20" fill="#FFF6D0"/><circle cx="78" cy="40" r="20" fill="#2E3560"/>
        <g fill="#fff"><circle cx="150" cy="30" r="1.6"/><circle cx="220" cy="50" r="1.2"/><circle cx="300" cy="24" r="1.6"/><circle cx="360" cy="60" r="1.2"/><circle cx="120" cy="70" r="1"/></g>
        <g class="st-house"><rect x="290" y="120" width="90" height="70" fill="#F5E1C8"/><path d="M282 124 L335 86 L388 124Z" fill="#E86A6A"/><rect x="306" y="140" width="22" height="20" fill="#FFD27A"/><rect x="342" y="150" width="20" height="40" rx="8" fill="#A87C58"/></g>
        <rect x="0" y="186" width="400" height="54" fill="#3E6A4A"/><path d="M0 222 Q200 200 400 222 V240 H0Z" fill="#8a7a6a"/>
        <g class="st-walk2"><g transform="translate(0 76) scale(.8)">${girl({ egg: true })}</g></g></svg>` },
    { cap: "\"I'll look after you until you find your true form.\"",
      svg: () => STORY_SVG + `<rect width="400" height="240" fill="#C9A27E"/><rect width="400" height="150" fill="#B48A66" opacity=".35"/>
        <rect x="40" y="26" width="80" height="60" rx="8" fill="#2E3560" stroke="#8a6a5a" stroke-width="4"/><circle cx="96" cy="44" r="8" fill="#FFF6D0"/>
        <line x1="320" y1="0" x2="320" y2="30" stroke="#6b4a3a" stroke-width="2"/><path d="M298 30 h44 l-8 20 h-28z" fill="#F2C230"/><circle class="st-glow" cx="320" cy="56" r="20" fill="#FFF3A0" opacity=".7"/>
        <rect x="0" y="176" width="400" height="64" fill="#A87C58"/><ellipse cx="250" cy="204" rx="70" ry="18" fill="#D9B56A"/>
        <g class="st-egg" transform="translate(250 188) scale(.36)">${P.eggSVG(false).replace(/<\/?svg[^>]*>/g, "")}</g>
        <g transform="translate(120 66) scale(.85)">${girl()}</g>
        <g class="st-hearts" fill="#FF8FA0"><path d="M200 120 c-6 -8 -16 0 0 12 c16 -12 6 -20 0 -12z"/><path d="M290 110 c-4 -6 -12 0 0 9 c12 -9 4 -15 0 -9z"/></g>
        <text class="st-title" x="200" y="226" text-anchor="middle" font-size="22" font-weight="800" fill="#fff" stroke="#6b4a3a" stroke-width="3" paint-order="stroke" font-family="sans-serif">Skylar's Wonder Creatures</text></svg>` }
  ];
  function storyIntro(onDone) {
    let i = 0, timer = null, ended = false;
    A.setScene("story");
    const close = openOverlay(`<div class="story-frame"><div id="storyStage" class="story-stage"></div><p id="storyCap" class="story-cap"></p></div>
      <div id="storyDots" class="story-dots">${STORY.map(() => "<i></i>").join("")}</div>
      <div class="btn-row"><button id="storySkip" class="btn">Skip</button><button id="storyNext" class="btn primary">Next</button></div>`, () => {
      ended = true; clearTimeout(timer); renderedKey = ""; if (onDone) onDone();
    }, "story");
    function show() {
      clearTimeout(timer);
      const st = document.getElementById("storyStage"); if (!st || ended) return;
      st.innerHTML = STORY[i].svg(); st.classList.remove("fade"); void st.offsetWidth; st.classList.add("fade");
      document.getElementById("storyCap").textContent = STORY[i].cap;
      document.querySelectorAll("#storyDots i").forEach((d, k) => d.classList.toggle("on", k <= i));
      const last = i === STORY.length - 1;
      const nb = document.getElementById("storyNext"); nb.textContent = last ? "Start caring" : "Next";
      if (i === 1) A.play("sparkle"); if (i === 2) A.play("hatch");
      if (!last) timer = setTimeout(() => { i++; show(); }, 7000);
    }
    document.getElementById("storyNext").addEventListener("click", () => { if (i < STORY.length - 1) { i++; show(); } else close(); });
    document.getElementById("storySkip").addEventListener("click", () => close());
    show();
  }

  function intro() {
    storyIntro(() => { state.introSeen = true; save(); say(`A lost egg has arrived at the sanctuary. "${state.pet.note}"`); });
  }

  // ---------- Wandering ----------
  function wander() {
    const p = state.pet; const wrap = $("petWrap");
    if (p.stage === "egg" || p.stage === "gone" || p.asleep || busy) { if (p.stage === "egg") wrap.style.left = "50%"; return; }
    const tr = P.traitsFor(p.id);
    const cur = parseFloat(wrap.style.left || "50");
    if (p.sick) { // shuffles slowly, only now and then
      if (Math.random() < 0.4) { const next = Math.max(30, Math.min(70, cur + (Math.random() - 0.5) * 16)); $("pet").classList.toggle("flip", next < cur); wrap.style.left = next + "%"; }
      return;
    }
    if (tr.speed < 1 && Math.random() < 0.4) return; // slow ones rest more
    const range = tr.speed > 1 ? 60 : 50;
    const next = 50 - range / 2 + Math.random() * range;
    $("pet").classList.toggle("flip", next < cur);
    wrap.style.left = next + "%";
    if (Math.random() < 0.12 * tr.jump) setTimeout(() => { if (!busy) petAnim("act-hop", 950); }, 600);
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

  // Fit the game to the screen: phones stay as they are, tablets and computers
  // get everything drawn bigger, and wide screens put the scene beside the buttons.
  function fitScreen() {
    const de = document.documentElement, app = $("app");
    const vw = window.innerWidth || 0, vh = window.innerHeight || 0;
    if (!vw || !vh) return;
    const wide = vw > vh * 1.15 && vw >= 700;
    de.classList.toggle("wide", wide);
    de.style.setProperty("--z", "1");
    const baseW = (wide ? 920 : 480) + 24;
    const h = app.offsetHeight;
    let z = vw / baseW;
    if (h > 0) z = Math.min(z, vh / h);
    z = Math.max(1, Math.min(2.4, z));
    de.style.setProperty("--z", z.toFixed(3));
  }
  let fitTimer = null;
  window.addEventListener("resize", () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitScreen, 120); });
  window.addEventListener("orientationchange", () => setTimeout(fitScreen, 250));

  // Start
  $("credit").textContent = `Created by ShelGeek · Version ${VERSION}`;
  buildMeters();
  const awayGap = now() - (state.lastTick || now());
  const startEvents = G.tick(state, now());
  save();
  render();
  idleLine();
  fitScreen();

  // Music starts as soon as the browser allows it. Most browsers wait for a
  // first tap, so a "Tap to start" screen catches that tap.
  function startGame() {
    A.set(state.sound);
    if (!state.introSeen) intro();
    if (awayGap > 10 * G.MIN) awaySummary(startEvents, awayGap);
    handleEvents(startEvents);
  }
  function showStartScreen() {
    const el = document.createElement("div");
    el.id = "startScreen"; el.className = "start-screen";
    el.innerHTML = `<div class="start-box"><div class="start-egg">${P.eggSVG(false)}</div>
      <h2>Skylar's Wonder Creatures</h2>
      <button id="startBtn" class="btn primary start-btn">Tap to start</button>
      <p class="start-note">${state.sound.on ? "Music on 🔊" : "Sound is off 🔇 (turn it on with the speaker button)"}</p></div>`;
    document.body.appendChild(el);
    let gone = false;
    const go = () => {
      if (gone) return; gone = true;
      if (state.sound.on) A.unlock().then(() => A.set(state.sound));
      el.classList.add("leaving");
      setTimeout(() => el.remove(), 450);
      startGame();
    };
    el.addEventListener("pointerdown", go);
    el.addEventListener("click", go);
    el.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") go(); });
    setTimeout(() => { const b = document.getElementById("startBtn"); if (b) b.focus(); }, 50);
  }
  if (!state.sound.on) startGame();
  else A.unlock().then((ok) => { if (ok) startGame(); else showStartScreen(); });
  // safety net: if sound is still locked, start it on the first tap anywhere
  document.addEventListener("pointerdown", function once() {
    if (!state.sound.on) return;
    A.unlock().then(() => A.set(state.sound));
    document.removeEventListener("pointerdown", once);
  });

  // Offline play and installing as an app
  if ("serviceWorker" in navigator && location.protocol === "https:" && /github\.io$/.test(location.hostname)) {
    window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
  }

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
