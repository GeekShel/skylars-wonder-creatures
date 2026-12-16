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
    if (p.stage === "champ") a = { face: { x: 0, y: -13, r: 16 }, body: { kind: "biped", x: 0, y: 13, rx: 15, ry: 13, s: 1, feet: [-1, 1].map(d => ({ x: d * 7.5, y: 28.2, w: 5 })) }, upright: true };
    else if (p.stage === "ult") { const r = U.drawUlt(id).info; a = { face: r.face, body: r.body, upright: !r.body || r.body.kind === "biped" }; }
    if (a && FIT[id]) Object.assign(a, FIT[id]);
    return (ANCHOR[id] = a);
  }
  // Per-pet tweaks after checking each one by eye: [dx, dy, scale] or false when that spot doesn't fit.
  const FIT = {
    Cinder: { back: false, body: false, feet: false },
    Twinkle: { back: false, body: false, feet: false },
    Misty: { back: false, body: false, feet: false },
    Dreamy: { back: false, body: false, feet: false },
    Glowy: { back: false, body: false, feet: false },
    Smudge: { neck: [0, 6, 1] },
    Fernwhisp: { back: false, body: false, feet: false },
    Mooncap: { back: false, body: false, feet: false },
    Lilyloom: { back: false, body: false, feet: false },
  };

  // ---------- outfit pieces ----------
  // Body spots: one piece per spot. Pieces on different spots mix; a new piece on a used spot swaps it.
  // tier: common (champion and up, 5 tokens) or special (ultimates only, 12 tokens).
  const C5 = 5, S12 = 12;
  const OUTFITS = {
    cap: { name: "Red cap", slot: "head", tier: "common", cost: C5 },
    goggles: { name: "Flying goggles", slot: "head", tier: "common", cost: C5 },
    flowers: { name: "Flower crown", slot: "head", tier: "common", cost: C5 },
    sunglasses: { name: "Cool sunglasses", slot: "eyes", tier: "common", cost: C5 },
    headphones: { name: "Headphones", slot: "ears", tier: "common", cost: C5 },
    scarf: { name: "Knitted scarf", slot: "neck", tier: "common", cost: C5 },
    bowtie: { name: "Bow tie", slot: "neck", tier: "common", cost: C5 },
    hoodie: { name: "Cosy hoodie", slot: "body", tier: "common", cost: C5 },
    backpack: { name: "Little backpack", slot: "back", tier: "common", cost: C5 },
    boots: { name: "Rain boots", slot: "feet", tier: "common", cost: C5 },
    crown: { name: "Royal crown", slot: "head", tier: "special", cost: S12 },
    wizard: { name: "Star wizard hat", slot: "head", tier: "special", cost: S12 },
    halo: { name: "Glowing halo", slot: "head", tier: "special", cost: S12 },
    medal: { name: "Hero medal", slot: "neck", tier: "special", cost: S12 },
    armour: { name: "Knight armour", slot: "body", tier: "special", cost: S12 },
    cape: { name: "Hero cape", slot: "back", tier: "special", cost: S12 },
    staff: { name: "Magic staff", slot: "hand", tier: "special", cost: S12 },
    aura: { name: "Star aura", slot: "aura", tier: "special", cost: S12 },
  };
  const ORDER = Object.keys(OUTFITS);
  const SLOTS = ["head", "eyes", "ears", "neck", "body", "back", "feet", "hand", "aura"];
  const SLOT_NAME = { head: "Head", eyes: "Eyes", ears: "Ears", neck: "Neck", body: "Body", back: "Back", feet: "Feet", hand: "Hand", aura: "Glow" };

  // Can this pet wear this piece?
  function fits(id, key) {
    const o = OUTFITS[key], p = id && P.PETS[id];
    if (!o || !p || p.stage === "rookie") return false;
    if (o.tier === "special" && p.stage !== "ult") return false;
    const a = anchorOf(id); if (!a || !a.face) return false;
    if (a[o.slot] === false) return false;
    if (o.slot === "body" && !a.body) return false;
    if (o.slot === "feet" && !(a.body && a.body.feet)) return false;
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
  function eyesAt(a) { const f = a.face, [dx, dy, sc] = tweak(a, "eyes"); return { x: f.x + dx, y: f.y + f.r * 0.02 + dy, k: f.r / 16 * sc }; }
  function earsAt(a) { const f = a.face, [dx, dy, sc] = tweak(a, "ears"); return { x: f.x + dx, y: f.y + dy, k: f.r / 16 * sc }; }

  // Pieces drawn in local units: head pieces sit with 0 at the top of the head, neck pieces at the chin,
  // eye pieces at eye level, ear pieces at the middle of the face (face size 16).
  const DRAW = {
    cap: () => `<path d="M-14 5 Q-13 -10 0 -10 Q13 -10 14 5Z" fill="#E0485A" ${L}/><path d="M4 3 Q19 1 24 6 Q15 8 4 6Z" fill="#C8323A" ${L}/><circle cx="0" cy="-10" r="2" fill="#C8323A"/><path d="M-6 -7 Q-2 -2 -3 3" stroke="#fff" stroke-width="1" fill="none" opacity=".6"/>`,
    goggles: () => `<path d="M-17 9 Q0 -1 17 9" stroke="#6b4a3a" stroke-width="2.6" fill="none"/>` + [-1, 1].map(d => `<circle cx="${d * 6.5}" cy="4" r="5" fill="#8FD8FF" stroke="#6b4a3a" stroke-width="2"/><path d="M${d * 6.5 - 2} 2 l2.5 -1.5" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`).join(""),
    flowers: () => [[-11, 5, "#FFB3CC"], [-5.5, 2, "#FFFFFF"], [0, 1, "#FFB3CC"], [5.5, 2, "#FFFFFF"], [11, 5, "#FFB3CC"]].map(([x, y, c]) => `<g transform="translate(${x} ${y})">` + [0, 1, 2, 3, 4].map(k => `<circle cx="${f1(2.2 * Math.cos(k * 1.256))}" cy="${f1(2.2 * Math.sin(k * 1.256))}" r="1.8" fill="${c}" stroke="#8a6a5a" stroke-width=".4"/>`).join("") + `<circle r="1.2" fill="#FFE07A"/></g>`).join("") + `<path d="M-13 6 Q0 -1 13 6" stroke="#5aa05a" stroke-width="1.2" fill="none"/>`,
    sunglasses: () => `<path d="M-12 -2.5 L12 -2.5" stroke="#2a2a3a" stroke-width="1.6" stroke-linecap="round"/>` + [-1, 1].map(d => `<path d="M${d * 1.6} -3 L${d * 11.5} -3 Q${d * 12} 4.5 ${d * 6.5} 4.5 Q${d * 1.4} 4.5 ${d * 1.6} -3Z" fill="#2a2a3a" stroke="#141420" stroke-width="0.6"/><path d="M${d * 4} -1 l${d * 3} 0" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>`).join("") + `<path d="M-16.5 -4 L-11.5 -2.8 M16.5 -4 L11.5 -2.8" stroke="#2a2a3a" stroke-width="1.4" stroke-linecap="round"/>`,
    headphones: () => `<path d="M-16.5 1 Q-18 -21 0 -21 Q18 -21 16.5 1" stroke="#3a3a4a" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M-15 -8 Q-14 -19 0 -19" stroke="#8a8aa0" stroke-width="1" fill="none" opacity=".7"/>` + [-1, 1].map(d => `<ellipse cx="${d * 16.5}" cy="2" rx="4.6" ry="6.6" fill="#3E6FD8" ${L}/><ellipse cx="${d * 17.6}" cy="2" rx="2" ry="4.2" fill="#8FB5FF"/>`).join(""),
    crown: () => `<path d="M-10 5 L-11 -6 L-5.5 -1 L0 -11 L5.5 -1 L11 -6 L10 5Z" fill="#F2C230" stroke="#9a7410" stroke-width="0.8" stroke-linejoin="round"/><rect x="-10.5" y="2" width="21" height="3.5" rx="1" fill="#E0B020" stroke="#9a7410" stroke-width="0.6"/><circle cx="0" cy="3.7" r="1.6" fill="#E0485A"/><circle cx="-6" cy="3.7" r="1.2" fill="#3E6FD8"/><circle cx="6" cy="3.7" r="1.2" fill="#3E6FD8"/><circle cx="0" cy="-11" r="1.4" fill="#FFF2C0"/><circle cx="-11" cy="-6" r="1.2" fill="#FFF2C0"/><circle cx="11" cy="-6" r="1.2" fill="#FFF2C0"/>`,
    wizard: () => `<path d="M-12 5 L-2 -27 Q2 -33 7 -28 Q4 -27 3 -24 L12 5Z" fill="#6A4AB0" ${L} stroke-linejoin="round"/><ellipse cx="0" cy="5" rx="18" ry="4" fill="#5A3A9A" ${L}/><path d="M-11 1 Q0 -2 11 1" stroke="#FFE07A" stroke-width="2" fill="none"/>` + [[-3, -8, 2.6], [3, -16, 1.8], [-1, -2, 1.4]].map(([x, y, r]) => star(x, y, r, "#FFE07A")).join(""),
    halo: () => `<ellipse class="lamp" cx="0" cy="-9" rx="12" ry="3.6" fill="none" stroke="#FFE07A" stroke-width="2.6"/><ellipse cx="0" cy="-9" rx="12" ry="3.6" fill="none" stroke="#FFF8D0" stroke-width="0.9"/>` + [[-17, -13], [16, -15]].map(([x, y]) => `<g class="twinkle">${star(x, y, 3, "#FFE07A")}</g>`).join(""),
    scarf: () => `<path d="M-15 -3 Q0 5 15 -3 L14 2.5 Q0 11 -14 2.5Z" fill="#E0485A" ${L}/><path d="M-9 -0.5 l0 5 M-2 1 l0 5.5 M5 0.5 l0 5.5 M11 -1 l0 4.5" stroke="#fff" stroke-width="1.8"/><path d="M6 3 L10 17 L16 16 L13 2Z" fill="#E0485A" ${L}/><path d="M8 8 l5 -1 M9 12.5 l5 -1" stroke="#fff" stroke-width="1.8"/>`,
    bowtie: () => `<path d="M0 1 L-8 -3.5 L-8 5.5Z" fill="#E0485A" ${L}/><path d="M0 1 L8 -3.5 L8 5.5Z" fill="#E0485A" ${L}/><circle cx="0" cy="1" r="2.3" fill="#C8323A" ${L}/>`,
    medal: () => `<path d="M-6 -2 L-2 9 L2 9 L6 -2 L2 -2 L0 4 L-2 -2Z" fill="#3E6FD8" stroke="#2a4a9a" stroke-width="0.6"/><circle cx="0" cy="12" r="5" fill="#F2C230" stroke="#9a7410" stroke-width="0.8"/><path d="M0 9 L0.9 11.1 L3 11.2 L1.4 12.6 L1.9 14.8 L0 13.6 L-1.9 14.8 L-1.4 12.6 L-3 11.2 L-0.9 11.1Z" fill="#FFF2C0"/>`,
  };
  function star(x, y, r, c) { return `<path d="M${f1(x)} ${f1(y - r)} L${f1(x + r * .3)} ${f1(y - r * .3)} L${f1(x + r)} ${f1(y)} L${f1(x + r * .3)} ${f1(y + r * .3)} L${f1(x)} ${f1(y + r)} L${f1(x - r * .3)} ${f1(y + r * .3)} L${f1(x - r)} ${f1(y)} L${f1(x - r * .3)} ${f1(y - r * .3)}Z" fill="${c}"/>`; }
  // Body pieces follow the pet's own body shape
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
  const STEEL = "#C9D3E0", STEEL2 = "#A3B1C4", STEEL3 = "#7E8EA6";
  function armour(b) {
    const { x, y, rx, ry, s } = b;
    if (b.kind === "quad") {
      let o = `<path d="M${f1(x - rx * 0.8)} ${f1(y - ry * 0.45)} Q${f1(x)} ${f1(y - ry * 1.32)} ${f1(x + rx * 0.8)} ${f1(y - ry * 0.45)} L${f1(x + rx * 0.84)} ${f1(y + ry * 0.25)} Q${f1(x)} ${f1(y + ry * 0.55)} ${f1(x - rx * 0.84)} ${f1(y + ry * 0.25)}Z" fill="${STEEL}" ${L} stroke-linejoin="round"/>`;
      for (const u of [-0.45, 0, 0.45]) o += `<path d="M${f1(x + u * rx)} ${f1(y - ry * (u ? 0.95 : 1.05))} L${f1(x + u * rx)} ${f1(y + ry * 0.4)}" stroke="${STEEL3}" stroke-width="${f1(1.1 * s)}"/>`;
      o += `<path d="M${f1(x - rx * 0.82)} ${f1(y + ry * 0.2)} Q${f1(x)} ${f1(y + ry * 0.5)} ${f1(x + rx * 0.82)} ${f1(y + ry * 0.2)}" stroke="#F2C230" stroke-width="${f1(2.2 * s)}" fill="none"/>`;
      return o + star(x, y - ry * 0.35, 3.6 * s, "#F2C230");
    }
    let o = `<path d="M${f1(x - rx * 0.86)} ${f1(y - ry * 0.55)} Q${f1(x)} ${f1(y - ry * 0.95)} ${f1(x + rx * 0.86)} ${f1(y - ry * 0.55)} Q${f1(x + rx * 0.98)} ${f1(y + ry * 0.35)} ${f1(x)} ${f1(y + ry * 0.82)} Q${f1(x - rx * 0.98)} ${f1(y + ry * 0.35)} ${f1(x - rx * 0.86)} ${f1(y - ry * 0.55)}Z" fill="${STEEL}" ${L} stroke-linejoin="round"/>`;
    o += `<path d="M${f1(x)} ${f1(y - ry * 0.8)} L${f1(x)} ${f1(y + ry * 0.75)}" stroke="${STEEL3}" stroke-width="${f1(1 * s)}"/>`;
    o += `<path d="M${f1(x - rx * 0.6)} ${f1(y + ry * 0.05)} Q${f1(x)} ${f1(y + ry * 0.3)} ${f1(x + rx * 0.6)} ${f1(y + ry * 0.05)}" stroke="${STEEL2}" stroke-width="${f1(1.4 * s)}" fill="none"/>`;
    for (const d of [-1, 1]) o += `<ellipse cx="${f1(x + d * rx * 0.88)}" cy="${f1(y - ry * 0.55)}" rx="${f1(rx * 0.34)}" ry="${f1(ry * 0.22)}" fill="${STEEL2}" ${L}/>`;
    return o + `<path d="M${f1(x)} ${f1(y - ry * 0.45)} l${f1(4 * s)} ${f1(2 * s)} l0 ${f1(5 * s)} q${f1(-4 * s)} ${f1(4 * s)} ${f1(-4 * s)} ${f1(4 * s)} q${f1(-4 * s)} 0 ${f1(-4 * s)} ${f1(-4 * s)} l0 ${f1(-5 * s)}Z" fill="#E0485A" stroke="#F2C230" stroke-width="${f1(1 * s)}"/>`;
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
  // backpack: sits on a four-legged pet's back; on an upright pet it peeks out at the sides with straps in front
  const BAG = "#F28C38", BAG2 = "#D9702A";
  const bagShape = (x, y, w, h) => `<rect x="${f1(x - w)}" y="${f1(y - h)}" width="${f1(w * 2)}" height="${f1(h * 2)}" rx="${f1(w * 0.55)}" fill="${BAG}" ${L}/><path d="M${f1(x - w)} ${f1(y - h * 0.25)} Q${f1(x)} ${f1(y - h * 0.65)} ${f1(x + w)} ${f1(y - h * 0.25)}" fill="${BAG2}" ${L}/><rect x="${f1(x - w * 0.55)}" y="${f1(y + h * 0.15)}" width="${f1(w * 1.1)}" height="${f1(h * 0.6)}" rx="${f1(w * 0.2)}" fill="${BAG2}" ${L}/><circle cx="${f1(x)}" cy="${f1(y - h * 0.32)}" r="${f1(w * 0.14)}" fill="#FFE07A"/>`;
  function packBehind(a) {
    const n = neckAt(a), w = a.body && a.body.kind === "biped" ? a.body.rx : a.face.r;
    return `<g class="pack">` + bagShape(n.x - w * 0.95, n.y + w * 0.55, w * 0.42, w * 0.58) + bagShape(n.x + w * 0.95, n.y + w * 0.55, w * 0.42, w * 0.58) + `</g>`;
  }
  function packStraps(a) {
    const n = neckAt(a), w = a.body && a.body.kind === "biped" ? a.body.rx : a.face.r, k = n.k;
    return [-1, 1].map(d => `<path d="M${f1(n.x + d * w * 0.55)} ${f1(n.y - 1 * k)} Q${f1(n.x + d * w * 0.42)} ${f1(n.y + w * 0.6)} ${f1(n.x + d * w * 0.62)} ${f1(n.y + w * 1.15)}" stroke="${BAG2}" stroke-width="${f1(3 * k)}" fill="none" stroke-linecap="round"/>`).join("");
  }
  const packOnBack = (b) => bagShape(b.x + b.rx * 0.05, b.y - b.ry * 0.95, b.rx * 0.36, b.ry * 0.5);
  // rain boots on every foot it has
  function boots(b) {
    return b.feet.map(f => {
      const w = f.leg ? f.w * 1.25 : f.w * 1.05, h = f.leg ? f.w * 1.55 : f.w * 1.05, top = f.y - h, toe = f.x - w * 0.25;
      return `<path d="M${f1(f.x - w)} ${f1(top)} L${f1(f.x + w)} ${f1(top)} L${f1(f.x + w)} ${f1(f.y)} Q${f1(f.x + w)} ${f1(f.y + w * 0.35)} ${f1(f.x + w * 0.6)} ${f1(f.y + w * 0.35)} L${f1(toe - w * 0.9)} ${f1(f.y + w * 0.35)} Q${f1(toe - w * 1.25)} ${f1(f.y + w * 0.35)} ${f1(toe - w * 1.2)} ${f1(f.y - w * 0.1)} Q${f1(f.x - w)} ${f1(f.y - w * 0.3)} ${f1(f.x - w)} ${f1(f.y - w * 0.5)}Z" fill="#FFD23F" ${L} stroke-linejoin="round"/>` +
        `<rect x="${f1(f.x - w * 1.05)}" y="${f1(top - w * 0.2)}" width="${f1(w * 2.1)}" height="${f1(w * 0.45)}" rx="${f1(w * 0.2)}" fill="#F0B400" ${L}/>` +
        `<path d="M${f1(f.x - w * 0.5)} ${f1(top + h * 0.3)} l0 ${f1(h * 0.35)}" stroke="#fff" stroke-width="1" stroke-linecap="round" opacity=".7"/>`;
    }).join("");
  }
  // magic staff standing beside the pet
  function staff(a) {
    const f = a.face, b = a.body, [dx, dy, sc] = tweak(a, "hand");
    let x, top, bottom = 30, k;
    if (b && b.kind === "quad") { x = f.x - f.r * 1.25; top = f.y - f.r * 0.4; k = f.r / 16; }
    else if (b) { x = b.x + b.rx + 5 * b.s; top = b.y - b.ry * 1.4; k = b.s; }
    else { x = f.x + f.r + 9; top = f.y - f.r * 0.9; bottom = f.y + f.r * 1.9; k = f.r / 16; }
    x += dx; top += dy; k *= sc;
    return `<g class="staff"><path d="M${f1(x)} ${f1(top)} L${f1(x)} ${f1(bottom)}" stroke="#8a5a3a" stroke-width="${f1(4.4 * k)}" stroke-linecap="round"/><path d="M${f1(x)} ${f1(top)} L${f1(x)} ${f1(bottom)}" stroke="#B07A4A" stroke-width="${f1(2.6 * k)}" stroke-linecap="round"/>` +
      `<path d="M${f1(x - 5 * k)} ${f1(top + 1 * k)} Q${f1(x - 6 * k)} ${f1(top - 6 * k)} ${f1(x)} ${f1(top - 7 * k)} Q${f1(x + 6 * k)} ${f1(top - 6 * k)} ${f1(x + 5 * k)} ${f1(top + 1 * k)}" stroke="#8a5a3a" stroke-width="${f1(1.8 * k)}" fill="none"/>` +
      `<circle class="lamp" cx="${f1(x)}" cy="${f1(top - 3 * k)}" r="${f1(6.5 * k)}" fill="#B79CFF" fill-opacity="0.35"/><circle cx="${f1(x)}" cy="${f1(top - 3 * k)}" r="${f1(3.8 * k)}" fill="#7FE0C4" ${L}/><circle cx="${f1(x - 1.2 * k)}" cy="${f1(top - 4.3 * k)}" r="${f1(1.2 * k)}" fill="#fff"/>` +
      `<g class="twinkle">${star(x + 7 * k, top - 9 * k, 2.4 * k, "#FFE07A")}${star(x - 7 * k, top - 1 * k, 1.8 * k, "#FFE07A")}</g></g>`;
  }
  // star aura: a ring of soft light and little stars around the whole pet
  function starAura() {
    let o = `<g class="staraura"><circle cx="0" cy="-6" r="47" fill="#FFE07A" fill-opacity="0.12" stroke="#FFE07A" stroke-opacity="0.5" stroke-width="1.2" stroke-dasharray="3 4"/>`;
    for (let i = 0; i < 9; i++) { const t = i * Math.PI * 2 / 9 - 0.3, r = i % 2 ? 2.6 : 3.8; o += star(Math.cos(t) * 50, -6 + Math.sin(t) * 47, r, i % 3 ? "#FFE07A" : "#B79CFF"); }
    return o + `</g>`;
  }

  // Build the three outfit layers (behind, on the body, on top) for this pet.
  function layers(id, worn) {
    const a = anchorOf(id); if (!a || !worn) return null;
    const on = {}; for (const s of SLOTS) { const k = worn[s]; if (k && OUTFITS[k] && OUTFITS[k].slot === s && fits(id, k)) on[s] = k; }
    if (!Object.keys(on).length) return null;
    const quad = a.body && a.body.kind === "quad";
    let behind = on.aura ? starAura() : "";
    if (on.back === "cape" && !quad) behind += capeBehind(a);
    if (on.back === "backpack" && !quad) behind += packBehind(a);
    let body = on.body === "hoodie" ? hoodie(a.body) : on.body === "armour" ? armour(a.body) : "";
    if (on.back === "cape" && quad) body += capeOnBack(a.body);
    if (on.back === "backpack" && quad) body += packOnBack(a.body);
    let front = "";
    if (on.feet) front += boots(a.body);
    if (on.back === "cape" && !quad) front += clasp(a);
    if (on.back === "backpack" && !quad) front += packStraps(a);
    if (on.neck) { const n = neckAt(a); front += T(n.x, n.y, n.k, DRAW[on.neck]()); }
    if (on.ears) { const e = earsAt(a); front += T(e.x, e.y, e.k, DRAW[on.ears]()); }
    if (on.eyes) { const e = eyesAt(a); front += T(e.x, e.y, e.k, DRAW[on.eyes]()); }
    if (on.head) { const h = headAt(a); front += T(h.x, h.y, h.k, DRAW[on.head]()); }
    if (on.hand) front += staff(a);
    return { behind, body, front };
  }

  // Small picture of one piece for the outfit list
  function pieceSVG(key) {
    const o = OUTFITS[key];
    const demo = { kind: "biped", x: 0, y: 0, rx: 13, ry: 11, s: 1 };
    const inner = key === "hoodie" ? hoodie(demo) : key === "armour" ? armour(demo)
      : key === "cape" ? `<path d="M-7 -12 Q-17 0 -16 14 Q0 18 16 14 Q17 0 7 -12Z" fill="${CAPE}" ${L}/><path d="M-5 -11 Q-13 0 -12.5 12 Q0 15 12.5 12 Q13 0 5 -11Z" fill="${CAPE_IN}" fill-opacity="0.35"/><circle cx="0" cy="-12" r="2.6" fill="${TRIM}" stroke="#9a7410" stroke-width="0.6"/>`
      : key === "backpack" ? bagShape(0, 0, 11, 14)
      : key === "boots" ? boots({ feet: [{ x: -8, y: 12, w: 6.5 }, { x: 9, y: 12, w: 6.5 }] })
      : key === "staff" ? staff({ face: { x: -26, y: 0, r: 16 }, body: null, hand: [0, -6, 1.1] }).replace('class="staff"', "")
      : key === "aura" ? `<circle r="15" fill="#FFE07A" fill-opacity="0.15" stroke="#FFE07A" stroke-opacity="0.6" stroke-width="1.2" stroke-dasharray="3 3"/>` + [0, 1, 2, 3, 4, 5].map(i => star(Math.cos(i * 1.047) * 16, Math.sin(i * 1.047) * 16, i % 2 ? 2.6 : 3.6, i % 3 ? "#FFE07A" : "#B79CFF")).join("")
      : T(0, o.slot === "head" ? 6 : o.slot === "ears" ? 4 : -4, o.slot === "ears" ? 1.0 : 1.15, DRAW[key]());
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
  // opts.outfit: what the pet is wearing ({head, eyes, ears, neck, body, back, feet, hand, aura}); opts.cls: extra class
  function petSVG(id, opts) {
    opts = opts || {};
    const p = P.PETS[id];
    const lay = opts.outfit ? layers(id, opts.outfit) : null;
    let body;
    if (p.stage === "ult") {
      body = U.drawUlt(id, lay ? { behind: () => lay.behind, body: () => lay.body, front: () => lay.front } : null).svg;
    } else {
      const ex = U.extra ? U.extra(id) : null;
      let hook = lay;
      if (ex) hook = { behind: ex.behind + (lay ? lay.behind : ""), body: lay ? lay.body : "" };
      body = P.critter(0, 0, p.stage, P.SOFT[p.family], p.acc, p.feats, p.branch, hook);
      if (ex) body += ex.front;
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

  const api = { setTheme, getTheme, OUTFITS, ORDER, SLOTS, SLOT_NAME, fits, why, anchorOf, layers, pieceSVG, petSVG, eggSVG, sceneSVG, itemSVG, shade };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SWC_LOOKS = api;
})(typeof window !== "undefined" ? window : globalThis);
