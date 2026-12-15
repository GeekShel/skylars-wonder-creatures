/* Skylar's Wonder Creatures v3: looks.
   - Two themes: "classic" (the original bright look) and "td" (3D look: soft shading, light and shadow).
   - Outfits: players buy them with weather tokens and choose what their pet wears.
     No outfits for eggs or rookies. Common ones from champion up; special ones for ultimates only.
     Each piece is fitted to the pet it is on, using where that pet's face and body are. */
(function (root) {
  "use strict";
  const P = root.SWC_PETS || (typeof require !== "undefined" ? require("./pets.js") : null);
  const U = root.SWC_ULTS || (typeof require !== "undefined" ? require("./ults.js") : null);
  const f1 = n => (Math.round(n * 10) / 10).toFixed(1);
  const L = 'class="o"';
  const DARK = "#3a2a2a";

  let theme = "classic";
  let uidN = 0;
  function setTheme(t) { theme = t === "td" ? "td" : "classic"; }
  function getTheme() { return theme; }

  // ---------- colour helpers ----------
  function hex6(h) { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map(c => c + c).join(""); return h.toUpperCase(); }
  function shade(h, f) { // f>0 lighter, f<0 darker
    const n = parseInt(hex6(h), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = f > 0 ? 255 : 0, a = Math.abs(f);
    r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
  }

  // ---------- where each pet's face and body are (for fitting outfits) ----------
  const ANCHOR = {};
  function anchorOf(id) {
    if (ANCHOR[id]) return ANCHOR[id];
    const p = P.PETS[id];
    let a = null;
    if (p.stage === "champ") a = { face: { x: 0, y: -13, r: 16 }, body: { kind: "biped", x: 0, y: 13, rx: 15, ry: 13, s: 1 }, upright: true };
    else if (p.stage === "ult") { const r = U.drawUlt(id).info; a = { face: r.face, body: r.body, upright: !r.body || r.body.kind === "biped" }; }
    if (a && FIT[id]) Object.assign(a, FIT[id]);
    return (ANCHOR[id] = a);
  }
  // Per-pet tweaks after checking each one by eye: [dx, dy, scale] or false when that slot doesn't fit.
  const FIT = {
    Cinder: { back: false, body: false },
    Twinkle: { back: false, body: false },
    Misty: { back: false, body: false },
    Dreamy: { back: false, body: false },
    Glowy: { back: false, body: false },
    Smudge: { neck: [0, 6, 1] },
  };

  // ---------- outfit pieces ----------
  // slot: head, neck, body or back. tier: common (champion and up) or special (ultimates only).
  const OUTFITS = {
    cap: { name: "Red cap", slot: "head", tier: "common", cost: 4 },
    goggles: { name: "Flying goggles", slot: "head", tier: "common", cost: 5 },
    flowers: { name: "Flower crown", slot: "head", tier: "common", cost: 5 },
    scarf: { name: "Knitted scarf", slot: "neck", tier: "common", cost: 4 },
    bowtie: { name: "Bow tie", slot: "neck", tier: "common", cost: 3 },
    hoodie: { name: "Cosy hoodie", slot: "body", tier: "common", cost: 6 },
    crown: { name: "Royal crown", slot: "head", tier: "special", cost: 10 },
    wizard: { name: "Star wizard hat", slot: "head", tier: "special", cost: 8 },
    halo: { name: "Glowing halo", slot: "head", tier: "special", cost: 9 },
    medal: { name: "Hero medal", slot: "neck", tier: "special", cost: 7 },
    cape: { name: "Hero cape", slot: "back", tier: "special", cost: 8 },
  };
  const ORDER = Object.keys(OUTFITS);
  const SLOTS = ["head", "neck", "body", "back"];

  // Can this pet wear this piece?
  function fits(id, key) {
    const o = OUTFITS[key], p = id && P.PETS[id];
    if (!o || !p || p.stage === "rookie") return false;
    if (o.tier === "special" && p.stage !== "ult") return false;
    const a = anchorOf(id); if (!a || !a.face) return false;
    if (a[o.slot] === false) return false;
    if (o.slot === "body" && !a.body) return false;
    return true;
  }
  function why(id, key) {
    const o = OUTFITS[key], p = id && P.PETS[id];
    if (!p) return "No pet yet";
    if (p.stage === "rookie") return "From champion";
    if (o.tier === "special" && p.stage !== "ult") return "Ultimates only";
    return "Doesn't fit " + id;
  }

  const T = (x, y, k, inner) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(+k).toFixed(3)})">${inner}</g>`;
  function tweak(a, slot) { const t = a[slot]; return Array.isArray(t) ? t : [0, 0, 1]; }
  function headAt(a) { const f = a.face, [dx, dy, sc] = tweak(a, "head"); return { x: f.x + dx, y: f.y - f.r * 0.88 + dy, k: f.r / 16 * sc }; }
  function neckAt(a) { const f = a.face, [dx, dy, sc] = tweak(a, "neck"); return { x: f.x + dx, y: f.y + f.r * 0.9 + dy, k: f.r / 16 * sc }; }

  // Pieces drawn in local units: head pieces sit with 0 at the top of the head, neck pieces at the chin.
  const DRAW = {
    cap: () => `<path d="M-14 5 Q-13 -10 0 -10 Q13 -10 14 5Z" fill="#E0485A" ${L}/><path d="M4 3 Q19 1 24 6 Q15 8 4 6Z" fill="#C8323A" ${L}/><circle cx="0" cy="-10" r="2" fill="#C8323A"/><path d="M-6 -7 Q-2 -2 -3 3" stroke="#fff" stroke-width="1" fill="none" opacity=".6"/>`,
    goggles: () => `<path d="M-17 9 Q0 -1 17 9" stroke="#6b4a3a" stroke-width="2.6" fill="none"/>` + [-1, 1].map(d => `<circle cx="${d * 6.5}" cy="4" r="5" fill="#8FD8FF" stroke="#6b4a3a" stroke-width="2"/><path d="M${d * 6.5 - 2} 2 l2.5 -1.5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`).join(""),
    flowers: () => [[-11, 5, "#FFB3CC"], [-5.5, 2, "#FFFFFF"], [0, 1, "#FFB3CC"], [5.5, 2, "#FFFFFF"], [11, 5, "#FFB3CC"]].map(([x, y, c]) => `<g transform="translate(${x} ${y})">` + [0, 1, 2, 3, 4].map(k => `<circle cx="${f1(2.2 * Math.cos(k * 1.256))}" cy="${f1(2.2 * Math.sin(k * 1.256))}" r="1.8" fill="${c}" stroke="#8a6a5a" stroke-width=".4"/>`).join("") + `<circle r="1.2" fill="#FFE07A"/></g>`).join("") + `<path d="M-13 6 Q0 -1 13 6" stroke="#5aa05a" stroke-width="1.2" fill="none"/>`,
    crown: () => `<path d="M-10 5 L-11 -6 L-5.5 -1 L0 -11 L5.5 -1 L11 -6 L10 5Z" fill="#F2C230" stroke="#9a7410" stroke-width="0.8" stroke-linejoin="round"/><rect x="-10.5" y="2" width="21" height="3.5" rx="1" fill="#E0B020" stroke="#9a7410" stroke-width="0.6"/><circle cx="0" cy="3.7" r="1.6" fill="#E0485A"/><circle cx="-6" cy="3.7" r="1.2" fill="#3E6FD8"/><circle cx="6" cy="3.7" r="1.2" fill="#3E6FD8"/><circle cx="0" cy="-11" r="1.4" fill="#FFF2C0"/><circle cx="-11" cy="-6" r="1.2" fill="#FFF2C0"/><circle cx="11" cy="-6" r="1.2" fill="#FFF2C0"/>`,
    wizard: () => `<path d="M-12 5 L-2 -27 Q2 -33 7 -28 Q4 -27 3 -24 L12 5Z" fill="#6A4AB0" ${L} stroke-linejoin="round"/><ellipse cx="0" cy="5" rx="18" ry="4" fill="#5A3A9A" ${L}/><path d="M-11 1 Q0 -2 11 1" stroke="#FFE07A" stroke-width="2" fill="none"/>` + [[-3, -8, 2.6], [3, -16, 1.8], [-1, -2, 1.4]].map(([x, y, r]) => `<path d="M${x} ${f1(y - r)} L${f1(x + r * .3)} ${f1(y - r * .3)} L${f1(x + r)} ${y} L${f1(x + r * .3)} ${f1(y + r * .3)} L${x} ${f1(y + r)} L${f1(x - r * .3)} ${f1(y + r * .3)} L${f1(x - r)} ${y} L${f1(x - r * .3)} ${f1(y - r * .3)}Z" fill="#FFE07A"/>`).join(""),
    halo: () => `<ellipse class="lamp" cx="0" cy="-9" rx="12" ry="3.6" fill="none" stroke="#FFE07A" stroke-width="2.6"/><ellipse cx="0" cy="-9" rx="12" ry="3.6" fill="none" stroke="#FFF8D0" stroke-width="0.9"/>` + [[-17, -13], [16, -15]].map(([x, y]) => `<path class="twinkle" d="M${x} ${y - 3} L${x + 0.9} ${y - 0.9} L${x + 3} ${y} L${x + 0.9} ${y + 0.9} L${x} ${y + 3} L${x - 0.9} ${y + 0.9} L${x - 3} ${y} L${x - 0.9} ${y - 0.9}Z" fill="#FFE07A"/>`).join(""),
    scarf: () => `<path d="M-15 -3 Q0 5 15 -3 L14 2.5 Q0 11 -14 2.5Z" fill="#E0485A" ${L}/><path d="M-9 -0.5 l0 5 M-2 1 l0 5.5 M5 0.5 l0 5.5 M11 -1 l0 4.5" stroke="#fff" stroke-width="1.8"/><path d="M6 3 L10 17 L16 16 L13 2Z" fill="#E0485A" ${L}/><path d="M8 8 l5 -1 M9 12.5 l5 -1" stroke="#fff" stroke-width="1.8"/>`,
    bowtie: () => `<path d="M0 1 L-8 -3.5 L-8 5.5Z" fill="#E0485A" ${L}/><path d="M0 1 L8 -3.5 L8 5.5Z" fill="#E0485A" ${L}/><circle cx="0" cy="1" r="2.3" fill="#C8323A" ${L}/>`,
    medal: () => `<path d="M-6 -2 L-2 9 L2 9 L6 -2 L2 -2 L0 4 L-2 -2Z" fill="#3E6FD8" stroke="#2a4a9a" stroke-width="0.6"/><circle cx="0" cy="12" r="5" fill="#F2C230" stroke="#9a7410" stroke-width="0.8"/><path d="M0 9 L0.9 11.1 L3 11.2 L1.4 12.6 L1.9 14.8 L0 13.6 L-1.9 14.8 L-1.4 12.6 L-3 11.2 L-0.9 11.1Z" fill="#FFF2C0"/>`,
  };
  function hoodie(b) {
    const { x, y, rx, ry } = b, c = "#4FA8F0", c2 = "#3A8FD8";
    if (b.kind === "quad") {
      return `<path d="M${f1(x - rx * 0.86)} ${f1(y - ry * 0.35)} Q${f1(x)} ${f1(y - ry * 1.35)} ${f1(x + rx * 0.86)} ${f1(y - ry * 0.35)} L${f1(x + rx * 0.9)} ${f1(y + ry * 0.4)} Q${f1(x)} ${f1(y + ry * 0.75)} ${f1(x - rx * 0.9)} ${f1(y + ry * 0.4)}Z" fill="${c}" ${L}/>` +
        `<path d="M${f1(x - rx * 0.88)} ${f1(y + ry * 0.3)} Q${f1(x)} ${f1(y + ry * 0.65)} ${f1(x + rx * 0.88)} ${f1(y + ry * 0.3)}" stroke="#fff" stroke-width="${f1(1.6 * b.s)}" fill="none" stroke-dasharray="${f1(3 * b.s)} ${f1(2 * b.s)}"/>` +
        `<circle cx="${f1(x)}" cy="${f1(y - ry * 0.35)}" r="${f1(3 * b.s)}" fill="#FFE07A" stroke="#a07a10" stroke-width="0.6"/>`;
    }
    return `<ellipse cx="${f1(x)}" cy="${f1(y + ry * 0.04)}" rx="${f1(rx * 1.05)}" ry="${f1(ry * 1.04)}" fill="${c}" ${L}/>` +
      `<path d="M${f1(x - rx * 0.55)} ${f1(y + ry * 0.38)} Q${f1(x)} ${f1(y + ry * 0.62)} ${f1(x + rx * 0.55)} ${f1(y + ry * 0.38)} L${f1(x + rx * 0.48)} ${f1(y + ry * 0.88)} Q${f1(x)} ${f1(y + ry * 1.0)} ${f1(x - rx * 0.48)} ${f1(y + ry * 0.88)}Z" fill="${c2}" ${L}/>` +
      `<ellipse cx="${f1(x)}" cy="${f1(y - ry * 0.9)}" rx="${f1(rx * 0.85)}" ry="${f1(ry * 0.36)}" fill="${c2}" ${L}/>` +
      `<path d="M${f1(x - rx * 0.2)} ${f1(y - ry * 0.7)} l${f1(-rx * 0.05)} ${f1(ry * 0.6)} M${f1(x + rx * 0.2)} ${f1(y - ry * 0.7)} l${f1(rx * 0.05)} ${f1(ry * 0.6)}" stroke="#fff" stroke-width="1.2" stroke-linecap="round"/>`;
  }
  const CAPE = "#C8323A", CAPE_IN = "#3E6FD8", TRIM = "#F2C230";
  function capeBehind(a) { // hangs from the neck behind an upright pet
    const n = neckAt(a), w = a.body && a.body.kind === "biped" ? a.body.rx * 1.05 : a.face.r * 1.05;
    const top = n.y - 2 * n.k, bottom = 29;
    if (bottom - top < 10) return "";
    const p = (k) => `M${f1(n.x - w * 0.55 * k)} ${f1(top)} Q${f1(n.x - w * 1.35 * k)} ${f1((top + bottom) / 2)} ${f1(n.x - w * 1.3 * k)} ${f1(bottom)} Q${f1(n.x)} ${f1(bottom + 4)} ${f1(n.x + w * 1.3 * k)} ${f1(bottom)} Q${f1(n.x + w * 1.35 * k)} ${f1((top + bottom) / 2)} ${f1(n.x + w * 0.55 * k)} ${f1(top)}Z`;
    return `<g class="cape"><path d="${p(1)}" fill="${CAPE}" ${L} stroke-linejoin="round"/><path d="${p(0.82)}" fill="${CAPE_IN}" fill-opacity="0.35"/></g>`;
  }
  function capeOnBack(b) { // drapes over a four-legged pet's back
    const { x, y, rx, ry, s } = b;
    return `<path d="M${f1(x - rx * 0.62)} ${f1(y - ry * 0.8)} Q${f1(x)} ${f1(y - ry * 1.18)} ${f1(x + rx * 0.5)} ${f1(y - ry * 0.85)} L${f1(x + rx * 0.62)} ${f1(y + ry * 0.2)} Q${f1(x)} ${f1(y + ry * 0.42)} ${f1(x - rx * 0.72)} ${f1(y + ry * 0.12)}Z" fill="${CAPE}" ${L} stroke-linejoin="round"/>` +
      `<path d="M${f1(x + rx * 0.6)} ${f1(y + ry * 0.14)} Q${f1(x)} ${f1(y + ry * 0.36)} ${f1(x - rx * 0.7)} ${f1(y + ry * 0.06)}" stroke="${TRIM}" stroke-width="${f1(2 * s)}" fill="none"/>` +
      `<circle cx="${f1(x - rx * 0.6)} " cy="${f1(y - ry * 0.75)}" r="${f1(2.6 * s)}" fill="${TRIM}" stroke="#9a7410" stroke-width="0.6"/>`;
  }
  const clasp = (a) => { const n = neckAt(a); return `<circle cx="${f1(n.x)}" cy="${f1(n.y)}" r="${f1(2.6 * n.k)}" fill="${TRIM}" stroke="#9a7410" stroke-width="0.6"/>`; };

  // Build the three outfit layers (behind, on the body, on top) for this pet.
  function layers(id, worn) {
    const a = anchorOf(id); if (!a || !worn) return null;
    const on = {}; for (const s of SLOTS) { const k = worn[s]; if (k && fits(id, k)) on[s] = k; }
    if (!Object.keys(on).length) return null;
    const quad = a.body && a.body.kind === "quad";
    const behind = on.back && !quad ? capeBehind(a) : "";
    let body = on.body ? hoodie(a.body) : "";
    if (on.back && quad) body += capeOnBack(a.body);
    let front = "";
    if (on.back && !quad) front += clasp(a);
    if (on.neck) { const n = neckAt(a); front += T(n.x, n.y, n.k, DRAW[on.neck]()); }
    if (on.head) { const h = headAt(a); front += T(h.x, h.y, h.k, DRAW[on.head]()); }
    return { behind, body, front };
  }

  // Small picture of one piece for the outfit list
  function pieceSVG(key) {
    const o = OUTFITS[key];
    const inner = o.slot === "body" ? hoodie({ kind: "biped", x: 0, y: 0, rx: 13, ry: 11, s: 1 })
      : o.slot === "back" ? `<path d="M-7 -12 Q-17 0 -16 14 Q0 18 16 14 Q17 0 7 -12Z" fill="${CAPE}" ${L}/><path d="M-5 -11 Q-13 0 -12.5 12 Q0 15 12.5 12 Q13 0 5 -11Z" fill="${CAPE_IN}" fill-opacity="0.35"/><circle cx="0" cy="-12" r="2.6" fill="${TRIM}" stroke="#9a7410" stroke-width="0.6"/>`
        : T(0, o.slot === "head" ? 6 : -4, 1.15, DRAW[key]());
    return finish(`<svg class="piece-svg" viewBox="-24 -26 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${STYLE}<g>${inner}</g></svg>`, true);
  }

  // ---------- 3D look ----------
  // Rounded, shaded toy-figure look: soft light from the top left, gentle shadows. Drawn, not real 3D, so it stays quick.
  const STYLE = '<style>.o{stroke:#8a6a5a;stroke-width:0.9}.eyec{display:none}.sickface{display:none}</style>';
  const STYLE_TD = '<style>.o{stroke:#3a2a4a;stroke-opacity:.22;stroke-width:0.7}.eyec{display:none}.sickface{display:none}</style>';
  const num = (t, k) => { const m = t.match(new RegExp("\\s" + k + '="(-?[\\d.]+)"')); return m ? parseFloat(m[1]) : null; };
  // pets: rounded shading on every outlined shape, glossy eyes, a highlight on round shapes
  function threeD(inner, uid, opts) {
    const defs = {};
    const grad = (c) => {
      const k = uid + "g" + hex6(c);
      if (!defs[k]) defs[k] = `<radialGradient id="${k}" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="${shade(c, 0.55)}"/><stop offset=".45" stop-color="#${hex6(c)}"/><stop offset="1" stop-color="${shade(c, -0.32)}"/></radialGradient>`;
      return k;
    };
    inner = inner.replace(/<(ellipse|circle|path|rect|polygon)\b[^>]*>/g, (t, tag) => {
      const m = t.match(/\sfill="(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3})"/);
      if (!m) return t;
      const fill = m[1], outlined = t.includes('class="o"'), eye = tag === "ellipse" && hex6(fill) === "3A2A2A";
      if (!outlined && !eye && !(opts && opts.all)) return t;
      let out = t.replace(m[0], ` fill="url(#${grad(fill)})"`);
      if (outlined && (tag === "ellipse" || tag === "circle") && !t.includes("transform")) {
        const rx = num(t, tag === "circle" ? "r" : "rx"), ry = num(t, tag === "circle" ? "r" : "ry"), cx = num(t, "cx"), cy = num(t, "cy");
        if (rx >= 7) out += `<ellipse cx="${f1(cx - rx * 0.32)}" cy="${f1(cy - ry * 0.48)}" rx="${f1(rx * 0.32)}" ry="${f1(ry * 0.17)}" fill="#fff" fill-opacity="0.55" filter="url(#${uid}bl)"/>`;
      }
      return out;
    });
    defs[uid + "bl"] = `<filter id="${uid}bl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>`;
    defs[uid + "ds"] = `<filter id="${uid}ds" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="2.4" flood-color="#3a2a4a" flood-opacity="0.3"/></filter>`;
    return { defs: Object.values(defs).join(""), inner };
  }
  // scenes and items: every solid colour gets a soft top-to-bottom (scenes) or round (items) light
  function shadeAll(svg, uid, round) {
    const defs = {};
    svg = svg.replace(/<(ellipse|circle|path|rect|polygon|g)\b[^>]*>/g, (t) => t.replace(/\sfill="(#[0-9A-Fa-f]{6}|#[0-9A-Fa-f]{3})"/, (m, c) => {
      const k = uid + hex6(c);
      if (!defs[k]) defs[k] = round
        ? `<radialGradient id="${k}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${shade(c, 0.45)}"/><stop offset=".5" stop-color="#${hex6(c)}"/><stop offset="1" stop-color="${shade(c, -0.25)}"/></radialGradient>`
        : `<linearGradient id="${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c, 0.28)}"/><stop offset=".55" stop-color="#${hex6(c)}"/><stop offset="1" stop-color="${shade(c, -0.2)}"/></linearGradient>`;
      return ` fill="url(#${k})"`;
    }));
    return svg.replace(/(<svg\b[^>]*>)/, `$1<defs>${Object.values(defs).join("")}</defs>`);
  }
  function finish(svg, round) { return theme === "td" ? shadeAll(svg, "s" + (++uidN) + "_", round) : svg; }

  // ---------- drawing a pet ----------
  // opts.outfit: what the pet is wearing ({head, neck, body, back}); opts.cls: extra class
  function petSVG(id, opts) {
    opts = opts || {};
    const p = P.PETS[id];
    const lay = opts.outfit ? layers(id, opts.outfit) : null;
    let body;
    if (p.stage === "ult") {
      body = U.drawUlt(id, lay ? { behind: () => lay.behind, body: () => lay.body, front: () => lay.front } : null).svg;
    } else {
      body = P.critter(0, 0, p.stage, P.SOFT[p.family], p.acc, p.feats, p.branch, lay);
      if (lay) body += lay.front;
    }
    const cls = "pet-svg" + (opts.cls ? " " + opts.cls : "");
    const open = `<svg class="${cls}" viewBox="-66 -74 132 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${p.id}">`;
    if (theme !== "td") return `${open}${STYLE}<g class="body">${body}</g></svg>`;
    const uid = "p" + (++uidN) + "_";
    // swap the flat ground shadow for a soft round one
    body = body.replace(/<ellipse cx="0\.0" cy="31\.0" rx="[\d.]+" ry="4\.5" fill="#000000" fill-opacity="0\.13"\/>/, "");
    const t = threeD(body, uid);
    return `${open}${STYLE_TD}<defs>${t.defs}<radialGradient id="${uid}gs"><stop offset="0" stop-color="#000" stop-opacity=".26"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><ellipse cx="0" cy="${p.stage === "rookie" ? 19 : 31}" rx="${p.stage === "ult" ? 38 : 26}" ry="6" fill="url(#${uid}gs)"/><g class="body" filter="url(#${uid}ds)">${t.inner}</g></svg>`;
  }
  function eggSVG(crack) {
    const svg = P.eggSVG(crack);
    if (theme !== "td") return svg;
    const uid = "e" + (++uidN) + "_";
    return shadeAll(svg.replace('fill="#FFF6E8" stroke="#8a6a5a" stroke-width="1"', `fill="#FFF6E8" stroke="#8a6a5a" stroke-width="0.6" stroke-opacity="0.5" filter="url(#${uid}ds)"`)
      .replace(/(<svg\b[^>]*>)/, `$1<defs><filter id="${uid}ds" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="2.4" flood-color="#3a2a4a" flood-opacity="0.3"/></filter></defs>`), uid, true);
  }
  function sceneSVG(svg) { return theme === "td" ? shadeAll(svg, "b" + (++uidN) + "_", false) : svg; }
  function itemSVG(svg) { return theme === "td" ? shadeAll(svg, "i" + (++uidN) + "_", true) : svg; }

  const api = { setTheme, getTheme, OUTFITS, ORDER, SLOTS, fits, why, anchorOf, layers, pieceSVG, petSVG, eggSVG, sceneSVG, itemSVG, shade };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SWC_LOOKS = api;
})(typeof window !== "undefined" ? window : globalThis);
