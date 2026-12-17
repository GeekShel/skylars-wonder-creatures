/* Skylar's Wonder Creatures: screen, controls and saving. */
(function () {
  "use strict";
  const P = window.SWC_PETS, G = window.SWC_ENGINE, A = window.SWC_AUDIO, LK = window.SWC_LOOKS;
  const SAVE_KEY = "swc-save-v1";
  const $ = (id) => document.getElementById(id);
  // Storage can be missing or blocked (private mode, some embedded viewers): never let it break the game.
  const store = {
    get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* blocked */ } },
    del(k) { try { window.localStorage.removeItem(k); } catch (e) { /* blocked */ } }
  };
  // Test tools: locked behind a password (v4.0.2). Only a slow salted hash of the
  // password lives here, never the password. To set or change it, paste the new
  // hash into TEST_TOOLS_HASH. While it is empty, nothing can unlock the tools.
  const TEST_TOOLS_HASH = "13e5cd52be5e431d09f57e6f1dbe2753f40707e60389e012cb9003860721a6aa";
  const TEST_TOOLS_SALT = "swc-test-tools-v1";
  const TEST_TOOLS_ROUNDS = 600000;
  store.del("swc-test-mode"); // the old Settings switch, no longer used
  let DEBUG = !!TEST_TOOLS_HASH && store.get("swc-tt") === TEST_TOOLS_HASH;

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
  // v3: look (theme) and outfits
  if (state.theme !== "td") state.theme = "classic";
  if (!state.wardrobe || typeof state.wardrobe !== "object") state.wardrobe = { owned: {}, worn: {} };
  if (!state.wardrobe.owned) state.wardrobe.owned = {};
  if (!state.wardrobe.worn) state.wardrobe.worn = {};
  const ACTS = window.SWC_ACTS || null; // v4: per-pet action animations
  window.SWC_WEATHER.earnedOf(state); window.SWC_WEATHER.earnedBy(state); // count tokens already earned (v2/v3 saves)
  function applyTheme() {
    LK.setTheme(state.theme);
    document.documentElement.classList.toggle("theme-td", state.theme === "td");
    const tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute("content", state.theme === "td" ? "#F4ECFF" : "#FFF6E8");
  }
  applyTheme();
  // what the pet has on now (nothing for eggs and rookies)
  function wornNow() {
    const p = state.pet;
    if (!p || (p.stage !== "champ" && p.stage !== "ult")) return null;
    const on = {};
    for (const [slot, k] of Object.entries(state.wardrobe.worn)) if (k && state.wardrobe.owned[k] && LK.fits(p.id, k)) on[slot] = k;
    return Object.keys(on).length ? on : null;
  }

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
      ult1: "#7D6BE0", ult2: "#FFE9A8", isle: "#D8EA86" },
    leaf: { sky1: "#BFEBC8", sky2: "#FBFFE8", sun: "#FFE07A", cloud: "#FFFFFF", hill1: "#B9E39A", hill2: "#9ED98A", ground: "#A8DC8E",
      water: "#A6E3D6", flowers: ["#FF9EC4", "#FFE07A", "#FFFFFF", "#C9A8FF"], leaf1: "#5DB85A", leaf2: "#7FCB6B", far: "#8FC79A", trunk: "#8A6A48",
      ult1: "#7FCF8E", ult2: "#F2FFD8", isle: "#B6E49A" }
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
    if (fam === "leaf") return `<g fill="#6FBE6A"><ellipse cx="270" cy="190" rx="44" ry="30"/><ellipse cx="320" cy="180" rx="50" ry="36"/><ellipse cx="364" cy="194" rx="36" ry="24"/></g>
      <g fill="#FF9EC4"><circle cx="262" cy="180" r="4"/><circle cx="312" cy="164" r="4"/><circle cx="350" cy="182" r="4"/></g><g fill="#FFE07A"><circle cx="262" cy="180" r="1.6"/><circle cx="312" cy="164" r="1.6"/><circle cx="350" cy="182" r="1.6"/></g>`;
    return `<g class="storm"><ellipse cx="290" cy="70" rx="56" ry="20" fill="#B9A6E6"/><ellipse cx="260" cy="62" rx="30" ry="16" fill="#C9B8F0"/><ellipse cx="318" cy="60" rx="28" ry="15" fill="#C9B8F0"/>
      <path class="bolt" d="M290 86 L280 108 L292 108 L284 130 L304 100 L292 100 L300 86Z" fill="#FFE45C" stroke="#E0A800" stroke-width="1"/></g>`;
  }
  function pond(fam, c) {
    if (fam === "fire") return `<ellipse cx="320" cy="292" rx="70" ry="18" fill="${c.water}" stroke="#7cbfc9" stroke-width="3"/><g class="steam" stroke="#fff" stroke-width="3" fill="none" opacity=".8" stroke-linecap="round"><path d="M300 278 q6 -8 0 -16"/><path d="M322 280 q6 -8 0 -16"/><path d="M344 278 q6 -8 0 -16"/></g>`;
    if (fam === "ice") return `<ellipse cx="320" cy="292" rx="70" ry="18" fill="${c.water}" stroke="#9cc9e3" stroke-width="3"/><path d="M290 290 l14 -4 l10 6 l16 -5 M318 292 l6 8" stroke="#fff" stroke-width="2" fill="none"/>`;
    if (fam === "leaf") return `<ellipse cx="320" cy="292" rx="70" ry="18" fill="${c.water}" stroke="#6fbfa8" stroke-width="3"/><g fill="#5DB85A"><ellipse cx="300" cy="290" rx="9" ry="5"/><ellipse cx="338" cy="296" rx="8" ry="4.5"/></g><circle cx="300" cy="288" r="3" fill="#FF9EC4"/>`;
    return `<ellipse cx="320" cy="292" rx="70" ry="18" fill="${c.water}" stroke="#8f7ae0" stroke-width="3"/><g fill="#FFE45C"><circle cx="300" cy="290" r="2"/><circle cx="330" cy="295" r="1.6"/><circle cx="350" cy="288" r="2"/></g>`;
  }
  function tree(fam, x, y, c, big) {
    const k = big ? 1.15 : 1;
    if (fam === "ice") return `<rect x="${x - 8}" y="${y}" width="16" height="${60 * k}" fill="${c.trunk}"/>` +
      [0, 1, 2].map(i => `<path d="M${x - (52 - i * 12) * k} ${y + 20 - i * 34 * k} L${x} ${y - 30 - i * 34 * k} L${x + (52 - i * 12) * k} ${y + 20 - i * 34 * k}Z" fill="${i % 2 ? c.leaf2 : c.leaf1}"/><path d="M${x - 14 * k} ${y - 18 - i * 34 * k} L${x} ${y - 30 - i * 34 * k} L${x + 14 * k} ${y - 18 - i * 34 * k}Z" fill="#fff"/>`).join("");
    const fruit = fam === "leaf" ? `<g fill="#FF9EC4"><circle cx="${x - 20}" cy="${y - 30}" r="5"/><circle cx="${x + 18}" cy="${y - 50}" r="4.5"/><circle cx="${x + 26}" cy="${y - 12}" r="4.5"/></g><g fill="#FFE07A"><circle cx="${x - 20}" cy="${y - 30}" r="1.8"/><circle cx="${x + 18}" cy="${y - 50}" r="1.6"/><circle cx="${x + 26}" cy="${y - 12}" r="1.6"/></g>`
      : fam === "spark" ? `<g class="glowfruit" fill="#FFE45C"><circle cx="${x - 20}" cy="${y - 30}" r="5"/><circle cx="${x + 18}" cy="${y - 50}" r="4"/><circle cx="${x + 26}" cy="${y - 14}" r="4.5"/></g>`
      : `<g fill="#FFD27A" opacity=".9"><ellipse cx="${x - 22}" cy="${y - 20}" rx="5" ry="3" transform="rotate(30 ${x - 22} ${y - 20})"/><ellipse cx="${x + 20}" cy="${y - 46}" rx="5" ry="3"/></g>`;
    return `<rect x="${x - 11}" y="${y - 10}" width="22" height="${130 * k}" fill="${c.trunk}"/><circle cx="${x}" cy="${y - 20}" r="${46 * k}" fill="${c.leaf1}"/><circle cx="${x - 22}" cy="${y + 4}" r="${28 * k}" fill="${c.leaf1}"/><circle cx="${x + 26}" cy="${y + 2}" r="${30 * k}" fill="${c.leaf2}"/>${fruit}`;
  }
  function islandThing(fam) {
    if (fam === "fire") return `<rect x="194" y="186" width="12" height="34" rx="4" fill="#8B5A3C"/><path class="torch" d="M200 160 Q214 176 206 190 Q200 196 194 190 Q186 176 200 160Z" fill="#FF7A3D"/><path d="M200 172 Q206 182 202 190 Q200 192 198 190 Q194 182 200 172Z" fill="#FFD27A"/>`;
    if (fam === "ice") return `<g fill="#CFEFFF" stroke="#8fc0e0" stroke-width="1.5"><path d="M176 222 L184 170 L192 222Z"/><path d="M196 222 L206 150 L216 222Z"/><path d="M220 222 L226 182 L232 222Z"/></g><path d="M202 160 L206 150 L208 168Z" fill="#fff"/>`;
    if (fam === "leaf") return `<path d="M200 222 Q198 196 202 172" stroke="#3E8E41" stroke-width="5" fill="none"/><path d="M201 196 Q184 186 178 192 Q188 202 201 198Z" fill="#5DB85A"/><path d="M201 186 Q218 174 226 180 Q214 192 201 189Z" fill="#7FCB6B"/>
      <g class="orb"><circle cx="202" cy="162" r="13" fill="#FF9EC4"/><circle cx="194" cy="156" r="7" fill="#FFB8D4"/><circle cx="210" cy="156" r="7" fill="#FFB8D4"/><circle cx="202" cy="162" r="5" fill="#FFE07A"/></g>`;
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
  const METER_INFO = { hunger: ["🍽️", "Food"], happy: ["💛", "Happy"], hygiene: ["🧼", "Clean"], energy: ["⚡", "Energy"], health: ["🩺", "Health"] };
  // Five main buttons. Feed, Play and Clean open a small menu of choices.
  const GROUPS = [
    { g: "feed", icon: "🍽️", label: "Feed", choices: [["feedBerry", "🍓", "Sweet berry", "A tasty treat"], ["feedMeat", "🍖", "Hearty meat", "A big, filling meal"]] },
    { g: "play", icon: "🧸", label: "Play", choices: [["play", "🧸", "Play", "Run around together"], ["fetch", "🎾", "Fetch", "Throw the ball"], ["pet", "✋", "Pet", "Gentle cuddles"]] },
    { g: "clean", icon: "🧼", label: "Clean", choices: [["groom", "✨", "Groom", "Brush it until it shines"], ["shower", "🚿", "Shower", "A full wash"], ["clean", "🧹", "Clean up", "Tidy up the mess"]] },
    { g: "sleep", icon: "🌙", label: "Sleep", single: "sleep" },
    { g: "medicine", icon: "💊", label: "Medicine", single: "medicine" }
  ];
  const VERSION = "4.2.0";
  const ACTIONS_EGG = [["eggSun", "☀️", "Sunbathe"], ["eggShake", "💫", "Shake"], ["eggWarm", "♨️", "Warm bath"], ["eggCold", "❄️", "Cool bath"]];

  function stars(stage) { return { rookie: "★", champ: "★★", ult: "★★★" }[stage] || ""; }
  function stageName(stage) { return { rookie: "Rookie", champ: "Champion", ult: "Ultimate", egg: "Egg" }[stage]; }

  let renderedKey = "", actionsKey = "";
  const meterEls = {};
  function buildMeters() {
    const box = $("meters"); box.innerHTML = "";
    for (const m of G.METERS.concat("health")) {
      const d = document.createElement("div"); d.className = "meter" + (m === "health" ? " health" : "");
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
        box.insertAdjacentHTML("beforeend", `<p class="hint">Tap for a quick go. Press and hold a button for a long sunbathe, a hard shake or a long bath.</p>`);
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
    const key = p.stage + ":" + (p.id || "") + ":" + (p.stage === "egg" ? (eggNear() ? "c" : "n") : "") + ":" + LK.getTheme() + ":" + JSON.stringify(wornNow());
    const el = $("pet");
    if (key !== renderedKey) {
      renderedKey = key;
      if (p.stage === "egg") el.innerHTML = LK.eggSVG(eggNear());
      else if (p.stage === "gone") el.innerHTML = "";
      else el.innerHTML = LK.petSVG(p.id, { outfit: wornNow() });
      $("sceneBg").innerHTML = LK.sceneSVG(sceneSVG(p.stage, fam));
      weather(fam);
      A.setScene(musicScene());
      const tr = P.traitsFor(p.id);
      $("petWrap").style.setProperty("--move", (2.4 / tr.speed).toFixed(2) + "s");
      $("pet").style.setProperty("--bob", (2.2 / Math.sqrt(tr.jump)).toFixed(2) + "s");
      // pet size grows with each stage
      $("petWrap").style.width = `calc(${{ egg: 34, rookie: 40, champ: 50, ult: 62, gone: 40 }[p.stage]}% * var(--pwf, 1))`;
    }
    el.classList.toggle("egg", p.stage === "egg");
    el.classList.toggle("near", p.stage === "egg" && eggNear());
    el.classList.toggle("sleeping", !!p.asleep);
    el.classList.toggle("sick", !!p.sick);
    if (ACTS) ACTS.sleepClass(el, p.stage === "egg" || p.stage === "gone" ? null : p.id, !!p.asleep && p.stage !== "egg" && p.stage !== "gone");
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
    $("sickBadge").textContent = p.sick ? ({ cold: "Has a cold", chill: "Caught a chill", weak: "Very weak" }[p.sick.kind] || "Unwell") : "";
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
    for (const m of G.METERS.concat("health")) {
      const v = m === "health" ? (typeof p.health === "number" ? p.health : 100) : p.meters[m];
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
    const wn = W.needs(state);
    if (p.sick) need = "🤒"; else if (p.asleep) need = "";
    else if (wn && wn.bad && !wn.cover.done && BUBBLE[wn.reaction]) need = BUBBLE[wn.reaction];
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
      case "medicine": return !!p.sick || (typeof p.health === "number" && p.health < 30);
      default: return false;
    }
  }
  function render() {
    buildActions(); renderPet(); renderPoops(); renderStatus(); renderBanner(); renderWeather();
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
    else if (p.sick) t = p.sick.kind === "neglect" ? `${p.id} is unwell. It needs medicine, and its empty meters filled.` : p.sick.kind === "cold" ? `${p.id} has a little cold. Some medicine will help.` : `${p.id} got poorly in the weather. Some medicine will help.`;
    else if (W.needs(state) && W.needs(state).bad && !W.needs(state).cover.done) { const wn = W.needs(state); t = `${p.id} doesn't like ${WX_WORD[wn.type]}. Which item would help?` + (wn.fussy ? " It's a fussy one, so it may want a treat too." : ""); }
    else if (p.poops.length) t = `Oops, ${p.id} made a mess. Let's clean it up.`;
    else if (p.meters.hunger < 30) t = `I think ${p.id} is hungry.`;
    else if (p.meters.energy < 30) t = `${p.id} looks sleepy. Time for a nap?`;
    else if (p.meters.hygiene < 30) t = `${p.id} could do with a shower.`;
    else if (p.meters.happy < 30) t = `${p.id} looks a bit sad. Let's play!`;
    else if (p.stage === "ult") t = `${p.id} has found its true form. It can stay with you as long as you like. You can start a new egg from ⚙️ Settings.`;
    else t = ["How you care for it decides who it grows into.", "Every kind of care nudges it towards a different form.", "Cleaning up poop quickly counts extra for some forms.", `${p.id} is doing well!`][Math.floor(Math.random() * 4)];
    $("skylarText").textContent = t;
  }
  let toastTimer = null;
  function toast(t, ms) { const el = $("toast"); el.textContent = t; el.classList.remove("hidden"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.add("hidden"), ms || 2600); }

  // v3: playful moves, chosen by each pet's personality
  const MOVES = { "act-squish": 1000, "act-spin": 1100, "act-flip": 1100, "act-dash": 950, "act-loop": 1400, "act-power": 1700 };
  const MOVE_CLS = Object.keys(MOVES);
  const FLYERS = ["wings", "bird", "dragon", "griffin", "pony", "sprite", "seadragon"];
  function pickMove(id) {
    const info = P.PETS[id], tr = P.traitsFor(id), k = tr.keys, m = [];
    if (info.stage === "rookie") m.push("act-squish", "act-squish", "act-spin");
    if (k.includes("bouncy")) m.push("act-squish", "act-flip");
    if (k.includes("speedy")) m.push("act-dash");
    if (k.includes("lively") || info.branch === "playful") m.push("act-spin");
    if (info.feats.some(f => FLYERS.includes(f))) m.push("act-loop");
    if (info.stage === "ult") m.push("act-power");
    if (!m.length) m.push("act-squish");
    return m[Math.floor(Math.random() * m.length)];
  }
  function petAnim(cls, ms) {
    const el = $("pet");
    el.classList.remove("act-chomp", "act-wiggle", "act-shake", "act-hop", "act-refuse", "act-stumble", "act-sneeze", "act-wobble", "act-rock", "act-shiver", "happy", ...MOVE_CLS);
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
  // v4: each pet does each action in its own way (styles picked by personality)
  function actAnim(a) {
    const p = state.pet;
    if (!ACTS || !p.id || p.stage === "egg" || p.stage === "gone" || p.sick) return null;
    const pl = ACTS.play($("pet"), $("actLayer"), p.id, a);
    if (!pl) return null;
    const FX = { hearts: () => fx("💗", 2), sparkles: () => fx("✨", 3), drops: () => drops(10), spray: () => drops(6), petals: () => fx("🌸", 3), bang: () => fx("❗", 1), zzzend: () => fx("☀️", 1) };
    (pl.fx || []).forEach((k, i) => { if (FX[k]) setTimeout(FX[k], 500 + i * 250); });
    return pl;
  }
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
      eggSun: ["act-wobble", "sparkle"], eggTap: ["act-wobble", "tap"], eggPet: ["act-wobble", "tap"], eggShake: [opt && opt.hard ? "act-rock" : "act-wobble", "shake"],
      eggWarm: ["act-wobble", "steam"], eggCold: ["act-shiver", "shiver"],
      feedBerry: ["act-chomp", "crunch"], feedMeat: ["act-chomp", "crunch"], play: ["act-hop", "bounce"],
      fetch: [opt && opt.good ? "act-hop" : "act-stumble", "bounce"], groom: ["act-wiggle happy", "brush"],
      pet: ["act-wiggle happy", "purr"], shower: ["act-shake", "splash"], clean: ["act-hop", "pop"],
      sleep: ["", "snore"], wake: ["act-hop", "tap"], medicine: ["act-hop", "sparkle"]
    }[a] || ["", "tap"];
    const planned = a === "fetch" ? null : actAnim(a);
    if (planned) busy = true, setTimeout(() => { busy = false; }, 1200);
    else if (anim[0]) petAnim(anim[0], a === "groom" || a === "pet" ? 1100 : 1300);
    A.play(anim[1]);
    if (["feedBerry", "feedMeat", "play", "pet", "fetch", "wake"].includes(a)) setTimeout(voice, 400);
    if (!planned) { if (a === "feedBerry") fx("🍓", 1); if (a === "feedMeat") fx("🍖", 1); }
    if (a === "play") fx("💛", 3);
    if (!planned) { if (a === "pet") fx("💗", 2); if (a === "groom") fx("✨", 4); if (a === "shower") drops(14); if (a === "medicine") fx("✨", 3); }
    if (a === "eggWarm") fx("♨️", 2); if (a === "eggCold") fx("❄️", 3); if (a === "eggSun") fx("☀️", opt && opt.long ? 3 : 2); if (a === "eggTap") fx("💗", 1);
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
    queue.push(...weatherEvents(evs));
    runQueue(queue);
  }
  const overlayQueue = [];
  let overlayOpen = false;
  function runQueue(q) { overlayQueue.push(...q); if (!overlayOpen) nextOverlay(); }
  function nextOverlay() { const f = overlayQueue.shift(); if (f) f(); }

  function openOverlay(html, onClose, cls, nav) {
    overlayOpen = true;
    if (nav) navPush();
    closeChoices();
    $("overlayBox").className = "overlay-box" + (cls ? " " + cls : "");
    $("overlay").className = "overlay" + (cls ? " ov-" + cls : "");
    $("overlayBox").innerHTML = html;
    $("overlay").classList.remove("hidden");
    let shut = false;
    const close = () => { if (shut) return; shut = true; $("overlay").classList.add("hidden"); overlayOpen = false; if (nav) navDone(); if (onClose) onClose(); render(); nextOverlay(); };
    $("overlayBox").querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", close));
    return close;
  }

  function hatchScene(id) {
    A.play("hatch"); flash();
    const info = P.PETS[id];
    openOverlay(`<div class="evo-stage appear">${LK.petSVG(id)}</div>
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
        <div class="evo-old">${LK.petSVG(from)}</div><div class="evo-new">${LK.petSVG(to)}</div><div id="evoSparks" class="evo-sparks"></div></div>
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
        <div class="flip-face flip-front">${LK.petSVG(id)}<div class="c-name" style="font-weight:800">${id}</div><div class="c-meta">${stars(info.stage)} ${stageName(info.stage)}</div></div>
      </div></div>
      <p style="text-align:center">${count} of ${P.ORDER.length} collected</p>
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
    if (!(good && res.ok && actAnim("fetch"))) petAnim(good ? "act-hop" : "act-stumble", 1000);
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
      const holdable = ["eggSun", "eggShake", "eggWarm", "eggCold"].includes(a);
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
  $("pet").addEventListener("click", () => { const s = state.pet.stage; if (s === "egg") doAction("eggTap"); else if (s !== "gone") doAction("pet"); });
  $("pet").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); $("pet").click(); } });

  $("btnSound").addEventListener("click", () => {
    state.sound.on = !state.sound.on; state.soundChosen = true; A.set(state.sound); save(); render();
    if (state.sound.on) { A.play("sparkle"); toast("Sound on"); } else toast("Sound off");
  });
  $("btnBook").addEventListener("click", openBook);
  $("btnSettings").addEventListener("click", openSettings);
  $("overlay").addEventListener("click", (e) => { if (e.target === $("overlay")) { const c = $("overlayBox").querySelector("[data-close]"); if (c && !c.classList.contains("hidden") && !$("overlayBox").querySelector("#yesEgg")) c.click(); } });
  $("wxChip").addEventListener("click", (e) => { e.stopPropagation(); const ev = curWeather(); if (ev && !ev.rare) { const n = W.needs(state); say(n && n.bad ? `${W.NAME[ev.type]} until about ${timeText(ev.end)}. ${state.pet.id} needs help!` : `${W.NAME[ev.type]} until about ${timeText(ev.end)}.`); } else forecastCard(false); });

  function bookTabs(on) {
    const unseen = (state.album || []).filter(a => !a.seen).length;
    return `<div class="tabs" role="tablist">${[["cards", "🃏 Cards"], ["outfits", "👕 Outfits"], ["shelf", "☂️ Shelf"], ["memories", "🌈 Memories" + (unseen ? ` <span class="dot">${unseen}</span>` : "")]].map(([k, l]) => `<button class="tab${k === on ? " on" : ""}" data-tab="${k}" role="tab" aria-selected="${k === on}">${l}</button>`).join("")}</div>`;
  }
  function wireTabs() {
    const box = $("overlayBox");
    swipeToClose(box);
    box.querySelectorAll(".tab").forEach(t => t.addEventListener("click", () => {
      if (t.classList.contains("on")) return;
      A.play("tap");
      // swap the page in place, so the back button still closes the whole book
      const tab = t.dataset.tab;
      if (tab === "cards") { box.innerHTML = ""; $("overlay").classList.add("hidden"); overlayOpen = false; const keep = navOpen; navOpen = false; openBookCards(keep); }
      else fillTab(tab);
    }));
  }
  function openBookCards(keepNav) { if (keepNav) navOpen = true; openBook(null); }
  function openTab(tab) {
    openOverlay(`<div id="tabPage"></div>`, null, "book", true);
    fillTab(tab);
  }
  function fillTab(tab) {
    const box = $("overlayBox");
    let html = `<h2>Sanctuary keeper's book</h2>` + bookTabs(tab);
    if (tab === "outfits") html += outfitsPage();
    else if (tab === "shelf") {
      const owned = state.items.owned;
      html += `<p>Weather items help your pet through rain, heat, snow and wind. Help it through each kind of weather to earn that weather's tokens.</p>
        <p class="set-note">Each weather's tokens unlock that weather's items. They aren't used up, so you can still spend them on outfits.</p>`;
      for (const w of W.TYPES) {
        const have = W.earnedBy(state, w), word = w;
        html += `<h3 class="fam-head">${W.ICON[w]} ${W.NAME[w]} <small class="wx-count">🪙 ${have} ${word} token${have === 1 ? "" : "s"}</small></h3><div class="shelf">`;
        const rank = (k) => W.ITEMS[k].special ? 99 : (W.unlockNeed(k) || { need: 0 }).need;
        for (const k of Object.keys(W.ITEMS).filter(k => W.ITEMS[k].w === w).sort((a, b) => rank(a) - rank(b))) {
          const it = W.ITEMS[k], got = owned[k], nd = W.unlockNeed(k);
          const how = it.special ? (got ? "Rare prize · Free to use" : `Rare: maybe after a ${it.special === "rainbow" ? "rainbow" : "meteor shower"}`)
            : got ? "Free to use"
            : nd ? `Unlocks at ${nd.need} ${word} tokens · ${Math.min(have, nd.need)} of ${nd.need}` : "Free to use";
          html += `<div class="shelf-item${got ? "" : " locked"}${it.special ? " special" : ""}">${LK.itemSVG(ITEM_SVG[k])}${got ? "" : `<span class="lock">🔒</span>`}<span class="c-name">${got ? it.name : "???"}</span><span class="c-meta">${how}</span></div>`;
        }
        html += `</div>`;
      }
    } else {
      const al = (state.album || []).slice().reverse();
      html += al.length ? `<p>Every rainbow and meteor shower is kept here. Tap one to watch it again.</p><div class="memories">` +
        al.map(a => `<button class="memory ${a.type}" data-id="${a.id}"><span class="m-big">${W.ICON[a.type]}</span><span class="ch-text"><b>${W.NAME[a.type]}</b><small>${dateText(a.at)}, ${timeText(a.at)} · ${a.visitors.length} visitor${a.visitors.length === 1 ? "" : "s"}${a.seen ? "" : " · missed"}</small></span><span class="m-play">▶</span></button>`).join("") + `</div>`
        : `<p>No memories yet. Rainbows and meteor showers come about twice a week. When one comes, your old friends visit, and the moment is saved here.</p>`;
    }
    html += `<div class="btn-row"><button class="btn primary" data-close>Close</button></div>`;
    box.innerHTML = html;
    box.className = "overlay-box book";
    box.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => { $("overlay").classList.add("hidden"); overlayOpen = false; navDone(); render(); nextOverlay(); }));
    box.querySelectorAll(".memory").forEach(m => m.addEventListener("click", () => {
      const entry = state.album.find(a => a.id === m.dataset.id); if (!entry) return;
      const wasSeen = entry.seen;
      $("overlay").classList.add("hidden"); overlayOpen = false; navDone();
      cutscene(entry, !wasSeen);
    }));
    if (tab === "outfits") wireOutfits(box);
    wireTabs();
    box.scrollTop = 0;
  }

  // ---------- Outfits (v3) ----------
  function outfitsPage() {
    const p = state.pet, wr = state.wardrobe, tk = state.items.tokens;
    const grown = p && (p.stage === "champ" || p.stage === "ult");
    let h = `<div class="wardrobe-top"><div class="wardrobe-pet">${grown ? LK.petSVG(p.id, { outfit: wornNow() }) : p && p.stage === "rookie" ? LK.petSVG(p.id) : LK.eggSVG(false)}</div>
      <div class="wardrobe-info"><p class="tokens">🪙 <b>${tk}</b> token${tk === 1 ? "" : "s"} to spend</p>
      <p class="set-note">${grown ? `Pick what ${p.id} wears. One piece for each body spot: head, eyes, ears, neck, body, back, feet, hand and glow. A new piece on the same spot swaps the old one.` : "Outfits start when your pet grows into a champion. You can still buy them now."} Earn tokens from weather, new cards, growing up, and now and then from care.</p></div></div>`;
    for (const tier of ["common", "special"]) {
      h += `<h3 class="fam-head">${tier === "common" ? "★★ For champions and ultimates" : "★★★ Special, for ultimates only"}</h3><div class="outfits">`;
      for (const k of LK.ORDER.filter(k => LK.OUTFITS[k].tier === tier)) {
        const o = LK.OUTFITS[k], got = !!wr.owned[k], on = got && wr.worn[o.slot] === k;
        const ok = grown && LK.fits(p.id, k);
        let btn;
        if (!got) btn = `<button class="btn small${tk >= o.cost ? " primary" : ""}" data-o="${k}" data-do="buy"${tk >= o.cost ? "" : " disabled"}>🪙 ${o.cost}</button>`;
        else if (on) btn = `<button class="btn small" data-o="${k}" data-do="off">Take off</button>`;
        else btn = `<button class="btn small primary" data-o="${k}" data-do="wear"${ok ? "" : " disabled"}>Wear</button>`;
        const note = got ? (on && ok ? "Wearing" : ok ? "Yours" : LK.why(p && p.id, k)) : (o.tier === "special" ? "Ultimates only" : "Champion and up");
        h += `<div class="outfit-item${got ? "" : " locked"}${on ? " worn" : ""}">${LK.pieceSVG(k)}<span class="c-name">${o.name}</span><span class="c-meta">${note}</span>${btn}</div>`;
      }
      h += `</div>`;
    }
    return h;
  }
  function wireOutfits(box) {
    box.querySelectorAll("[data-o]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.o, o = LK.OUTFITS[k], wr = state.wardrobe, p = state.pet;
      if (b.dataset.do === "buy") {
        if (state.items.tokens < o.cost || wr.owned[k]) return;
        state.items.tokens -= o.cost; wr.owned[k] = new Date(now()).toISOString();
        if (p && LK.fits(p.id, k)) wr.worn[o.slot] = k;
        A.play("sparkle"); toast(`${o.name} is yours!`);
      } else if (b.dataset.do === "wear") { wr.worn[o.slot] = k; A.play("pop"); }
      else { delete wr.worn[o.slot]; A.play("tap"); }
      save(); fillTab("outfits"); renderPet();
    }));
  }

  function openBook(focus, tab) {
    if (typeof focus !== "string") focus = null;
    if (!focus && (tab === "shelf" || tab === "memories" || tab === "outfits")) return openTab(tab);
    const have = state.collection;
    const n = Object.keys(have).length;
    if (typeof focus !== "string") focus = null;
    let html = `<h2>Sanctuary keeper's book</h2>` + bookTabs("cards") + (focus
      ? `<p class="placed">New card placed: <b>${focus}</b>, ${P.FAMILY_NAME[P.PETS[focus].family]} family, ${{ rookie: "Rookie", champ: "Champions", ult: "Ultimates" }[P.PETS[focus].stage]} row. <span class="book-count">${n} of ${P.ORDER.length}</span></p>`
      : `<p>Every creature you have helped find its way. <span class="book-count">${n} of ${P.ORDER.length}</span> collected.</p>`);
    for (const fam of P.FAMILIES) {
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
          html += `<button class="${cls}" data-id="${id}">${LK.petSVG(id)}<span class="c-name">${id}</span><span class="c-meta">First met ${d}</span></button>`;
        } else {
          html += `<button class="${cls}" data-id="${id}">${LK.petSVG(id)}<span class="lock">🔒</span><span class="c-name">???</span><span class="c-meta">${stars(info.stage)}</span></button>`;
        }
      });
      html += `</div>`;
    }
    html += `<div class="btn-row"><button class="btn primary" data-close>${focus ? "Lovely!" : "Close"}</button></div>`;
    openOverlay(html, null, "book", true);
    wireTabs();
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
      const id = c.dataset.id;
      if (have[id]) openPetCard(id); else toast("Hint: " + P.hintFor(id) + ".", 3500);
    }));
  }

  // ---------- Collector's card pop-up (v4.1) ----------
  // An original trading-card look. Each card opens in its own way, picked by the habit its fun fact is about.
  const CD = window.SWC_CARDS;
  let pcOpen = null, pcIgnorePop = false;
  function collectedText(v) {
    const d = new Date(v);
    if (!v || isNaN(d.getTime())) return "Collected in an earlier version";
    return `Collected ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, ${timeText(d.getTime())}`;
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function petCardHTML(id) {
    const info = P.PETS[id], fam = info.family, c = PAL[fam];
    const per = CD.personality(id), f = CD.fact(id), how = CD.howTo(id);
    const habits = per.habits.length
      ? per.habits.map(h => `<span class="pc-habit${f && h.key === f.key ? " linked" : ""}">${esc(h.label)}</span>`).join("")
      : `<span class="pc-habit linked">${esc(per.word)}</span><span class="pc-note">Its habits show once it grows into a champion.</span>`;
    const path = how.path.map((n, i) => i === how.path.length - 1 ? `<b>${esc(n)}</b>` : esc(n)).join(` <span class="pc-arrow">›</span> `);
    const bg = info.stage === "ult" ? `linear-gradient(180deg, ${c.ult1}, ${c.ult2})` : `linear-gradient(180deg, ${c.sky1}, ${c.sky2})`;
    return `<div class="pc-flip">
      <div class="pc-face pc-back"><div class="pc-back-in">
        <svg viewBox="0 0 100 120" class="pc-emblem" aria-hidden="true"><path d="M50 12 C72 12 84 44 84 70 C84 94 68 108 50 108 C32 108 16 94 16 70 C16 44 28 12 50 12Z" fill="#FFF3D6" stroke="#E7B95A" stroke-width="4"/><path d="M28 66 l8 -6 l8 6 l8 -6 l8 6 l8 -6 l6 4" fill="none" stroke="#E7B95A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><g fill="#FFE08A"><path d="M14 20 l2.5 -6 l2.5 6 l6 2.5 l-6 2.5 l-2.5 6 l-2.5 -6 l-6 -2.5z"/><path d="M84 96 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2z"/></g></svg>
        <div class="pc-back-title">Skylar's<br>Wonder Creatures</div><div class="pc-back-sub">Keeper's card</div></div></div>
      <div class="pc-face pc-front pc-f-${fam} pc-s-${info.stage}"><div class="pc-holo"></div><div class="pc-shine"></div><div class="pc-in">
        <div class="pc-top"><span class="pc-name">${esc(id)}</span><span class="pc-stars" aria-label="${stageName(info.stage)}">${stars(info.stage)}</span></div>
        <div class="pc-sub"><span class="pc-chip">${CD.FAMILY_ICON[fam]} ${P.FAMILY_NAME[fam]} family</span><span class="pc-chip">${stageName(info.stage)}</span><span class="pc-chip pc-mood">${esc(per.word)}</span></div>
        <div class="pc-art" style="background:${bg}">${LK.petSVG(id)}<span class="pc-no">No. ${String(CD.cardNumber(id)).padStart(2, "0")}</span></div>
        <p class="pc-desc">${esc(info.desc)}.</p>
        <div class="pc-sec"><h4>Personality</h4><div class="pc-habits">${habits}</div></div>
        ${f ? `<div class="pc-sec pc-fact"><h4>💡 Fun fact</h4><p>${esc(f.text)}</p><p class="pc-link">That's its <b>${esc(f.label)}</b> side.</p></div>` : ""}
        <div class="pc-sec"><h4>🌱 How to meet it</h4><div class="pc-path">${path}</div><p>${esc(how.text)}</p></div>
        <div class="pc-foot"><span>${collectedText(state.collection[id])}</span><span>Skylar's Sanctuary</span></div>
      </div></div>
    </div>`;
  }
  function openPetCard(id) {
    let layer = document.getElementById("petCard");
    if (!layer) {
      layer = document.createElement("div"); layer.id = "petCard"; layer.className = "pc-layer";
      layer.innerHTML = `<div class="pc-stage" id="pcStage"></div><div class="pc-fxbox" id="pcFx"></div>
        <div class="pc-nav"><button class="btn pc-prev" id="pcPrev" aria-label="Previous card">‹</button><button class="btn primary" id="pcClose">Close</button><button class="btn pc-next" id="pcNext" aria-label="Next card">›</button></div>`;
      $("overlay").parentNode.appendChild(layer);
      layer.addEventListener("click", (e) => { if (e.target === layer || e.target.id === "pcStage") closePetCard(); });
      document.getElementById("pcClose").addEventListener("click", () => closePetCard());
      document.getElementById("pcPrev").addEventListener("click", () => step(-1));
      document.getElementById("pcNext").addEventListener("click", () => step(1));
      let x0 = null;
      layer.addEventListener("touchstart", e => { if (e.touches.length === 1) x0 = [e.touches[0].clientX, e.touches[0].clientY, Date.now()]; }, { passive: true });
      layer.addEventListener("touchend", e => {
        const t = e.changedTouches[0]; if (!x0 || !t) return; let dx = t.clientX - x0[0], dy = t.clientY - x0[1];
        if (document.documentElement.classList.contains("rot")) { const q = dx; dx = dy; dy = q; }
        if (Math.abs(dx) > 70 && Math.abs(dy) < 60 && Date.now() - x0[2] < 700) step(dx < 0 ? 1 : -1); x0 = null;
      }, { passive: true });
    }
    function step(d) {
      const cur = pcOpen && pcOpen.id; const l = CD.BOOK.filter(k => state.collection[k]);
      if (l.length < 2) return; const i = l.indexOf(cur);
      show(l[(i + d + l.length) % l.length]);
    }
    function show(pid) {
      clearPcTimers();
      const st = CD.openStyle(pid);
      const stage = document.getElementById("pcStage");
      stage.innerHTML = `<div class="pc-move open-${st.key}" id="pcMove">${petCardHTML(pid)}</div>`;
      document.getElementById("pcFx").innerHTML = "";
      pcOpen.id = pid;
      const mv = document.getElementById("pcMove");
      const flipAt = parseFloat(getComputedStyle(mv).getPropertyValue("--fa")) * 1000 || 900;
      // sounds: the first ones play as it moves in, the card flip sound plays as it turns over
      const lead = st.sounds.filter(x => x !== "cardflip");
      lead.forEach((snd, i) => pcTimer(() => A.play(snd), i * Math.max(200, flipAt / (lead.length + 1))));
      pcTimer(() => { A.play("cardflip"); pcBurst(st.fx); }, flipAt);
      pcTimer(() => { mv.classList.add("opened"); A.play("sparkle"); }, flipAt + 700);
      // tap the card while it's moving to skip straight to the open card
      mv.addEventListener("click", () => { if (!mv.classList.contains("opened")) { clearPcTimers(); mv.classList.add("skip", "opened"); } });
      const l = CD.BOOK.filter(k => state.collection[k]);
      document.getElementById("pcPrev").classList.toggle("hidden", l.length < 2);
      document.getElementById("pcNext").classList.toggle("hidden", l.length < 2);
    }
    const first = !pcOpen;
    if (first) {
      pcOpen = { id, timers: [] };
      try { history.pushState({ swc: "card" }, ""); pcOpen.nav = true; } catch (e) { pcOpen.nav = false; }
    }
    layer.classList.remove("hidden");
    show(id);
  }
  function pcTimer(f, ms) { if (pcOpen) pcOpen.timers.push(setTimeout(f, ms)); }
  function clearPcTimers() { if (pcOpen) { pcOpen.timers.forEach(clearTimeout); pcOpen.timers = []; } }
  function pcBurst(syms) {
    const box = document.getElementById("pcFx"); if (!box) return;
    for (let i = 0; i < 14; i++) {
      const e = document.createElement("i"); const ang = i / 14 * Math.PI * 2 + Math.random() * 0.3;
      e.style.setProperty("--dx", Math.cos(ang) * (110 + Math.random() * 60) + "px");
      e.style.setProperty("--dy", Math.sin(ang) * (130 + Math.random() * 60) + "px");
      e.style.animationDelay = (Math.random() * 0.15) + "s";
      e.textContent = syms[i % syms.length]; box.appendChild(e);
    }
    setTimeout(() => { if (box) box.innerHTML = ""; }, 1800);
  }
  function closePetCard(fromPop) {
    if (!pcOpen) return;
    clearPcTimers();
    const nav = pcOpen.nav; pcOpen = null;
    const layer = document.getElementById("petCard");
    if (layer) { layer.classList.add("hidden"); document.getElementById("pcStage").innerHTML = ""; }
    if (nav && !fromPop) { pcIgnorePop = true; try { history.back(); } catch (e) { pcIgnorePop = false; } }
  }

  function openSettings() {
    const s = state.sound;
    openOverlay(`<h2>Settings</h2>
      <div class="set-row"><span>Look</span><span class="seg" role="group" aria-label="Look"><button id="tClassic" class="btn${state.theme === "classic" ? " primary" : ""}" aria-pressed="${state.theme === "classic"}">Classic</button><button id="tTd" class="btn${state.theme === "td" ? " primary" : ""}" aria-pressed="${state.theme === "td"}">3D look</button></span></div>
      <div class="set-row"><span>Sound</span><button id="sOn" class="btn">${s.on ? "On 🔊" : "Off 🔇"}</button></div>
      <div class="set-row"><label for="sMusic">Music volume</label><input id="sMusic" type="range" min="0" max="1" step="0.05" value="${s.music}"></div>
      <div class="set-row"><label for="sSfx">Effects volume</label><input id="sSfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}"></div>
      <div class="set-row"><span>Weather heads-up, 5 minutes before (rainbows and meteor showers too)</span><button id="sNotify" class="btn">${state.notify ? "On 🔔" : "Off"}</button></div>
      <p id="sNotifyNote" class="set-note hidden"></p>
      <div class="set-row"><span>Full screen when sideways</span><button id="sFull" class="btn">${store.get("swc-fs") === "0" ? "Off" : "On ⛶"}</button></div>
      <div class="set-row"><span>Today's weather</span><button id="sForecast" class="btn">Forecast</button></div>
      <div class="set-row"><span>Start again with a new egg</span><button id="sEgg" class="btn">New egg</button></div>
      <p style="font-size:.85rem;color:#8a6a5a">Skylar's Wonder Creatures is free, with no ads. Your game is saved on this device only. All creatures, pictures, music and sounds are original.</p>
      <div class="btn-row"><button class="btn primary" data-close>Done</button></div>`, null, "settings", true);
    swipeToClose($("overlayBox"));
    const setLook = (t) => {
      if (state.theme === t) return;
      state.theme = t; save(); applyTheme(); A.play("sparkle");
      renderedKey = ""; actionsKey = ""; render(); renderWeather(true);
      document.getElementById("tClassic").classList.toggle("primary", t === "classic"); document.getElementById("tClassic").setAttribute("aria-pressed", t === "classic");
      document.getElementById("tTd").classList.toggle("primary", t === "td"); document.getElementById("tTd").setAttribute("aria-pressed", t === "td");
      toast(t === "td" ? "3D look is on." : "Classic look is on.");
    };
    document.getElementById("tClassic").addEventListener("click", () => setLook("classic"));
    document.getElementById("tTd").addEventListener("click", () => setLook("td"));
    document.getElementById("sFull").addEventListener("click", (e) => {
      const on = store.get("swc-fs") === "0"; store.set("swc-fs", on ? "1" : "0");
      e.currentTarget.textContent = on ? "On ⛶" : "Off";
      if (!on) exitFs(true); else if (document.documentElement.classList.contains("land")) enterFs();
    });
    document.getElementById("sNotify").addEventListener("click", async (e) => {
      const btn = e.currentTarget, note = document.getElementById("sNotifyNote");
      const r = await setNotify(!state.notify);
      btn.textContent = state.notify ? "On 🔔" : "Off";
      const msg = { background: "On. You'll get a heads-up 5 minutes before each weather while the game is open. When it's fully closed, Chrome may still send a gentle heads-up now and then, but not on time.",
        open: "On. You'll get a heads-up 5 minutes before each weather while the game is open. This device can't send them when the game is fully closed.",
        denied: "Notifications are blocked for this game in your browser settings. You'll still see a heads-up inside the game.",
        unsupported: "This browser can't show notifications here. You'll still see a heads-up inside the game.", off: "" }[r] || "";
      note.textContent = msg; note.classList.toggle("hidden", !msg);
    });
    document.getElementById("sForecast").addEventListener("click", () => { $("overlay").classList.add("hidden"); overlayOpen = false; navDone(); forecastCard(false); });
    document.getElementById("sOn").addEventListener("click", (e) => { s.on = !s.on; state.soundChosen = true; A.set(s); save(); e.target.textContent = s.on ? "On 🔊" : "Off 🔇"; if (s.on) A.play("sparkle"); render(); });
    document.getElementById("sMusic").addEventListener("input", (e) => { s.music = +e.target.value; A.set(s); save(); });
    document.getElementById("sSfx").addEventListener("input", (e) => { s.sfx = +e.target.value; A.set(s); save(); A.play("pop"); });
    document.getElementById("sEgg").addEventListener("click", () => { $("overlay").classList.add("hidden"); overlayOpen = false; navDone(); confirmNewEgg(); });
  }

  // ---------- Intro story (plays at the start and before each new egg) ----------
  // Skylar: original character, black hair in one tied-back ponytail.
  function girl(opts) {
    opts = opts || {};
    const egg = opts.egg ? `<g transform="translate(0 70) scale(.32)">${LK.eggSVG(false).replace(/<\/?svg[^>]*>/g, "")}</g>` : "";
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
    { cap: "After the rain, a rainbow shone over the sanctuary…", badge: true,
      svg: () => STORY_SVG + `<defs><linearGradient id="rsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD6FF"/><stop offset="1" stop-color="#FFF4D6"/></linearGradient></defs>
        <rect width="400" height="240" fill="url(#rsky)"/>
        <g class="st-rainbow" fill="none" stroke-width="8">${["#FF6B6B", "#FFB04A", "#FFE45C", "#7DD37A", "#6BB8FF", "#B08CF0"].map((c, i) => `<path pathLength="1" d="M${30 + i * 7} 176 A${170 - i * 7} ${140 - i * 7} 0 0 1 ${370 - i * 7} 176" stroke="${c}"/>`).join("")}</g>
        <path d="M0 160 Q100 138 200 156 T400 150 V240 H0Z" fill="#9CCB6A"/>
        <g><rect x="160" y="128" width="80" height="50" fill="#F5E1C8"/><path d="M152 132 L200 100 L248 132Z" fill="#E86A6A"/><rect x="190" y="150" width="18" height="28" rx="7" fill="#A87C58"/><rect x="170" y="140" width="14" height="12" fill="#FFD27A"/><rect x="218" y="140" width="14" height="12" fill="#FFD27A"/></g>
        <path d="M0 196 Q200 176 400 198 V240 H0Z" fill="#86B95A"/>
        <g class="st-clouds"><rect width="400" height="240" fill="#5A6478"/><g fill="#7A8498"><ellipse cx="80" cy="40" rx="90" ry="30"/><ellipse cx="260" cy="30" rx="120" ry="34"/><ellipse cx="380" cy="60" rx="70" ry="26"/></g>
          <g class="st-rain" stroke="#BFD9F2" stroke-width="2" stroke-linecap="round">${Array.from({ length: 40 }, (_, i) => `<line x1="${(i * 37) % 400}" y1="${(i * 53) % 240}" x2="${(i * 37) % 400 - 4}" y2="${(i * 53) % 240 + 12}"/>`).join("")}</g></g>
        <g class="st-shine" fill="#FFE07A"><path d="M90 90 l3 -8 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3z"/><path d="M310 80 l2 -6 l2 6 l6 2 l-6 2 l-2 6 l-2 -6 l-6 -2z"/></g></svg>` },
    { cap: "One misty evening, Skylar was walking home through the woods.",
      svg: () => STORY_SVG + WOODS + `<g class="st-walk"><g transform="translate(0 70) scale(.85)">${girl()}</g></g></svg>` },
    { cap: "Under the old oak tree, something was glowing…",
      svg: () => STORY_SVG + WOODS + `<rect x="290" y="80" width="22" height="110" fill="#5A3F33"/><circle cx="300" cy="78" r="48" fill="#3F6B4A"/><circle cx="270" cy="100" r="28" fill="#3F6B4A"/>
        <circle class="st-glow" cx="302" cy="190" r="26" fill="#FFF3A0" opacity=".6"/><g class="st-egg" transform="translate(302 186) scale(.28)">${LK.eggSVG(false).replace(/<\/?svg[^>]*>/g, "")}</g>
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
        <g class="st-egg" transform="translate(250 188) scale(.36)">${LK.eggSVG(false).replace(/<\/?svg[^>]*>/g, "")}</g>
        <g transform="translate(120 66) scale(.85)">${girl()}</g>
        <g class="st-hearts" fill="#FF8FA0"><path d="M200 120 c-6 -8 -16 0 0 12 c16 -12 6 -20 0 -12z"/><path d="M290 110 c-4 -6 -12 0 0 9 c12 -9 4 -15 0 -9z"/></g>
        <text class="st-title" x="200" y="226" text-anchor="middle" font-size="22" font-weight="800" fill="#fff" stroke="#6b4a3a" stroke-width="3" paint-order="stroke" font-family="sans-serif">Skylar's Wonder Creatures</text></svg>` }
  ];
  function storyIntro(onDone) {
    let i = 0, timer = null, ended = false;
    A.setScene("story");
    const close = openOverlay(`<div class="story-frame"><div id="storyStage" class="story-stage"></div><p id="storyCap" class="story-cap"></p></div>
      <div id="storyBadge" class="new-badge story-badge hidden">New: plant family and outfits · v${VERSION}</div>
      <div id="storyDots" class="story-dots">${STORY.map(() => "<i></i>").join("")}</div>
      <div class="btn-row"><button id="storySkip" class="btn">Skip</button><button id="storyNext" class="btn primary">Next</button></div>`, () => {
      ended = true; clearTimeout(timer); renderedKey = ""; if (onDone) onDone();
    }, "story");
    function show() {
      clearTimeout(timer);
      const st = document.getElementById("storyStage"); if (!st || ended) return;
      st.innerHTML = STORY[i].svg(); st.classList.remove("fade"); void st.offsetWidth; st.classList.add("fade");
      document.getElementById("storyCap").textContent = STORY[i].cap;
      document.getElementById("storyBadge").classList.toggle("hidden", !STORY[i].badge);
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
    storyIntro(() => { state.introSeen = true; state.seenVersion = "4"; save(); say(`A lost egg has arrived at the sanctuary. "${state.pet.note}"`); });
  }

  // =====================================================================
  // ---------- Weather Wonders (version 2) ----------
  // =====================================================================
  const W = window.SWC_WEATHER;
  // Original item pictures (simple shapes, drawn for this game)
  const ITEM_SVG = (() => {
    const s = (inner) => `<svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
    // umbrella: domed canopy with a scalloped edge, a little tip on top, the shaft hanging from the middle and a J handle
    const umb = (c1, c2, extra) => s(`<path d="M20 19 V31.5 Q20 35.5 16.6 35.2 Q14.6 35 14.8 33" stroke="#6b4a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>` +
      `<path d="M3 19 A17 14 0 0 1 37 19 Q32.75 15.8 28.5 19 Q24.25 15.8 20 19 Q15.75 15.8 11.5 19 Q7.25 15.8 3 19Z" fill="${c1}" stroke="${c2}" stroke-width="1.5" stroke-linejoin="round"/>` +
      `<path d="M20 5 Q15 10 11.5 19 M20 5 Q25 10 28.5 19 M20 5 V19" stroke="${c2}" stroke-width="1" fill="none" opacity=".8"/>` +
      `<path d="M9 11 Q12 8 16 7" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".6"/>` +
      `<path d="M20 5 V2.2" stroke="#6b4a3a" stroke-width="1.8" stroke-linecap="round"/>${extra || ""}`);
    const blank = (c1, c2, extra) => s(`<path d="M6 10 Q20 6 34 10 L32 32 Q20 36 8 32Z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><path d="M8 16 H32 M7 23 H33" stroke="${c2}" stroke-width="1.5" stroke-dasharray="3 2"/>${extra || ""}`);
    return {
      umbrella: umb("#7CC8FF", "#3d8fd0"),
      goldumbrella: umb("#FFD54A", "#C99A00", `<g fill="#fff"><circle cx="12" cy="14" r="1.3"/><circle cx="27" cy="11" r="1.1"/></g>`),
      shelter: s(`<path d="M4 22 L20 7 L36 22Z" fill="#E8875A" stroke="#a5583a" stroke-width="1.5"/><rect x="8" y="21" width="24" height="13" fill="#F6D9A8" stroke="#a5583a" stroke-width="1.5"/><path d="M17 34 V26 Q20 23 23 26 V34" fill="#8a5a3c"/>`),
      cocoa: s(`<path d="M9 14 H29 L27 33 Q26 35 24 35 H14 Q12 35 11 33Z" fill="#F7F2EA" stroke="#a07a5a" stroke-width="1.5"/><path d="M29 18 Q35 18 34 24 Q33 28 28 27" fill="none" stroke="#a07a5a" stroke-width="2"/><ellipse cx="19" cy="15" rx="9" ry="2.5" fill="#7a4a2a"/><path d="M15 10 q2 -3 0 -6 M21 10 q2 -3 0 -6" stroke="#d9c8b8" stroke-width="1.6" fill="none"/>`),
      fan: s(`<path d="M20 32 L5 14 Q20 2 35 14Z" fill="#FFB0C8" stroke="#c46a8a" stroke-width="1.5"/><path d="M20 32 L10 10 M20 32 L20 6 M20 32 L30 10" stroke="#c46a8a" stroke-width="1.2"/><circle cx="20" cy="32" r="2.5" fill="#8a5a3c"/>`),
      parasol: s(`<path d="M3 18 Q20 4 37 18Z" fill="#FFF3A0" stroke="#d9a800" stroke-width="1.5"/><path d="M10 18 L13 11 M20 18 V8 M30 18 L27 11" stroke="#d9a800" stroke-width="1"/><rect x="19" y="17" width="2.4" height="18" fill="#8a5a3c"/><ellipse cx="20" cy="36" rx="8" ry="2" fill="#000" opacity=".15"/>`),
      shavedice: s(`<path d="M10 20 L20 36 L30 20Z" fill="#F6C06A" stroke="#b9853a" stroke-width="1.5"/><circle cx="14" cy="17" r="6" fill="#FFFFFF" stroke="#b9d9ef"/><circle cx="26" cy="17" r="6" fill="#FFB0C8"/><circle cx="20" cy="12" r="7" fill="#A9DBF7"/><circle cx="21" cy="6" r="2" fill="#e8556a"/>`),
      blanket: blank("#FFCF8A", "#c98a3a"),
      starblanket: blank("#5A5AB0", "#2e2e70", `<g fill="#FFE45C"><path d="M14 13 l1.2 2.6 2.8 .3 -2.1 1.9 .6 2.8 -2.5 -1.4 -2.5 1.4 .6 -2.8 -2.1 -1.9 2.8 -.3z"/><circle cx="26" cy="20" r="1.3"/><circle cx="18" cy="28" r="1.1"/><circle cx="28" cy="29" r="1.4"/></g>`),
      scarf: s(`<path d="M6 14 Q20 22 34 14 L34 20 Q20 28 6 20Z" fill="#E86A6A" stroke="#a33" stroke-width="1.3"/><path d="M24 22 L26 36 L31 35 L29 21Z" fill="#E86A6A" stroke="#a33" stroke-width="1.3"/><path d="M10 17 V22 M16 19 V24 M22 20 V25" stroke="#fff" stroke-width="2"/>`),
      bun: s(`<ellipse cx="20" cy="24" rx="14" ry="10" fill="#F2D2A0" stroke="#c49a5a" stroke-width="1.5"/><path d="M12 20 Q20 14 28 20" stroke="#c49a5a" stroke-width="1.3" fill="none"/><path d="M15 12 q2 -3 0 -6 M23 12 q2 -3 0 -6" stroke="#d9c8b8" stroke-width="1.6" fill="none"/>`),
      windbreak: s(`<rect x="6" y="10" width="7" height="24" rx="2" fill="#B88F5E"/><rect x="16.5" y="8" width="7" height="26" rx="2" fill="#C9A06A"/><rect x="27" y="10" width="7" height="24" rx="2" fill="#B88F5E"/><path d="M5 17 H35 M5 27 H35" stroke="#8a6a3a" stroke-width="2"/>`),
      burrow: s(`<path d="M3 34 Q6 12 20 12 Q34 12 37 34Z" fill="#9CC46A" stroke="#6a9a3a" stroke-width="1.5"/><path d="M12 34 Q12 22 20 22 Q28 22 28 34Z" fill="#4a3a2a"/>`),
      hat: s(`<path d="M8 28 Q8 10 20 10 Q32 10 32 28Z" fill="#8FC8F0" stroke="#3d8fd0" stroke-width="1.5"/><rect x="6" y="26" width="28" height="7" rx="3" fill="#fff" stroke="#3d8fd0" stroke-width="1.2"/><circle cx="20" cy="8" r="4.5" fill="#fff" stroke="#3d8fd0" stroke-width="1.2"/>`)
    };
  })();
  const WX_FOR = { rain: "rain", heat: "heat", snow: "snow", wind: "wind" };
  const WX_WORD = { rain: "the rain", heat: "the heat", snow: "the snow", wind: "the wind" };
  const BUBBLE = { huddle: "🌧️", shiver: "🥶", droop: "🥵", hide: "🍃", rest: "💤" };
  const MOOD_LINE = { calm: "A calm day at the sanctuary.", busy: "A busy weather day at the sanctuary!" };
  function curWeather() { return W.weatherAt(state, now()); }
  function timeText(ms) { return new Date(ms).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s/g, " ").toUpperCase(); }
  function dateText(ms) { return new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" }); }
  function musicScene() {
    const p = state.pet, e = curWeather();
    if (e) return "wx-" + e.type;
    const fam = p.stage === "egg" || p.stage === "gone" || !p.id ? null : P.PETS[p.id].family;
    return fam ? fam + "-" + p.stage : "nest";
  }

  // ---- the weather layer over the scene ----
  let wxKey = "";
  function buildWeatherLayer(e, outdoors) {
    const box = $("wx"), tint = $("wxTint"), sky = $("wxSky");
    box.innerHTML = ""; sky.innerHTML = "";
    const type = e ? e.type : "";
    $("scene").dataset.wx = type;
    tint.className = "wx-tint" + (type ? " t-" + type : "");
    $("weather").classList.toggle("dim", !!type && ["rain", "snow", "meteor"].includes(type));
    if (!type || !outdoors) return;
    const add = (cls, n, f) => { for (let i = 0; i < n; i++) { const d = document.createElement("i"); d.className = cls; f(d, i); box.appendChild(d); } };
    const r = Math.random;
    if (type === "rain") add("drop", 46, d => { d.style.left = r() * 104 + "%"; d.style.animationDelay = -r() * 1.2 + "s"; d.style.animationDuration = 0.7 + r() * 0.5 + "s"; d.style.opacity = 0.5 + r() * 0.5; });
    if (type === "rain") add("splash", 8, d => { d.style.left = r() * 100 + "%"; d.style.bottom = 2 + r() * 14 + "%"; d.style.animationDelay = -r() * 1.4 + "s"; });
    if (type === "snow") add("flake", 34, d => { d.style.left = r() * 100 + "%"; d.style.animationDelay = -r() * 9 + "s"; d.style.animationDuration = 6 + r() * 5 + "s"; const z = 4 + r() * 6; d.style.width = d.style.height = z + "px"; });
    if (type === "wind") {
      add("leaf", 12, d => { d.style.top = r() * 80 + "%"; d.style.animationDelay = -r() * 4 + "s"; d.style.animationDuration = 2.2 + r() * 2 + "s"; d.style.background = ["#7DBB6A", "#E9A46A", "#C9DC72", "#F2C230"][Math.floor(r() * 4)]; });
      add("gust", 6, d => { d.style.top = 10 + r() * 70 + "%"; d.style.animationDelay = -r() * 3 + "s"; d.style.animationDuration = 1.4 + r() * 1.4 + "s"; });
    }
    if (type === "heat") { add("haze", 3, (d, i) => { d.style.bottom = i * 12 + "%"; d.style.animationDelay = -i * 1.3 + "s"; }); sky.innerHTML = `<div class="sun-glow"></div>`; }
    if (type === "rainbow") sky.innerHTML = `<svg viewBox="0 0 400 328" preserveAspectRatio="xMidYMid slice"><g class="rb" fill="none" stroke-width="10" opacity=".75">${["#FF6B6B", "#FFB04A", "#FFE45C", "#7DD37A", "#6BB8FF", "#B08CF0"].map((c, i) => `<path d="M30 250 A170 170 0 0 1 370 250" stroke="${c}" transform="translate(0 ${i * 10}) scale(1 ${1 - i * 0.03})"/>`).join("")}</g></svg>`;
    if (type === "meteor") add("meteor", 7, d => { d.style.left = 20 + r() * 80 + "%"; d.style.top = r() * 30 + "%"; d.style.animationDelay = -r() * 4 + "s"; d.style.animationDuration = 2.6 + r() * 2.4 + "s"; });
    if (type === "meteor") add("star", 18, d => { d.style.left = r() * 100 + "%"; d.style.top = r() * 55 + "%"; d.style.animationDelay = -r() * 3 + "s"; });
  }

  // ---- what the pet does in the weather ----
  function renderWeather() {
    const p = state.pet, e = curWeather();
    const live = p.stage !== "egg" && p.stage !== "gone" && !!p.id;
    const key = (e ? e.id : "none") + ":" + (live ? "out" : "in") + ":" + p.stage;
    if (key !== wxKey) { wxKey = key; buildWeatherLayer(e, live); A.setScene(musicScene()); itemsKey = ""; itemsHiddenUntil = 0; }
    renderChip(e);
    const pet = $("pet"), prop = $("wxProp");
    const need = live ? W.needs(state) : null;
    const react = need && !p.asleep && !p.sick ? (need.bad && need.cover.done ? "snug" : need.reaction) : (e && e.rare && live && !p.asleep ? "gaze" : "");
    const cls = "wx-" + react;
    if (pet.dataset.wx !== cls) {
      ["wx-huddle", "wx-shiver", "wx-droop", "wx-bask", "wx-splash", "wx-snowman", "wx-windride", "wx-hide", "wx-chase", "wx-sway", "wx-play", "wx-snug", "wx-gaze", "wx-rest"].forEach(c => pet.classList.remove(c));
      if (react) pet.classList.add(cls);
      pet.dataset.wx = cls;
    }
    // little extras beside the pet: the item keeping it cosy, a snowman, a leaf to hide under
    const c = need ? need.cover : null;
    const coverItem = c && c.items.length ? c.items.find(k => W.ITEMS[k].kind === "main") || c.items[0] : null;
    const propKey = (coverItem || "") + "|" + (state.pet ? state.pet.stage : "") + "|" + (react === "snowman" ? "sm" : react === "hide" ? "leaf" : "");
    if (prop.dataset.k !== propKey) {
      prop.dataset.k = propKey;
      let h = "";
      if (coverItem) h += `<div class="cover-item ${W.ITEMS[coverItem].w} st-${state.pet ? state.pet.stage : "rookie"}">${LK.itemSVG(ITEM_SVG[coverItem])}</div>`;
      if (react === "snowman") h += `<svg class="snowman" viewBox="0 0 30 40"><circle cx="15" cy="29" r="10" fill="#fff" stroke="#b9d9ef"/><circle cx="15" cy="13" r="7" fill="#fff" stroke="#b9d9ef"/><circle cx="12.5" cy="12" r="1" fill="#333"/><circle cx="17.5" cy="12" r="1" fill="#333"/><path d="M15 14 l5 1.5 -5 1z" fill="#FF9A4D"/></svg>`;
      if (react === "hide") h += `<svg class="leafhide" viewBox="0 0 60 40"><path d="M4 34 Q10 4 56 6 Q50 36 4 34Z" fill="#7DBB6A" stroke="#4f8a3a" stroke-width="2"/><path d="M8 32 Q30 20 52 8" stroke="#4f8a3a" stroke-width="1.6" fill="none"/></svg>`;
      prop.innerHTML = h;
    }
    renderItems(need);
  }
  function renderChip(e) {
    const chip = $("wxChip");
    let t;
    if (e) { const left = Math.max(1, Math.ceil((e.end - now()) / G.MIN)); t = `${W.ICON[e.type]} ${W.NAME[e.type]}${e.rare ? "!" : ""} · ${left} min`; }
    else t = "🌤️ Forecast";
    if (chip.textContent !== t) chip.textContent = t;
  }

  // ---- items popping up around the pet ----
  let itemsKey = "", itemsHiddenUntil = 0;
  function itemChoices(need) {
    const owned = state.items.owned, type = need.type;
    const right = [];
    const ownedMains = need.mains.filter(k => owned[k]).concat(Object.keys(W.ITEMS).filter(k => W.ITEMS[k].special && owned[k] && W.ITEMS[k].w === type));
    if (ownedMains.length) right.push(...ownedMains.slice(0, 2)); else right.push(need.mains[0]);
    if (need.comfort && (owned[need.comfort] || need.fussy)) right.push(need.comfort);
    const wrongPool = Object.keys(W.ITEMS).filter(k => W.ITEMS[k].w !== type && !W.ITEMS[k].special);
    const ownedWrong = wrongPool.filter(k => owned[k]), otherWrong = wrongPool.filter(k => !owned[k] && W.ITEMS[k].kind === "main");
    const seed = W.hash(need.event.id);
    const pick = (arr, n) => arr.slice().sort((a, b) => (W.hash(a + seed) % 97) - (W.hash(b + seed) % 97)).slice(0, n);
    let wrong = pick(ownedWrong, 2); if (wrong.length < 2) wrong = wrong.concat(pick(otherWrong, 2 - wrong.length));
    const all = right.concat(wrong);
    return pick(all, all.length).map(k => ({ key: k, right: W.ITEMS[k].w === type, borrowed: !owned[k] }));
  }
  function renderItems(need) {
    const box = $("wxItems");
    const p = state.pet;
    const show = need && need.bad && !need.cover.done && now() >= itemsHiddenUntil && p.stage !== "gone";
    const key = show ? need.event.id + ":" + need.cover.items.join(",") : "";
    if (key === itemsKey) { if (show) placeItems(); return; }
    itemsKey = key; box.innerHTML = "";
    if (!show) return;
    const hints = state.items.hints || (state.items.hints = {});
    const glow = (hints[need.type] || 0) < 3;
    for (const it of itemChoices(need)) {
      if (need.cover.items.includes(it.key)) continue;
      const b = document.createElement("button");
      b.className = "wx-item" + (glow && it.right ? " glow" : "");
      b.dataset.k = it.key;
      b.setAttribute("aria-label", W.ITEMS[it.key].name + (it.borrowed ? " (borrowed from Skylar)" : ""));
      b.innerHTML = LK.itemSVG(ITEM_SVG[it.key]) + (it.borrowed ? `<span class="borrow">Skylar's</span>` : "");
      b.addEventListener("click", (ev) => { ev.stopPropagation(); giveItem(it.key); });
      b.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      box.appendChild(b);
    }
    placeItems();
  }
  function placeItems() {
    const btns = $("wxItems").children; const n = btns.length; if (!n) return;
    const left = parseFloat($("petWrap").style.left || "50");
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (0.15 + 0.7 * (n === 1 ? 0.5 : i / (n - 1)));
      const x = Math.max(9, Math.min(91, left - Math.cos(a) * 30));
      const y = 64 - Math.sin(a) * 40;
      btns[i].style.left = x + "%"; btns[i].style.top = y + "%";
    }
  }
  function giveItem(k) {
    if (overlayOpen) return;
    G.tick(state, now());
    const r = W.giveItem(state, k, now());
    save();
    say(r.msg);
    if (r.wrong) { A.play("refuse"); petAnim("act-refuse", 600); itemsHiddenUntil = now() + 90 * 1000; toast("Not quite. The items will pop up again soon.", 2600); }
    else if (r.ok) {
      A.play(r.done ? "sparkle" : "pop"); fx(r.done ? "💛" : "✨", r.done ? 3 : 1); petAnim("act-wiggle happy", 1100);
      if (r.done) { const h = state.items.hints || (state.items.hints = {}); const t = curWeather(); if (t) h[t.type] = (h[t.type] || 0) + 1; setTimeout(voice, 300); }
    }
    itemsKey = "dirty"; render();
  }

  // ---- weather happenings ----
  function weatherEvents(evs) {
    const q = [];
    const rare = evs.filter(e => e.type === "wxStart" && e.w.rare);
    // play the newest special event; older ones wait in the memories album
    if (rare.length) {
      const last = rare[rare.length - 1];
      const entry = (state.album || []).find(a => a.id === last.w.id);
      if (entry && !entry.seen) q.push(() => cutscene(entry, now() > entry.end));
    }
    for (const e of evs) {
      if (e.type === "wxStart" && !e.w.rare && now() < e.w.end) {
        const p = state.pet, live = p.id && p.stage !== "egg" && p.stage !== "gone";
        const f = live ? W.feel(p.id, e.w.type) : 0;
        A.play(e.w.type === "wind" ? "whoosh" : e.w.type === "rain" ? "splash" : "sparkle");
        if (live && f < 0) say(`${W.ICON[e.w.type]} ${W.NAME[e.w.type]}! ${p.id} doesn't like ${WX_WORD[e.w.type]}. Tap the right item to help it.`);
        else if (live && f > 0) say(`${W.ICON[e.w.type]} ${W.NAME[e.w.type]}! ${p.id} loves this weather.`);
        else say(`${W.ICON[e.w.type]} ${W.NAME[e.w.type]} at the sanctuary.`);
      }
      if (e.type === "wxEnd" && e.tokens) toast(`+${e.tokens} weather token${e.tokens > 1 ? "s" : ""} for helping through ${WX_WORD[e.w.type]}`, 3200);
      if (e.type === "wxEnd" && e.drop) q.push(() => itemScene(e.drop, `Found after the ${W.NAME[e.w.type].toLowerCase()}!`));
      if (e.type === "bonus") toast(`+${e.n} token${e.n > 1 ? "s" : ""} ${{ card: "for a new card in your book", evolve: "for growing up", care: "as a lucky thank-you for your care" }[e.why] || ""}`, 3200);
      if (e.type === "itemUnlocked") q.push(() => itemScene(e.key, "Unlocked with weather tokens!"));
    }
    return q;
  }
  function itemScene(k, line) {
    A.play("fanfare");
    const it = W.ITEMS[k];
    openOverlay(`<h2 style="text-align:center">New weather item!</h2>
      <div class="item-show">${LK.itemSVG(ITEM_SVG[k])}</div>
      <div class="evo-banner">${it.name}</div>
      <p style="text-align:center">${line} It helps in ${WX_WORD[it.w]}${it.kind === "comfort" ? " as a cosy treat" : ""}.</p>
      <div class="btn-row"><button class="btn" id="seeShelf">See the shelf</button><button class="btn primary" data-close>Lovely!</button></div>`);
    document.getElementById("seeShelf").addEventListener("click", () => { $("overlay").classList.add("hidden"); overlayOpen = false; openBook(null, "shelf"); });
  }

  // ---- the forecast (first visit each day) ----
  function forecastCard(auto) {
    const f = W.forecastText(now());
    state.wx.forecastDay = W.dayKey(now()); save();
    openOverlay(`<h2>${auto ? "Good day! " : ""}Today's weather</h2>
      <p>${MOOD_LINE[f.mood]}</p>
      <ul class="fc-list">${f.lines.map(l => `<li>${l}</li>`).join("") || "<li>🌤️ Clear skies all day</li>"}</ul>
      ${f.magic ? `<p class="fc-magic">✨ Skylar has a feeling something magical might happen ${f.magic}…</p>` : ""}
      <p class="fc-note">When the weather turns, items pop up around your pet. Pick the one that helps.</p>
      <div class="btn-row"><button class="btn primary" data-close>Thanks, Skylar</button></div>`);
  }

  // ---- special event scene: old friends come to watch the sky ----
  function cutscene(entry, missed) {
    entry.seen = true; save();
    const type = entry.type;
    const visitors = (entry.visitors || []).filter(id => P.PETS[id]);
    const host = entry.pet && P.PETS[entry.pet] ? entry.pet : null;
    // arrange: families sit together, friendly pets mingle
    const friendly = (id) => { const t = W.persona(id).tag; return !t || t === "cheeky" || t === "splashy"; };
    const groups = { fire: [], ice: [], spark: [], leaf: [] }, mixers = [];
    visitors.forEach(id => { (friendly(id) && W.hash(id + entry.id) % 2 ? mixers : groups[P.PETS[id].family]).push(id); });
    const order = [...groups.fire, ...groups.ice, ...groups.spark, ...groups.leaf];
    mixers.forEach((id, i) => order.splice(W.hash(id + i) % (order.length + 1), 0, id));
    const n = order.length;
    const rows = n <= 8 ? 1 : n <= 18 ? 2 : n <= 30 ? 3 : 4;
    const perRow = Math.ceil(n / rows);
    const size = Math.max(8.5, Math.min(19, 92 / Math.max(perRow, 4)));
    let html = "";
    order.forEach((id, i) => {
      const row = Math.floor(i / perRow), col = i % perRow, inRow = Math.min(perRow, n - row * perRow);
      const x = (col + 0.5) / inRow * 100;
      const y = 50 + row * (30 / rows) + (W.hash(id) % 5);
      const sz = size * (1 + row * 0.12);
      const per = W.persona(id);
      const fav = per.fav === type;
      const social = friendly(id);
      const act = fav ? "watch" : social ? ["nuzzle", "hop", "wave"][W.hash(id + type) % 3] : (W.hash(id) % 2 ? "wander" : "watch");
      const from = x < 50 ? "l" : "r";
      html += `<div class="vis ${act} from-${from}" style="left:${x}%;top:${y}%;width:${sz}%;--d:${(i % 12) * 0.12}s;z-index:${10 + row}">${LK.petSVG(id)}</div>`;
    });
    const hostHtml = host ? `<div class="vis host" style="left:50%;top:${rows > 2 ? 70 : 66}%;width:${Math.max(16, size * 1.5)}%;z-index:30">${LK.petSVG(host)}</div>` : "";
    const skyArt = type === "rainbow"
      ? `<svg class="cs-sky" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="csr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD6FF"/><stop offset="1" stop-color="#FFF4D6"/></linearGradient></defs><rect width="400" height="240" fill="url(#csr)"/>
          <g class="cs-rainbow" fill="none" stroke-width="9">${["#FF6B6B", "#FFB04A", "#FFE45C", "#7DD37A", "#6BB8FF", "#B08CF0"].map((c, i) => `<path pathLength="1" d="M${20 + i * 8} 190 A${180 - i * 8} ${160 - i * 8} 0 0 1 ${380 - i * 8} 190" stroke="${c}"/>`).join("")}</g>
          <g fill="#fff" opacity=".9"><ellipse cx="60" cy="190" rx="50" ry="16"/><ellipse cx="340" cy="190" rx="54" ry="16"/></g>
          <path d="M0 150 Q100 128 200 146 T400 140 V240 H0Z" fill="#9CCB6A"/><path d="M0 182 Q200 160 400 184 V240 H0Z" fill="#86B95A"/></svg>`
      : `<svg class="cs-sky" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="csm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A1A48"/><stop offset="1" stop-color="#5A4A8A"/></linearGradient></defs><rect width="400" height="240" fill="url(#csm)"/>
          <g fill="#fff">${Array.from({ length: 30 }, (_, i) => `<circle class="tw" style="animation-delay:${-(i % 7) * 0.4}s" cx="${(W.hash("s" + i) % 400)}" cy="${(W.hash("y" + i) % 120)}" r="${1 + (i % 3) * 0.5}"/>`).join("")}</g>
          <circle cx="330" cy="40" r="14" fill="#FFF6D0"/>
          <path d="M0 150 Q100 128 200 146 T400 140 V240 H0Z" fill="#3E5A6E"/><path d="M0 182 Q200 160 400 184 V240 H0Z" fill="#33505E"/></svg>
          <div class="cs-meteors">${Array.from({ length: 9 }, (_, i) => `<i style="left:${30 + (W.hash("m" + i) % 70)}%;top:${W.hash("t" + i) % 25}%;animation-delay:${2.6 + i * 0.85}s"></i>`).join("")}</div>`;
    const cap1 = type === "rainbow" ? "A rainbow over the sanctuary!" : "A meteor shower over the sanctuary!";
    const cap2 = n ? `${n} old friend${n > 1 ? "s" : ""} came to watch the sky together.` : "A magical moment at the sanctuary.";
    const prevScene = musicScene();
    A.setScene("wx-" + type);
    let done = false; const timers = [];
    const close = openOverlay(`<div class="cs-frame ${type}${missed ? " missed" : ""}" id="csFrame">
        ${skyArt}<div class="cs-crowd">${html}${hostHtml}</div>
        <div class="cs-hearts" id="csHearts"></div>
        ${missed ? `<div class="cs-missed"><div>You missed something special!</div><small>${dateText(entry.at)}, ${timeText(entry.at)}</small></div>` : ""}
      </div>
      <p class="cs-cap" id="csCap">${missed ? "" : cap1}</p>
      <div class="btn-row"><button class="btn primary hidden" id="csDone" data-close>${missed ? "So lovely!" : "Wonderful!"}</button></div>`,
    () => { done = true; timers.forEach(clearTimeout); A.setScene(prevScene === "wx-" + type ? musicScene() : musicScene()); }, "cut");
    const frame = document.getElementById("csFrame");
    const at = (ms, f) => timers.push(setTimeout(() => { if (!done) f(); }, ms + (missed ? 2600 : 0)));
    at(0, () => { frame.classList.add("go"); document.getElementById("csCap").textContent = cap1; A.play("sparkle"); });
    at(3500, () => { document.getElementById("csCap").textContent = cap2; const hb = document.getElementById("csHearts"); for (let i = 0; i < 12; i++) { const h = document.createElement("i"); h.textContent = i % 3 ? "💛" : "✨"; h.style.left = 8 + Math.random() * 84 + "%"; h.style.animationDelay = Math.random() * 2 + "s"; hb.appendChild(h); } A.play("purr"); });
    at(7000, () => { if (host) { const i = P.PETS[host]; A.voice(i.family, i.stage, i.branch); } });
    at(11000, () => { frame.classList.add("bye"); document.getElementById("csCap").textContent = "Time to go home. Everyone waves goodbye!"; A.play("goodbye"); });
    at(15000, () => { frame.classList.add("end"); document.getElementById("csCap").textContent = "Saved in your memories album. 📖"; document.getElementById("csDone").classList.remove("hidden"); });
  }

  // ---- what's new (returning players) ----
  function whatsNew(onDone) {
    openOverlay(`<h2>What's new in version 4</h2>
      <div class="new-badge">New: the plant family</div>
      <ul class="fc-list">
        <li>🌱 A fourth family: <b>plants</b>. Budlet grows into 3 champions and 9 ultimates. Give an egg lots of ☀️ <b>Sunbathe</b> to hatch one. Tapping the egg just makes it wobble.</li>
        <li>🎬 Every pet now eats, plays, grooms, washes, sleeps and wakes up in its own way. Some sleepwalk, and flyers float while they sleep.</li>
        <li>🪙 More ways to earn tokens: 1 for each weather you help through, 2 for each new card, 1 each time your pet grows up, and now and then a rare one for good care.</li>
        <li>☂️ Each weather's tokens unlock that weather's items, at 2, 4 and 6 tokens. Items you already have stay yours.</li>
        <li>👕 18 outfits: sunglasses, headphones, backpacks and rain boots, plus knight armour, a magic staff and a star glow for ultimates. Mix pieces on different body spots.</li>
        <li>⭐ The evolution message is now easier to read, in both looks.</li>
        <li>🔔 A heads-up 5 minutes before each weather, rainbows and meteor showers too. Turn on notifications in ⚙️ Settings.</li>
        <li>🐾 Your pet now stays in view during rainbows and meteor showers.</li>
      </ul>
      <div class="btn-row"><button class="btn primary" data-close>Let's go!</button></div>`, onDone);
  }

  // ---- heads-up 5 minutes before every weather, rainbows and meteor showers included (v4.0.2) ----
  // The weather plan is worked out from the date, so the game knows each start time ahead.
  // This runs while the game is open, or for a short while after switching away.
  const HEADS_UP = 5 * G.MIN;
  let headsUpTimer = null;
  function nextWeatherStart(t) {
    for (let d = 0; d < 3; d++) for (const e of W.dayPlan(t + d * 24 * G.HOUR).events) if (e.start > t) return e;
    return null;
  }
  function headsUpText(e) {
    const p = state.pet, who = p && p.id && p.stage !== "egg" && p.stage !== "gone" ? p.id : "";
    if (e.type === "rainbow") return "🌈 A rainbow is coming in 5 minutes!";
    if (e.type === "meteor") return "🌠 A meteor shower starts in 5 minutes!";
    return `${W.ICON[e.type]} ${W.NAME[e.type]} is coming in 5 minutes.${who ? ` Get ${who} ready!` : ""}`;
  }
  function scheduleHeadsUp() {
    clearTimeout(headsUpTimer);
    const t = now(), e = nextWeatherStart(t);
    if (!e) { headsUpTimer = setTimeout(scheduleHeadsUp, 30 * G.MIN); return; }
    const at = e.start - HEADS_UP, key = e.type + "@" + e.start;
    if (t >= at) {
      if (state.wx && state.wx.told !== key) {
        state.wx.told = key; save();
        const msg = headsUpText(e);
        toast(msg, 6000);
        if (state.notify) notify(msg, key);
      }
      headsUpTimer = setTimeout(scheduleHeadsUp, Math.max(1000, e.start - t + 1000));
    } else headsUpTimer = setTimeout(scheduleHeadsUp, Math.min(at - t + 200, 60 * 1000));
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) scheduleHeadsUp(); });
  function notify(body, tag) {
    try {
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const opts = { body, icon: "icons/icon-192.png", badge: "icons/icon-192.png", tag: "swc-wx-" + (tag || "note") };
      if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then(r => r.showNotification("Skylar's Wonder Creatures", opts)).catch(() => {});
      else new Notification("Skylar's Wonder Creatures", opts);
    } catch (e) { /* not supported here */ }
  }
  async function setNotify(on) {
    if (!on) { state.notify = false; save(); try { const r = await navigator.serviceWorker.ready; if (r.periodicSync) await r.periodicSync.unregister("swc-heads-up"); } catch (e) { /* ignore */ } return "off"; }
    if (!("Notification" in window)) return "unsupported";
    let perm = Notification.permission;
    try { if (perm === "default") perm = await Notification.requestPermission(); } catch (e) { perm = "denied"; }
    if (perm !== "granted") { state.notify = false; save(); return perm === "denied" ? "denied" : "unsupported"; }
    state.notify = true; save(); scheduleHeadsUp();
    // when installed, Chrome may also wake the app about once a day for a gentle heads-up
    try {
      const r = navigator.serviceWorker && await Promise.race([navigator.serviceWorker.ready, new Promise(res => setTimeout(() => res(null), 1500))]);
      if (r && r.periodicSync) { const st = await navigator.permissions.query({ name: "periodic-background-sync" }); if (st.state === "granted") { await r.periodicSync.register("swc-heads-up", { minInterval: 12 * G.HOUR }); return "background"; } }
    } catch (e) { /* not supported */ }
    return "open";
  }

  // ---- back button and swipe close the book and settings ----
  let navOpen = false, navClosing = false;
  function navPush() { if (navOpen) return; try { history.pushState({ swc: "panel" }, ""); navOpen = true; } catch (e) { navOpen = false; } }
  function navDone() { if (!navOpen) return; navOpen = false; if (!navClosing) { navClosing = true; try { history.back(); } catch (e) { /* ignore */ } setTimeout(() => { navClosing = false; }, 400); } }
  window.addEventListener("popstate", () => {
    if (pcIgnorePop) { pcIgnorePop = false; return; }
    if (pcOpen) { closePetCard(true); return; }
    if (navClosing) { navClosing = false; return; }
    if (navOpen) { navOpen = false; navClosing = true; const c = $("overlayBox").querySelector("[data-close]"); if (c && !c.classList.contains("hidden") && !$("overlay").classList.contains("hidden")) c.click(); navClosing = false; }
  });
  function swipeToClose(box) {
    let x0 = null, y0 = 0, t0 = 0;
    const start = (x, y) => { x0 = x; y0 = y; t0 = Date.now(); };
    const end = (x, y) => {
      if (x0 === null) return; let dx = x - x0, dy = y - y0; x0 = null;
      if (document.documentElement.classList.contains("rot")) { const t = dx; dx = dy; dy = t; }
      if (Math.abs(dx) > 70 && Math.abs(dy) < 60 && Date.now() - t0 < 700) { const c = box.querySelector("[data-close]"); if (c) c.click(); }
    };
    box.addEventListener("touchstart", e => { if (e.touches.length === 1 && !e.target.closest("input")) start(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    box.addEventListener("touchend", e => { const t = e.changedTouches[0]; if (t) end(t.clientX, t.clientY); }, { passive: true });
  }

  // ---- sideways: full-screen view with floating buttons ----
  function setControlsHidden(hide) {
    document.documentElement.classList.toggle("hideui", hide);
    $("tapCatch").classList.toggle("hidden", !hide);
    store.set("swc-hide-ui", hide ? "1" : "0");
  }
  $("uiToggle").addEventListener("click", () => { setControlsHidden(true); toast("Tap anywhere to bring the buttons back.", 2200); });
  // the tap that brings the buttons back is caught here, so it never reaches the pet
  $("tapCatch").addEventListener("pointerdown", (e) => e.stopPropagation());
  $("tapCatch").addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); setControlsHidden(false); });

  // ---------- Wandering ----------
  function wander() {
    const p = state.pet; const wrap = $("petWrap");
    if (p.stage === "egg" || p.stage === "gone" || p.asleep || busy || (ACTS && ACTS.busy($("pet")))) { if (p.stage === "egg") wrap.style.left = "50%"; return; }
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
    if (Math.random() < 0.1 + 0.08 * tr.jump) setTimeout(() => { if (busy || state.pet.asleep || state.pet.sick || (ACTS && ACTS.busy($("pet")))) return; const mv = pickMove(p.id); petAnim(mv, MOVES[mv]); }, 2600);
    placeItems();
  }

  // ---------- Test tools (7 taps on the version line, then the password) ----------
  function renderDebug() {
    const box = $("debug"); box.classList.remove("hidden");
    if (!box.dataset.built) {
      box.dataset.built = "1";
      const btns = [["+10 min", () => skip(10 * G.MIN)], ["+1 h", () => skip(G.HOUR)], ["+6 h", () => skip(6 * G.HOUR)], ["+24 h", () => skip(24 * G.HOUR)],
        ["Hatch now", () => { if (state.pet.stage === "egg") { state.pet.eggStart = now() - G.CFG.EGG_MS; tickNow(); } }],
        ["+50 growth", () => { state.pet.growth += 50; const r = G.act(state, "pet", {}, now()); handleEvents(r.events); save(); render(); }],
        ["Catch cold", () => { if (state.pet.stage !== "egg") { state.pet.sick = { kind: "cold", since: now(), medicated: false }; save(); render(); } }],
        ...["rain", "heat", "snow", "wind", "rainbow", "meteor"].map(w => [W.ICON[w] + " " + w, () => { W.clearForced(state, now()); G.tick(state, now()); W.force(state, w, now(), w === "rainbow" || w === "meteor" ? 15 : 20); tickNow(); }]),
        ["Clear weather", () => { W.clearForced(state, now()); tickNow(); }],
        ["+5 tokens", () => { const ev = []; W.addTokens(state, 5, "all"); W.unlockCheck(state, now(), ev); save(); handleEvents(ev); render(); }],
        ["Unlock all cards", () => { P.ORDER.forEach(id => { if (!state.collection[id]) state.collection[id] = new Date(now()).toISOString(); }); save(); }],
        ["🔒 Lock", () => { DEBUG = false; store.del("swc-tt"); $("debug").classList.add("hidden"); render(); toast("Test tools locked."); }],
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
    $("dbgInfo").textContent = `stage=${p.stage} id=${p.id} growth=${Math.round(p.growth)} egg=${JSON.stringify(p.eggScores)}\nstyle=${JSON.stringify(p.style)} champ=${JSON.stringify(p.champ)}\nmeters=${JSON.stringify(Object.fromEntries(Object.entries(p.meters).map(([k, v]) => [k, Math.round(v)])))} poops=${p.poops.length} sick=${p.sick ? p.sick.kind : "no"} asleep=${p.asleep} health=${Math.round(p.health)}\nweather=${curWeather() ? curWeather().type : "none"} tokens=${state.items.tokens} items=${Object.keys(state.items.owned).join(",")} album=${(state.album || []).length}\nult scores=${JSON.stringify(G.ultScores(p))} cards=${Object.keys(state.collection).length}`;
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
  // ---- turn button: sideways, upright, or follow the device ----
  let rotMode = store.get("swc-rotate") || "auto";
  if (!["auto", "land", "port"].includes(rotMode)) rotMode = "auto";
  // phones and tablets only (a touch-screen laptop with a mouse keeps its picture upright)
  const touchDevice = () => { if (typeof window.matchMedia === "function") { try { return window.matchMedia("(pointer: coarse)").matches; } catch (e) { /* fall through */ } } return (navigator.maxTouchPoints || 0) > 0; };
  function tryLock() {
    const so = window.screen && screen.orientation;
    if (!so) return Promise.resolve(false);
    if (rotMode === "auto") { try { if (so.unlock) so.unlock(); } catch (e) { /* ignore */ } return Promise.resolve(false); }
    if (!so.lock) return Promise.resolve(false);
    let p; try { p = so.lock(rotMode === "land" ? "landscape" : "portrait"); } catch (e) { return Promise.resolve(false); }
    return Promise.race([Promise.resolve(p).then(() => true, () => false), new Promise(r => setTimeout(() => r(false), 900))]);
  }
  function applyRotate(say) {
    fitScreen();
    tryLock().then(() => { fitScreen(); setTimeout(fitScreen, 450);
      if (!say) return;
      const turned = document.documentElement.classList.contains("rot");
      const msg = rotMode === "auto" ? "The game turns with your device again." :
        (rotMode === "land" ? "Sideways view" : "Upright view") + (fsEl() ? ", full screen." : ".") + (turned ? " Turn your device to match." : "") + (rotMode === "land" ? " Tap 🔄 again to go back." : "");
      toast(msg, 2400);
    });
  }
  let rotFirst = rotMode === "auto" ? null : rotMode;
  // each tap: first the other way round from now, then the opposite, then back to following the device
  // one tap: upright -> sideways and full screen together; tap again -> back to normal (leaves full screen, follows the device)
  $("btnRotate").addEventListener("click", () => {
    const nowLand = document.documentElement.classList.contains("land");
    if (rotMode === "auto") { rotMode = nowLand ? "port" : "land"; rotFirst = rotMode; }
    else { rotMode = "auto"; rotFirst = null; }
    store.set("swc-rotate", rotMode);
    // full screen first: most phones only let a page lock the screen's direction while it is full screen
    if (rotMode !== "auto" && touchDevice()) enterFs(true).then(() => applyRotate(true));
    else { if (rotMode === "auto") exitFs(true); applyRotate(true); }
  });

  // ---- true full screen (no browser bars) ----
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const fsCan = () => { const el = document.documentElement; return !!(el.requestFullscreen || el.webkitRequestFullscreen) && document.fullscreenEnabled !== false && document.webkitFullscreenEnabled !== false; };
  const appFull = () => { try { return window.matchMedia("(display-mode: fullscreen)").matches; } catch (e) { return false; } };
  let fsByUs = false, fsHinted = false;
  function enterFs(force) {
    if ((!force && store.get("swc-fs") === "0") || fsEl() || appFull() || !fsCan()) return Promise.resolve(false);
    const el = document.documentElement;
    try {
      const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: "hide" }) : el.webkitRequestFullscreen();
      fsByUs = true;
      return Promise.resolve(p).then(() => true, () => { fsByUs = false; return false; });
    } catch (e) { fsByUs = false; return Promise.resolve(false); }
  }
  function exitFs(always) {
    if (!fsEl() || (!fsByUs && !always)) { fsByUs = false; return; }
    fsByUs = false;
    try { const f = document.exitFullscreen || document.webkitExitFullscreen; const r = f && f.call(document); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ignore */ }
  }
  ["fullscreenchange", "webkitfullscreenchange"].forEach(t => document.addEventListener(t, () => { if (!fsEl()) fsByUs = false; setTimeout(fitScreen, 60); }));
  // browsers only allow full screen after a tap, so the first tap in the sideways view turns it on
  document.addEventListener("pointerup", () => {
    if (document.documentElement.classList.contains("land") && touchDevice()) enterFs();
  }, true);
  let wasLand = false;

  function fitScreen() {
    const de = document.documentElement, app = $("app");
    const rawW = window.innerWidth || 0, rawH = window.innerHeight || 0;
    if (!rawW || !rawH) return;
    const rawLand = rawW > rawH * 1.05;
    // the player's choice wins; on a phone or tablet the game turns its own picture if the device won't turn
    const want = rotMode === "land" ? true : rotMode === "port" ? false : rawLand;
    const rot = rotMode !== "auto" && touchDevice() && want !== (rawW > rawH);
    de.classList.toggle("rot", rot);
    de.classList.toggle("rot-cw", rot && want);
    de.classList.toggle("rot-ccw", rot && !want);
    const vw = rot ? rawH : rawW, vh = rot ? rawW : rawH;
    // held sideways (or a wide computer screen): full-screen pet view with floating buttons
    const land = want;
    de.classList.toggle("land", land);
    de.classList.remove("wide");
    if (land && !wasLand && touchDevice() && store.get("swc-fs") !== "0" && !fsEl() && !appFull() && fsCan() && !fsHinted) { fsHinted = true; setTimeout(() => { if (!fsEl()) toast("Tap anywhere to go full screen.", 2600); }, 300); }
    if (!land && wasLand && rotMode === "auto") exitFs();
    if (!land) fsHinted = false;
    wasLand = land;
    if (!land) { setControlsHidden(false); $("uiToggle").classList.add("hidden"); }
    else { $("uiToggle").classList.remove("hidden"); if (store.get("swc-hide-ui") === "1") setControlsHidden(true); }
    if (land) {
      const z = Math.max(0.62, Math.min(2.2, Math.min(vh / 560, vw / 900)));
      de.style.setProperty("--z", z.toFixed(3));
      // the pet keeps the same size compared with the height of the screen
      de.style.setProperty("--pwf", Math.min(1, (vh / 0.82) / vw).toFixed(3));
      placeItems();
      return;
    }
    de.style.setProperty("--pwf", "1");
    de.style.setProperty("--z", "1");
    const baseW = 480 + 24;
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
  // seven quick taps on the version line ask for the test tools password
  let creditTaps = 0, creditLast = 0;
  $("credit").addEventListener("click", () => {
    const t = Date.now();
    creditTaps = t - creditLast < 1500 ? creditTaps + 1 : 1; creditLast = t;
    if (creditTaps < 7) return;
    creditTaps = 0;
    if (DEBUG) { toast("Test tools are already open."); return; }
    askTestPassword();
  });
  async function testHash(pw) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(pw), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: enc.encode(TEST_TOOLS_SALT), iterations: TEST_TOOLS_ROUNDS }, key, 256);
    return [...new Uint8Array(bits)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function askTestPassword() {
    const close = openOverlay(`<h2>🔒 Locked</h2>
      <form id="ttForm" autocomplete="off"><input id="ttPw" type="password" class="tt-input" aria-label="Password" autocomplete="off"></form>
      <p id="ttMsg" class="set-note hidden"></p>
      <div class="btn-row"><button class="btn" data-close>Cancel</button><button id="ttGo" class="btn primary">Open</button></div>`, null, "tt", true);
    const pw = document.getElementById("ttPw"), msg = document.getElementById("ttMsg"), go = document.getElementById("ttGo");
    let busy = false;
    const tryIt = async (ev) => {
      if (ev) ev.preventDefault();
      if (busy) return;
      busy = true; go.disabled = true; msg.classList.add("hidden");
      let ok = false, h = "";
      try { if (TEST_TOOLS_HASH && pw.value) { h = await testHash(pw.value); ok = h === TEST_TOOLS_HASH; } } catch (e) { ok = false; }
      pw.value = "";
      if (ok) {
        store.set("swc-tt", h); DEBUG = true;
        close(); toast("Test tools are under the buttons.");
      } else {
        await new Promise(r => setTimeout(r, 800));
        msg.textContent = "That didn't open anything."; msg.classList.remove("hidden");
      }
      busy = false; go.disabled = false;
    };
    document.getElementById("ttForm").addEventListener("submit", tryIt);
    go.addEventListener("click", tryIt);
    setTimeout(() => pw.focus(), 50);
  }
  buildMeters();
  const awayGap = now() - (state.lastTick || now());
  const startEvents = G.tick(state, now());
  save();
  render();
  idleLine();
  applyRotate(false);

  // Music starts as soon as the browser allows it. Most browsers wait for a
  // first tap, so a "Tap to start" screen catches that tap.
  function startGame() {
    A.set(state.sound);
    const firstToday = state.wx.forecastDay !== W.dayKey(now());
    if (!state.introSeen) { intro(); state.wx.forecastDay = W.dayKey(now()); }
    else if (state.seenVersion !== "4") { overlayQueue.push(() => whatsNew(() => { state.seenVersion = "4"; save(); })); if (!overlayOpen) nextOverlay(); }
    if (state.introSeen && firstToday) { overlayQueue.push(() => forecastCard(true)); if (!overlayOpen) nextOverlay(); }
    if (awayGap > 10 * G.MIN) awaySummary(startEvents, awayGap);
    handleEvents(startEvents);
    scheduleHeadsUp();
  }
  function showStartScreen() {
    const el = document.createElement("div");
    el.id = "startScreen"; el.className = "start-screen";
    el.innerHTML = `<div class="start-box"><div class="start-egg">${LK.eggSVG(false)}</div>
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
