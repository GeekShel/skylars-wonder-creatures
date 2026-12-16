/* Skylar's Wonder Creatures v3: the 27 ultimates, redrawn so they look clearly grown up.
   Family colour stays the main colour; each line adds its own second colours.
   Same coordinate space as the other pets (viewBox -66 -74 132 132), ground near y=30.
   While drawing, it notes where the face and body are, so outfits can be fitted to each pet. */
(function (root) {
"use strict";
const P = root.SWC_PETS || (typeof require !== "undefined" ? require("./pets.js") : null);
let FACE = null, BODY = null, HOOK = null;
const DARK = "#3a2a2a";
const O = 'class="o"';
const f1 = n => (+n).toFixed(1);
function sh(hex, f) { // f>0 lighter, f<0 darker
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const t = f > 0 ? 255 : 0, a = Math.abs(f);
  r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1).toUpperCase();
}
const E = (x, y, rx, ry, f, ex = "") => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${f}" ${ex}/>`;
const C = (x, y, r, f, ex = "") => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${f}" ${ex}/>`;
const Pa = (d, f, ex = O) => `<path d="${d}" fill="${f}" ${ex}/>`;
const rot = (a, x, y) => `transform="rotate(${a} ${f1(x)} ${f1(y)})"`;
function star(x, y, r, f, ex = "") {
  let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; d += (i ? "L" : "M") + f1(x + Math.cos(a) * rr) + " " + f1(y + Math.sin(a) * rr); }
  return `<path d="${d}Z" fill="${f}" ${ex}/>`;
}
function spark4(x, y, r, f) { return `<path d="M${f1(x)} ${f1(y - r)} L${f1(x + r * .28)} ${f1(y - r * .28)} L${f1(x + r)} ${f1(y)} L${f1(x + r * .28)} ${f1(y + r * .28)} L${f1(x)} ${f1(y + r)} L${f1(x - r * .28)} ${f1(y + r * .28)} L${f1(x - r)} ${f1(y)} L${f1(x - r * .28)} ${f1(y - r * .28)}Z" fill="${f}"/>`; }
// fat outlined tube along a path (for necks, tails, serpents)
function tube(d, w, fill) { return `<path d="${d}" fill="none" stroke="#8a6a5a" stroke-width="${w + 1.8}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`; }

// ---------- face: grown-up eyes, still cute ----------
// Eyes sit in .eye (blink), closed eyes in .eyec (sleep), and a tired face in .sickface (unwell)
function face(x, y, r, kind, skin, mouth = "smile") {
  if (!FACE) FACE = { x, y, r };
  const s = r / 16, eyes = [], shut = [], blush = [], sick = [];
  const ey = y + r * 0.05, ex = r * 0.4;
  for (const d of [-1, 1]) {
    const cx = x + d * ex;
    blush.push(E(x + d * r * 0.68, ey + 5 * s, 3.4 * s, 2 * s, "#FF8FA0", 'class="blush" fill-opacity="0.6"'));
    if (kind === "calm") { // serene, half-closed with lashes
      eyes.push(E(cx, ey + 0.6 * s, 3.4 * s, 2.6 * s, DARK));
      eyes.push(C(cx + 1.1 * s, ey, 0.9 * s, "#FFFFFF"));
      eyes.push(`<path d="M${f1(cx - 4 * s)} ${f1(ey - 0.4 * s)} Q${f1(cx)} ${f1(ey - 3.2 * s)} ${f1(cx + 4 * s)} ${f1(ey - 0.4 * s)}" fill="${skin}" stroke="${DARK}" stroke-width="${f1(1.3 * s)}" stroke-linecap="round"/>`);
      eyes.push(`<path d="M${f1(cx + d * 3.8 * s)} ${f1(ey - 0.8 * s)} l${f1(d * 2.2 * s)} ${f1(-1.6 * s)}" stroke="${DARK}" stroke-width="${f1(1 * s)}" stroke-linecap="round"/>`);
    } else if (kind === "sharp") { // confident, slanted lid
      eyes.push(E(cx, ey, 3.3 * s, 4 * s, DARK));
      eyes.push(C(cx + 1.2 * s, ey - 1.3 * s, 1.3 * s, "#FFFFFF"));
      eyes.push(`<path d="M${f1(cx - d * 4.4 * s)} ${f1(ey - 5.4 * s)} L${f1(cx + d * 4.4 * s)} ${f1(ey - 2.4 * s)} L${f1(cx + d * 4.4 * s)} ${f1(ey - 6.5 * s)} L${f1(cx - d * 4.4 * s)} ${f1(ey - 6.5 * s)}Z" fill="${skin}"/>`);
      eyes.push(`<path d="M${f1(cx - d * 4.6 * s)} ${f1(ey - 5.2 * s)} L${f1(cx + d * 4.2 * s)} ${f1(ey - 2.6 * s)}" stroke="${DARK}" stroke-width="${f1(1.5 * s)}" stroke-linecap="round"/>`);
    } else { // bright: big, two highlights, a lash flick
      eyes.push(E(cx, ey, 3.7 * s, 4.6 * s, DARK));
      eyes.push(C(cx + 1.4 * s, ey - 1.7 * s, 1.6 * s, "#FFFFFF"));
      eyes.push(C(cx - 1.2 * s, ey + 1.9 * s, 0.75 * s, "#FFFFFF"));
      eyes.push(`<path d="M${f1(cx + d * 3.2 * s)} ${f1(ey - 3.4 * s)} l${f1(d * 2.4 * s)} ${f1(-1.8 * s)}" stroke="${DARK}" stroke-width="${f1(1.1 * s)}" stroke-linecap="round"/>`);
    }
    shut.push(`<path d="M${f1(cx - 3.6 * s)} ${f1(ey + 0.5 * s)} q${f1(3.6 * s)} ${f1(2.6 * s)} ${f1(7.2 * s)} 0" fill="none" stroke="${DARK}" stroke-width="${f1(1.4 * s)}" stroke-linecap="round"/>`);
    sick.push(`<path d="M${f1(cx - 3.8 * s)} ${f1(ey - 0.5 * s)} q${f1(3.8 * s)} ${f1(-2.2 * s)} ${f1(7.6 * s)} 0" fill="none" stroke="${DARK}" stroke-width="${f1(1.5 * s)}" stroke-linecap="round"/>`);
    sick.push(`<path d="M${f1(cx - 3 * s)} ${f1(ey + 1.6 * s)} q${f1(3 * s)} ${f1(1.6 * s)} ${f1(6 * s)} 0" fill="none" stroke="#8fa3c8" stroke-width="${f1(1 * s)}" stroke-linecap="round"/>`);
    sick.push(E(x + d * r * 0.64, ey + 5 * s, 3.6 * s, 2.2 * s, "#9ED68C", 'fill-opacity="0.75"'));
  }
  const my = ey + 5.4 * s, m = [];
  if (mouth === "smile") m.push(`<path d="M${f1(x - 3.4 * s)} ${f1(my)} q${f1(1.7 * s)} ${f1(2.2 * s)} ${f1(3.4 * s)} 0 q${f1(1.7 * s)} ${f1(2.2 * s)} ${f1(3.4 * s)} 0" fill="none" stroke="${DARK}" stroke-width="${f1(1.1 * s)}" stroke-linecap="round"/>`);
  if (mouth === "fang") m.push(`<path d="M${f1(x - 4 * s)} ${f1(my - 0.5 * s)} Q${f1(x)} ${f1(my + 3.6 * s)} ${f1(x + 4 * s)} ${f1(my - 0.5 * s)}" fill="none" stroke="${DARK}" stroke-width="${f1(1.2 * s)}" stroke-linecap="round"/><path d="M${f1(x + 1.4 * s)} ${f1(my + 0.9 * s)} l${f1(1.1 * s)} ${f1(2.4 * s)} l${f1(1.1 * s)} ${f1(-2.6 * s)}Z" fill="#FFFFFF" stroke="${DARK}" stroke-width="${f1(0.5 * s)}"/>`);
  if (mouth === "grin") m.push(`<path d="M${f1(x - 4.5 * s)} ${f1(my - 0.8 * s)} Q${f1(x)} ${f1(my + 5 * s)} ${f1(x + 4.5 * s)} ${f1(my - 0.8 * s)}Z" fill="#7a2f3a" stroke="${DARK}" stroke-width="${f1(1 * s)}" stroke-linejoin="round"/>` + E(x, my + 1.8 * s, 2 * s, 1 * s, "#FF8FA0"));
  if (mouth === "o") m.push(E(x, my + 0.6 * s, 1.6 * s, 1.9 * s, "#7a2f3a"));
  // a beak stays when unwell; other mouths swap for a wobbly one
  const beak = mouth === "beak" ? `<path d="M${f1(x - 3.4 * s)} ${f1(my - 1.6 * s)} L${f1(x + 3.4 * s)} ${f1(my - 1.6 * s)} L${f1(x)} ${f1(my + 4 * s)}Z" fill="#F2A030" stroke="#a0661a" stroke-width="${f1(0.7 * s)}" stroke-linejoin="round"/>` : "";
  if (!beak) { const w = 1.5 * s; sick.push(`<path d="M${f1(x - 3 * w)} ${f1(my + 0.6 * s)} q${f1(w)} ${f1(-w)} ${f1(2 * w)} 0 q${f1(w)} ${f1(w)} ${f1(2 * w)} 0 q${f1(w)} ${f1(-w)} ${f1(2 * w)} 0" fill="none" stroke="${DARK}" stroke-width="${f1(1 * s)}" stroke-linecap="round"/>`); }
  const sx = x + r * 0.85, sy = y - r * 0.45;
  sick.push(`<path class="sweat" d="M${f1(sx)} ${f1(sy - 4 * s)} q${f1(3 * s)} ${f1(4 * s)} 0 ${f1(6 * s)} q${f1(-3 * s)} ${f1(-2 * s)} 0 ${f1(-6 * s)}Z" fill="#9FD4F5" stroke="#5aa6d8" stroke-width="0.5"/>`);
  return blush.join("") + `<g class="eye">${eyes.join("")}</g><g class="eyec">${shut.join("")}</g>` + (m.length ? `<g class="mouth">${m.join("")}</g>` : "") + beak + `<g class="sickface">${sick.join("")}</g>`;
}
function snout(x, y, w, h, f) { return E(x, y, w, h, f, O) + E(x - w * 0.35, y - h * 0.15, w * 0.1, h * 0.14, DARK) + E(x + w * 0.35, y - h * 0.15, w * 0.1, h * 0.14, DARK); }

// ---------- parts ----------
function batWing(cx, cy, d, span, h, fill, rib) {
  const x0 = cx, y0 = cy, tip = [cx + d * span, cy - h], sc = 4;
  let path = `M${f1(x0)} ${f1(y0)} Q${f1(cx + d * span * 0.35)} ${f1(cy - h * 1.05)} ${f1(tip[0])} ${f1(tip[1])}`;
  const pts = [];
  for (let i = 1; i <= sc; i++) pts.push([cx + d * span * (1 - i / sc * 0.85), cy - h * 0.35 + (i / sc) * h * 0.5]);
  let prev = tip;
  for (const p of pts) { path += ` Q${f1((prev[0] + p[0]) / 2 - d * 3)} ${f1(Math.max(prev[1], p[1]) - h * 0.18)} ${f1(p[0])} ${f1(p[1])}`; prev = p; }
  path += ` L${f1(x0)} ${f1(y0 + h * 0.25)}Z`;
  let ribs = ""; for (const p of pts.slice(0, sc - 1)) ribs += `<path d="M${f1(x0 + d * 2)} ${f1(y0)} L${f1(p[0])} ${f1(p[1])}" stroke="${rib}" stroke-width="1" fill="none" stroke-linecap="round"/>`;
  return Pa(path, fill) + ribs + `<path d="M${f1(x0)} ${f1(y0)} Q${f1(cx + d * span * 0.35)} ${f1(cy - h * 1.05)} ${f1(tip[0])} ${f1(tip[1])}" stroke="${rib}" stroke-width="2" fill="none" stroke-linecap="round"/>` + C(tip[0], tip[1], 1.8, rib);
}
function featherWing(cx, cy, d, span, h, fill, tipFill, n = 5) {
  // one wing silhouette with rounded feather tips along the lower edge, plus an inner row
  const tip = [cx + d * span, cy - h], end = [cx + d * span * 0.12, cy + h * 0.22];
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([tip[0] + (end[0] - tip[0]) * t, tip[1] + (end[1] - tip[1]) * t + Math.sin(t * Math.PI) * h * 0.35]); }
  let dd = `M${f1(cx)} ${f1(cy)} Q${f1(cx + d * span * 0.3)} ${f1(cy - h * 1.15)} ${f1(tip[0])} ${f1(tip[1])}`;
  for (let i = 1; i <= n; i++) { const a = pts[i - 1], b = pts[i]; dd += ` Q${f1((a[0] + b[0]) / 2 + d * 2)} ${f1(Math.max(a[1], b[1]) + h * 0.16)} ${f1(b[0])} ${f1(b[1])}`; }
  dd += ` L${f1(cx)} ${f1(cy + h * 0.1)}Z`;
  let o = Pa(dd, tipFill);
  const k = 0.62, tip2 = [cx + d * span * k, cy - h * k * 0.95];
  let d2 = `M${f1(cx)} ${f1(cy)} Q${f1(cx + d * span * 0.2)} ${f1(cy - h * 0.8)} ${f1(tip2[0])} ${f1(tip2[1])}`;
  const m = n - 1; for (let i = 1; i <= m; i++) { const t0 = (i - 1) / m, t1 = i / m; const a = [tip2[0] + (end[0] - tip2[0]) * t0, tip2[1] + (end[1] - tip2[1]) * t0], b = [tip2[0] + (end[0] - tip2[0]) * t1, tip2[1] + (end[1] - tip2[1]) * t1]; d2 += ` Q${f1((a[0] + b[0]) / 2 + d * 2)} ${f1(Math.max(a[1], b[1]) + h * 0.14)} ${f1(b[0])} ${f1(b[1])}`; }
  d2 += ` L${f1(cx)} ${f1(cy + h * 0.1)}Z`;
  o += Pa(d2, fill);
  for (let i = 1; i < n; i++) { const p = pts[i]; o += `<path d="M${f1(cx + d * 3)} ${f1(cy)} L${f1(cx + (p[0] - cx) * 0.55)} ${f1(cy + (p[1] - cy) * 0.55)}" stroke="#8a6a5a" stroke-width="0.6" opacity=".5"/>`; }
  return o;
}
function boltWing(cx, cy, d, span, h, fill) {
  const p = [[0, 0], [0.35, -0.95], [0.55, -0.55], [1, -1], [0.72, -0.25], [0.95, -0.15], [0.45, 0.25], [0.5, 0.05], [0.1, 0.35]];
  return Pa("M" + p.map(([u, v]) => f1(cx + d * u * span) + " " + f1(cy + v * h)).join(" L") + "Z", fill, O + ' stroke-linejoin="round"');
}
function bugWings(cx, cy, s, fill) {
  let o = "";
  for (const d of [-1, 1]) {
    o += E(cx + d * 16 * s, cy - 10 * s, 15 * s, 8 * s, fill, `fill-opacity="0.7" stroke="#7a9ab0" stroke-width="0.8" ${rot(d * -35, cx + d * 16 * s, cy - 10 * s)}`);
    o += E(cx + d * 13 * s, cy + 3 * s, 10 * s, 5.5 * s, fill, `fill-opacity="0.6" stroke="#7a9ab0" stroke-width="0.8" ${rot(d * 25, cx + d * 13 * s, cy + 3 * s)}`);
  }
  return o;
}
function hornPair(x, y, s, f, curl = 1) {
  let o = ""; for (const d of [-1, 1]) o += Pa(`M${f1(x + d * 4 * s)} ${f1(y)} Q${f1(x + d * 8 * s)} ${f1(y - 12 * s)} ${f1(x + d * (14 + 4 * curl) * s)} ${f1(y - 16 * s)} Q${f1(x + d * 10 * s)} ${f1(y - 8 * s)} ${f1(x + d * 9 * s)} ${f1(y + 1 * s)}Z`, f);
  return o;
}
function uniHorn(x, y, s, f) {
  let o = Pa(`M${f1(x - 3.4 * s)} ${f1(y)} L${f1(x)} ${f1(y - 20 * s)} L${f1(x + 3.4 * s)} ${f1(y)}Z`, f, 'stroke="#a07a10" stroke-width="0.7" stroke-linejoin="round"');
  for (let i = 1; i <= 3; i++) o += `<path d="M${f1(x - 3.4 * s * (1 - i / 4))} ${f1(y - 5 * s * i)} l${f1(6.8 * s * (1 - i / 4))} ${f1(-2 * s)}" stroke="#a07a10" stroke-width="0.6"/>`;
  return o;
}
function ears(x, y, r, type, f, inner = "#FFC8D0") {
  let o = "";
  for (const d of [-1, 1]) {
    if (type === "fox" || type === "wolf") {
      const tall = type === "wolf" ? 1.3 : 1;
      o += Pa(`M${f1(x + d * r * 0.85)} ${f1(y - r * 0.2)} L${f1(x + d * r * 0.78)} ${f1(y - r * (1.45 * tall))} L${f1(x + d * r * 0.18)} ${f1(y - r * 0.75)}Z`, f, O + ' stroke-linejoin="round"');
      o += Pa(`M${f1(x + d * r * 0.72)} ${f1(y - r * 0.4)} L${f1(x + d * r * 0.72)} ${f1(y - r * (1.2 * tall))} L${f1(x + d * r * 0.35)} ${f1(y - r * 0.75)}Z`, inner, "");
    } else if (type === "round") {
      o += C(x + d * r * 0.68, y - r * 0.78, r * 0.33, f, O) + C(x + d * r * 0.68, y - r * 0.78, r * 0.17, inner);
    } else if (type === "fin") {
      o += Pa(`M${f1(x + d * r * 0.8)} ${f1(y - r * 0.1)} L${f1(x + d * r * 1.55)} ${f1(y - r * 0.75)} L${f1(x + d * r * 1.25)} ${f1(y - r * 0.05)} L${f1(x + d * r * 1.5)} ${f1(y + r * 0.35)}Z`, f, O + ' stroke-linejoin="round"');
    } else if (type === "pony") {
      o += Pa(`M${f1(x + d * r * 0.7)} ${f1(y - r * 0.45)} Q${f1(x + d * r * 0.95)} ${f1(y - r * 1.3)} ${f1(x + d * r * 0.35)} ${f1(y - r * 0.85)}Z`, f, O);
    }
  }
  return o;
}
// wings flap from the shoulder
const wingWrap = (fn) => (cx, cy, d, ...rest) => `<g class="wing ${d < 0 ? "wing-l" : "wing-r"}">${fn(cx, cy, d, ...rest)}</g>`;
batWing = wingWrap(batWing); featherWing = wingWrap(featherWing); boltWing = wingWrap(boltWing);
{ const bw = bugWings; bugWings = (...a) => `<g class="wing">${bw(...a)}</g>`; }
function shadow(w) { return E(0, 31, w, 4.5, "#000000", 'fill-opacity="0.13"'); }
function aura(r, col) { return C(0, -6, r, col, `fill-opacity="0.16" stroke="${col}" stroke-width="1" stroke-opacity="0.5"`); }
function sparkles(list, col) { return list.map(([x, y, r]) => spark4(x, y, r, col)).join(""); }

// ---------- body plans ----------
// chibi four-legged creature: head front-facing on the left, body behind it
function quad(o) {
  const s = o.s, m = o.main, out = [];
  const bx = 10 * s, by = 6 * s, brx = 26 * s * (o.long || 1), bry = 15 * s * (o.fat || 1);
  const hx = -14 * s, hy = -16 * s, hr = 17 * s * (o.head || 1);
  const legH = (o.legs === "long" ? 18 : 12) * s, legW = (o.legs === "stubby" ? 6.5 : 4.4) * s;
  const footY = by + bry * 0.55 + legH;
  if (o.back) out.push(o.back({ bx, by, brx, bry, hx, hy, hr, s }));
  // far legs
  for (const lx of [bx - brx * 0.45 + 5 * s, bx + brx * 0.6 + 4 * s]) out.push(`<rect x="${f1(lx - legW)}" y="${f1(by)}" width="${f1(legW * 2)}" height="${f1(footY - by - 1 * s)}" rx="${f1(legW)}" fill="${sh(m, -0.15)}" ${O}/>`);
  if (o.tail) out.push(o.tail({ bx, by, brx, bry, s }));
  out.push(E(bx, by, brx, bry, m, O));
  if (o.belly) out.push(E(bx - 2 * s, by + bry * 0.35, brx * 0.6, bry * 0.45, o.belly, 'fill-opacity="0.9"'));
  if (o.marks) out.push(o.marks({ bx, by, brx, bry, s }));
  BODY = { kind: "quad", x: bx, y: by, rx: brx, ry: bry, s, feet: [bx - brx * 0.55, bx + brx * 0.45].map(lx => ({ x: lx, y: footY, w: legW, leg: true })) };
  if (HOOK && HOOK.body) out.push(HOOK.body(BODY));
  for (const lx of [bx - brx * 0.55, bx + brx * 0.45]) {
    out.push(`<rect x="${f1(lx - legW)}" y="${f1(by + bry * 0.2)}" width="${f1(legW * 2)}" height="${f1(footY - by - bry * 0.2)}" rx="${f1(legW)}" fill="${m}" ${O}/>`);
    if (o.hoof) out.push(`<rect x="${f1(lx - legW - 0.4)}" y="${f1(footY - 4 * s)}" width="${f1(legW * 2 + 0.8)}" height="${f1(4.5 * s)}" rx="${f1(1.5 * s)}" fill="${o.hoof}" ${O}/>`);
    if (o.claws) for (const k of [-1, 0, 1]) out.push(C(lx + k * legW * 0.55, footY - 0.5 * s, 1 * s, "#FFFFFF"));
  }
  if (o.front) out.push(o.front({ bx, by, brx, bry, hx, hy, hr, s }));
  if (o.behindHead) out.push(o.behindHead({ hx, hy, hr, s }));
  out.push(E(hx, hy, hr, hr * 0.9, m, O));
  if (o.onHead) out.push(o.onHead({ hx, hy, hr, s }));
  out.push(face(hx, hy, hr, o.eyes || "bright", m, o.mouth || "smile"));
  if (o.afterFace) out.push(o.afterFace({ hx, hy, hr, s }));
  return out.join("");
}
// standing two-legged creature with big belly (dragons, dinos, yeti)
function biped(o) {
  const s = o.s, m = o.main, out = [];
  const by = 4 * s, brx = 21 * s * (o.wide || 1), bry = 21 * s, hy = by - bry - 10 * s, hr = 17 * s * (o.head || 1);
  const footY = 30;
  if (o.back) out.push(o.back({ by, brx, bry, hy, hr, s }));
  BODY = { kind: "biped", x: 0, y: by, rx: brx, ry: bry, s, feet: [-1, 1].map(d => ({ x: d * brx * 0.55, y: footY - 1 + 4.2 * s, w: 8.5 * s })) };
  if (HOOK && HOOK.behind) out.push(HOOK.behind(BODY));
  if (o.tail) out.push(o.tail({ by, brx, bry, s }));
  for (const d of [-1, 1]) out.push(`<rect x="${f1(d * brx * 0.55 - 6.5 * s)}" y="${f1(by)}" width="${f1(13 * s)}" height="${f1(footY - by)}" rx="${f1(6 * s)}" fill="${m}" ${O}/>` + E(d * brx * 0.55, footY - 1, 8.5 * s, 4.2 * s, m, O) + [-1, 0, 1].map(k => C(d * brx * 0.55 + k * 4 * s, footY - 3 * s, 1.1 * s, "#FFFFFF")).join(""));
  out.push(E(0, by, brx, bry, m, O));
  if (o.belly) out.push(E(0, by + 4 * s, brx * 0.62, bry * 0.72, o.belly, 'fill-opacity="0.95"') + [0, 1, 2].map(i => `<path d="M${f1(-brx * 0.45)} ${f1(by - 4 * s + i * 7 * s)} Q0 ${f1(by - 1 * s + i * 7 * s)} ${f1(brx * 0.45)} ${f1(by - 4 * s + i * 7 * s)}" stroke="${sh(o.belly, -0.18)}" stroke-width="1" fill="none"/>`).join(""));
  if (o.marks) out.push(o.marks({ by, brx, bry, s }));
  if (HOOK && HOOK.body) out.push(HOOK.body(BODY));
  for (const d of [-1, 1]) out.push(E(d * (brx - 2 * s), by - bry * 0.2, 5 * s, 9 * s, m, `${O} ${rot(d * -30, d * (brx - 2 * s), by - bry * 0.2)}`));
  if (o.front) out.push(o.front({ by, brx, bry, hy, hr, s }));
  if (o.behindHead) out.push(o.behindHead({ hy, hr, s }));
  out.push(E(0, hy, hr * 1.05, hr * 0.9, m, O));
  if (o.onHead) out.push(o.onHead({ hy, hr, s }));
  out.push(face(0, hy - 2 * s, hr, o.eyes || "bright", m, o.mouth || "smile"));
  if (o.afterFace) out.push(o.afterFace({ hy, hr, s }));
  return out.join("");
}

const S = P.SOFT;
const NB = "#F2C230", NB2 = "#3E6FD8", RG = "#4A3F5C", RG2 = "#E0485A", MY = "#B79CFF", MY2 = "#7FE0C4";
const LINES = { noble: [NB, NB2, "Gold and royal blue"], rogue: [RG, RG2, "Charcoal and crimson"], mystic: [MY, MY2, "Lavender and mint"] };
const ULT = {
  // ===== FIRE =====
  Sunny: () => { const m = S.fire, g = "#F2C230"; return shadow(34) + biped({ s: 1.25, main: m, belly: "#FFE7B8", eyes: "bright",
    back: ({ by, s }) => [...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return `<path d="M0 ${f1(-47)} L${f1(Math.cos(a) * 30)} ${f1(-47 + Math.sin(a) * 30)}" stroke="${g}" stroke-width="5" stroke-linecap="round" opacity=".55"/>`; }).join("") + batWing(-12 * s, by - 10 * s, -1, 56, 46, g, "#C8901A") + batWing(12 * s, by - 10 * s, 1, 56, 46, g, "#C8901A"),
    tail: ({ by, brx, s }) => tube(`M${f1(brx * 0.6)} ${f1(by + 12 * s)} Q${f1(brx + 26)} ${f1(by + 26)} ${f1(brx + 22)} ${f1(by - 6)}`, 9, m) + Pa(`M${f1(brx + 22)} ${f1(by - 4)} Q${f1(brx + 34)} ${f1(by - 14)} ${f1(brx + 22)} ${f1(by - 30)} Q${f1(brx + 18)} ${f1(by - 16)} ${f1(brx + 14)} ${f1(by - 10)}Z`, "#FF7A3D"),
    onHead: ({ hy, hr, s }) => hornPair(0, hy - hr * 0.7, s, "#FFF2C0") + [-1, 0, 1].map(k => Pa(`M${f1(k * 6 * s - 3 * s)} ${f1(hy - hr * 0.82)} L${f1(k * 6 * s)} ${f1(hy - hr * 0.82 - (k ? 7 : 11) * s)} L${f1(k * 6 * s + 3 * s)} ${f1(hy - hr * 0.82)}Z`, g)).join(""),
    afterFace: ({ hy, hr, s }) => "" }); },
  Smudge: () => { const m = S.fire, a = RG; return shadow(26) +
    [[-40, -34, 7], [44, -20, 6], [-46, 6, 5]].map(([x, y, r]) => C(x, y, r, a, 'fill-opacity="0.25"') + C(x + 6, y - 4, r * 0.7, a, 'fill-opacity="0.2"')).join("") +
    Pa("M14 18 Q44 22 50 -6 Q54 -26 40 -34 Q46 -14 34 -4 Q26 6 12 6Z", m) + Pa("M40 -34 Q46 -14 34 -4 Q42 -6 46 -16 Q50 -30 40 -34Z", a) +
    E(2, 8, 20, 22, m, O) +
    Pa("M-16 -10 L-12 -2 L-8 -9 L-4 0 L0 -8 L4 0 L8 -9 L12 -2 L16 -10 Q16 10 0 14 Q-16 10 -16 -10Z", a, O + ' stroke-linejoin="round"') +
    [-1, 1].map(d => `<rect x="${f1(d * 8 - 5)}" y="4" width="10" height="26" rx="5" fill="${m}" ${O}/>` + E(d * 8, 29, 6.5, 3.5, m, O)).join("") +
    `<path d="M-6 -4 l6 4 l6 -4" stroke="#3a2a2a" stroke-width="0" fill="none"/>` +
    `<rect x="-17" y="-12" width="34" height="5" rx="2.5" fill="${RG2}" ${O}/>` + star(12, -7, 3, "#F2C230") +
    ears(0, -28, 17, "wolf", m, a) + E(0, -28, 18, 15, m, O) + [-1, 1].map(d => Pa(`M${d * 15} -26 L${d * 22} -20 L${d * 15} -18Z`, m, "")).join("") +
    E(0, -20, 9, 6, "#FFE7D0", O) + E(0, -23, 2.8, 1.9, DARK) + face(0, -31, 15, "sharp", m, "none") +
    `<g class="mouth"><path d="M-3 -15 Q0 -12 3 -15" stroke="${DARK}" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M1.5 -13.8 l1 2.4 l1 -2.6Z" fill="#fff"/></g>`; },
  Lumi: () => { const m = S.fire, a = MY, r = MY2; return shadow(14) + aura(40, MY) +
    [-26, 0, 26].map((x, i) => Pa(`M0 10 Q${x * 0.6} 30 ${x} 44 Q${x + (i - 1) * 4} 34 ${x * 0.3 + 2} 12Z`, i === 1 ? r : a) + C(x, 42, 3.5, r, O) + C(x, 42, 1.6, a)).join("") +
    featherWing(-8, -2, -1, 40, 40, a, r, 5) + featherWing(8, -2, 1, 40, 40, a, r, 5) +
    E(0, 4, 13, 15, m, O) + E(0, 8, 8, 9, "#FFE7B8") +
    [-1, 0, 1].map(k => Pa(`M${k * 4} -24 Q${k * 9} -38 ${k * 12 + 2} -44 Q${k * 3 + 3} -34 ${k * 4 + 3} -24Z`, k ? a : r)).join("") +
    E(0, -16, 13, 12, m, O) + face(0, -17, 13, "calm", m, "beak") +
    `<ellipse cx="0" cy="-46" rx="12" ry="3.5" fill="none" stroke="${MY2}" stroke-width="2"/>` + sparkles([[-34, -30, 4], [32, -38, 3], [36, 10, 3]], MY); },
  "Lava Cake": () => { const m = S.fire, a = NB; return shadow(44) + quad({ s: 1.45, main: m, fat: 1.15, legs: "stubby", head: 1.05, eyes: "bright", claws: true,
    tail: ({ bx, by, brx, s }) => Pa(`M${f1(bx + brx * 0.8)} ${f1(by - 4 * s)} L${f1(bx + brx + 14 * s)} ${f1(by + 4 * s)} L${f1(bx + brx * 0.8)} ${f1(by + 8 * s)}Z`, m),
    marks: ({ bx, by, brx, bry, s }) => [[-0.2, -0.3, 6], [0.35, -0.1, 5], [0.05, 0.25, 4]].map(([u, v, r]) => E(bx + u * brx, by + v * bry, r * s, r * 0.7 * s, a) + `<path d="M${f1(bx + u * brx - r * s * 0.6)} ${f1(by + v * bry)} l${f1(r * 0.4 * s)} ${f1(-r * 0.3 * s)} l${f1(r * 0.4 * s)} ${f1(r * 0.4 * s)} l${f1(r * 0.4 * s)} ${f1(-r * 0.3 * s)}" stroke="#FFD35A" stroke-width="1.2" fill="none"/>`).join("") +
      [0, 1, 2, 3].map(i => Pa(`M${f1(bx - brx * 0.4 + i * 10 * s)} ${f1(by - bry + 1)} l${f1(4 * s)} ${f1(-7 * s)} l${f1(4 * s)} ${f1(7 * s)}Z`, a)).join(""),
    behindHead: ({ hx, hy, hr, s }) => E(hx, hy - 3 * s, hr * 1.55, hr * 1.3, a, O) + [...Array(7)].map((_, i) => { const t = Math.PI * (0.95 + i * 0.185); return C(hx + Math.cos(t) * hr * 1.4, hy - 3 * s + Math.sin(t) * hr * 1.15, 3 * s, NB2, O); }).join(""),
    onHead: ({ hx, hy, hr, s }) => [-1, 1].map(d => Pa(`M${f1(hx + d * 5 * s)} ${f1(hy - hr * 0.7)} Q${f1(hx + d * 9 * s)} ${f1(hy - hr - 12 * s)} ${f1(hx + d * 12 * s)} ${f1(hy - hr - 16 * s)} Q${f1(hx + d * 11 * s)} ${f1(hy - hr * 0.6)} ${f1(hx + d * 10 * s)} ${f1(hy - hr * 0.5)}Z`, "#FFF6E0")).join(""),
    afterFace: ({ hx, hy, hr, s }) => Pa(`M${f1(hx - 2.5 * s)} ${f1(hy + 2 * s)} L${f1(hx)} ${f1(hy - 6 * s)} L${f1(hx + 2.5 * s)} ${f1(hy + 2 * s)}Z`, "#FFF6E0") }); },
  Pepper: () => { const m = S.fire, a = RG; return shadow(24) + biped({ s: 1.0, main: m, belly: "#FFE7B8", eyes: "sharp", mouth: "fang",
    back: ({ by, s }) => batWing(-10, by - 12, -1, 50, 42, a, RG2) + batWing(10, by - 12, 1, 50, 42, a, RG2),
    tail: ({ by, brx }) => tube(`M${f1(brx * 0.5)} ${f1(by + 14)} Q${f1(brx + 22)} ${f1(by + 22)} ${f1(brx + 20)} ${f1(by - 4)}`, 7, m) + Pa(`M${f1(brx + 20)} ${f1(by - 2)} l-7 -6 l7 -10 l7 10Z`, a),
    behindHead: ({ hy, hr }) => [...Array(6)].map((_, i) => { const t = Math.PI * (1.08 + i * 0.17); const x = Math.cos(t) * hr * 1.05, y = hy + Math.sin(t) * hr * 0.95; return Pa(`M${f1(x - 4)} ${f1(y + 2)} L${f1(x * 1.35)} ${f1(hy + Math.sin(t) * hr * 1.45)} L${f1(x + 4)} ${f1(y + 2)}Z`, a, O + ' stroke-linejoin="round"'); }).join(""),
    marks: ({ by, brx }) => [-8, 0, 8].map(y => Pa(`M${f1(brx - 3)} ${f1(by + y - 3)} l7 3 l-7 3Z`, a)).join("") }) +
    `<path d="M-14 -38 l28 0" stroke="#000" stroke-width="0"/>` + E(-9, -27, 7, 3.2, "#2b2b2b", 'fill-opacity="0"'); },
  Toffee: () => { const m = S.fire, a = MY; return shadow(36) + quad({ s: 1.15, main: m, legs: "long", hoof: "#8B5A3C", eyes: "calm",
    tail: ({ bx, by, brx, s }) => Pa(`M${f1(bx + brx * 0.85)} ${f1(by - 6 * s)} Q${f1(bx + brx + 26 * s)} ${f1(by - 10 * s)} ${f1(bx + brx + 18 * s)} ${f1(by + 26 * s)} Q${f1(bx + brx + 12 * s)} ${f1(by + 6 * s)} ${f1(bx + brx * 0.8)} ${f1(by + 4 * s)}Z`, a) + Pa(`M${f1(bx + brx + 18 * s)} ${f1(by + 22 * s)} q4 4 -2 8 q0 -4 2 -8Z`, MY2),
    behindHead: ({ hx, hy, hr, s }) => Pa(`M${f1(hx + hr * 0.2)} ${f1(hy - hr * 0.9)} Q${f1(hx + hr * 1.6)} ${f1(hy - hr * 0.6)} ${f1(hx + hr * 1.9)} ${f1(hy + hr * 1.4)} Q${f1(hx + hr * 1.3)} ${f1(hy + hr * 0.9)} ${f1(hx + hr * 1.1)} ${f1(hy + hr * 1.6)} Q${f1(hx + hr * 0.5)} ${f1(hy + hr)} ${f1(hx + hr * 0.6)} ${f1(hy)}Z`, a),
    onHead: ({ hx, hy, hr, s }) => ears(hx, hy, hr, "pony", m) + Pa(`M${f1(hx - hr * 0.9)} ${f1(hy - hr * 0.3)} Q${f1(hx - hr * 0.2)} ${f1(hy - hr * 1.3)} ${f1(hx + hr * 0.6)} ${f1(hy - hr * 0.8)} Q${f1(hx)} ${f1(hy - hr * 0.6)} ${f1(hx - hr * 0.9)} ${f1(hy - hr * 0.3)}Z`, a) + uniHorn(hx, hy - hr * 0.8, s, "#FFE07A"),
    afterFace: () => sparkles([[-44, -40, 4], [-40, 0, 3], [30, -40, 3.5]], MY2) }); },
  Honeyglow: () => { const m = S.fire, g = NB; return shadow(40) + quad({ s: 1.3, main: m, legs: "long", claws: true, eyes: "bright", mouth: "beak", head: 0.95,
    back: ({ bx, by, s }) => featherWing(bx - 4 * s, by - 10 * s, -1, 52, 52, g, "#FFF2C0", 6) + featherWing(bx + 6 * s, by - 10 * s, 1, 56, 52, g, "#FFF2C0", 6),
    tail: ({ bx, by, brx, s }) => tube(`M${f1(bx + brx * 0.8)} ${f1(by)} Q${f1(bx + brx + 16 * s)} ${f1(by + 6 * s)} ${f1(bx + brx + 14 * s)} ${f1(by - 14 * s)}`, 4, m) + C(bx + brx + 14 * s, by - 16 * s, 5 * s, NB2, O),
    behindHead: ({ hx, hy, hr, s }) => [...Array(7)].map((_, i) => { const t = Math.PI * (0.85 + i * 0.22); return E(hx + Math.cos(t) * hr * 0.9, hy + Math.sin(t) * hr * 0.85, 7 * s, 4.5 * s, "#FFF2C0", `${O} ${rot(t * 180 / Math.PI, hx + Math.cos(t) * hr * 0.9, hy + Math.sin(t) * hr * 0.85)}`); }).join(""),
    onHead: ({ hx, hy, hr, s }) => [-1, 0, 1].map(k => Pa(`M${f1(hx + k * 5 * s - 2.5 * s)} ${f1(hy - hr * 0.8)} Q${f1(hx + k * 9 * s)} ${f1(hy - hr - 12 * s)} ${f1(hx + k * 7 * s + 3 * s)} ${f1(hy - hr * 0.8)}Z`, g)).join("") }); },
  Cinder: () => { const m = S.fire, a = RG; return shadow(40) +
    tube("M-28 8 Q-10 22 10 14 Q30 6 40 16 Q52 28 56 10 Q58 -4 48 -8", 15, m) +
    [[-14, 16], [6, 15], [26, 10], [44, 20]].map(([x, y]) => E(x, y + 10, 4, 3, m, O)).join("") +
    [[-12, 12], [4, 12], [20, 8], [38, 12], [52, 14]].map(([x, y], i) => C(x, y, 2.4, i % 2 ? RG2 : a)).join("") +
    [[-18, 4], [-4, 6], [12, 2], [28, 0], [44, 6]].map(([x, y], i) => Pa(`M${x - 3} ${y} q-1 -7 3 -11 q0 5 3 4 q1 4 -1 7Z`, i % 2 ? RG2 : RG, 'stroke="#a0461a" stroke-width="0.6"')).join("") +
    Pa("M48 -8 q6 -6 4 -14 q-4 4 -7 3 q-3 6 -1 9Z", "#FF7A3D", 'stroke="#a0461a" stroke-width="0.6"') +
    E(-30, -2, 16, 13, m, O) + face(-30, -3, 15, "sharp", m, "grin") +
    Pa("M-40 -12 q-2 -10 4 -14 q0 6 4 6 q2 -8 8 -10 q-2 6 2 10 q4 -4 8 -2 q-4 4 -4 10Z", "#FF7A3D", 'stroke="#a0461a" stroke-width="0.6"'); },
  Lantern: () => { const m = S.fire, a = MY; return shadow(22) + aura(36, MY) +
    [-1, 0, 1].map(k => Pa(`M4 16 Q${20 + k * 14} ${-4 + Math.abs(k) * 6} ${24 + k * 18} ${-30 + Math.abs(k) * 14} Q${30 + k * 16} ${-20 + Math.abs(k) * 12} ${12 + k * 4} 20Z`, m) + C(24 + k * 18, -28 + Math.abs(k) * 14, 5, a, O)).join("") +
    `<path d="M42 -16 L50 -2" stroke="${DARK}" stroke-width="1"/>` + `<rect x="44" y="-2" width="12" height="14" rx="4" fill="#FFE07A" ${O}/><rect x="45" y="-4" width="10" height="3" rx="1" fill="#C8323A"/><rect x="45" y="12" width="10" height="3" rx="1" fill="#C8323A"/>` + C(50, 5, 9, "#FFE07A", 'fill-opacity="0.35"') +
    E(0, 10, 16, 18, m, O) + E(0, 14, 9, 11, "#FFF6E8") +
    [-1, 1].map(d => E(d * 7, 28, 6, 3.5, m, O)).join("") +
    ears(0, -16, 16, "fox", m) + E(0, -16, 17, 15, m, O) + [-1, 1].map(d => Pa(`M${d * 14} -12 L${d * 21} -6 L${d * 13} -4Z`, "#FFF6E8", "")).join("") +
    Pa("M-3 -29 Q0 -34 3 -29 Q0 -26 -3 -29Z", MY2, "") + face(0, -16, 15, "calm", m, "smile") + `<path d="M-4 -24 q4 -3 8 0" stroke="${MY}" stroke-width="1.2" fill="none"/>`; },
  // ===== ICE =====
  Twinkle: () => { const m = S.ice, a = NB; return shadow(40) +
    Pa("M-14 -40 Q-22 -52 -12 -56 Q-10 -48 -4 -46 Q0 -58 10 -56 Q4 -48 6 -40Z", a, 'fill-opacity="0.8" stroke="#C8901A" stroke-width="0.8"') +
    tube("M-10 -20 Q-34 0 -14 20 Q8 36 30 18 Q46 4 52 -14 Q56 -26 48 -34", 18, m) +
    [[-24, 4], [-6, 26], [20, 24], [40, 4], [50, -22]].map(([x, y]) => Pa(`M${x} ${y - 6} l-3 -9 l7 3Z`, a, O)).join("") +
    `<path d="M-20 4 Q-6 26 20 24" stroke="#E8F6FF" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>` +
    Pa("M48 -34 q10 -6 14 -2 q-6 2 -6 8 q-4 -6 -8 -6Z", NB2) +
    ears(-6, -26, 17, "fin", a) + E(-6, -26, 18, 15, m, O) + E(-6, -19, 9, 5.5, "#E8F6FF", O) +
    [-1, 1].map(d => `<path d="M${-6 + d * 8} -18 Q${-6 + d * 22} -16 ${-6 + d * 26} -6" stroke="${a}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`).join("") +
    face(-6, -30, 16, "bright", m, "none") + `<path class="mouth" d="M-9 -16 q3 2 6 0" stroke="${DARK}" stroke-width="1" fill="none"/>` +
    sparkles([[34, -50, 4], [-44, -20, 3], [58, 20, 3]], NB2); },
  Misty: () => { const m = S.ice, a = RG; return C(0, -6, 30, "#C9E6FF", 'fill-opacity="0.25"') +
    Pa("M-18 -14 Q-20 -40 0 -40 Q20 -40 18 -14 Q18 10 10 18 Q18 24 26 20 Q22 34 6 28 Q-4 38 -10 26 Q-22 30 -24 22 Q-14 18 -18 -14Z", m, O + ' fill-opacity="0.92"') +
    [-1, 1].map(d => E(d * 19, -2, 4, 7, m, `${O} ${rot(d * 40, d * 19, -2)}`)).join("") +
    [-10, 0, 10].map((x, i) => Pa(`M${x - 4} -36 L${x} ${i === 1 ? -54 : -48} L${x + 4} -36Z`, i === 1 ? RG2 : RG, 'stroke="#2E2638" stroke-width="0.8" stroke-linejoin="round"')).join("") +
    face(0, -20, 15, "sharp", m, "none") + `<g class="mouth"><path d="M-4 -12 Q0 -8 4 -12" stroke="${DARK}" stroke-width="1.1" fill="none"/>` + E(1.5, -10, 2, 2.6, "#FF8FA0", O) + `</g>` +
    sparkles([[-30, -36, 3], [30, -24, 3.5], [-28, 18, 2.5]], RG2); },
  Ripple: () => { const m = S.ice, a = MY; return [14, 22, 30].map((r, i) => E(0, 32, r, r * 0.22, "none", `stroke="${a}" stroke-width="1.2" opacity="${1 - i * 0.28}"`)).join("") +
    bugWings(0, 2, 1.6, MY2) +
    E(0, 8, 9, 12, m, O) + Pa("M-9 6 Q0 20 9 6 L10 14 Q0 26 -10 14Z", a, O) +
    [-1, 1].map(d => E(d * 6, 22, 3.5, 6, m, O)).join("") +
    [-1, 1].map(d => E(d * 11, 4, 3, 7, m, `${O} ${rot(d * -50, d * 11, 4)}`)).join("") +
    C(13, -4, 6, "#C9F3FF", 'stroke="#6a9ac0" stroke-width="0.8" fill-opacity="0.8"') + C(11, -6, 1.6, "#fff") +
    Pa("M-16 -14 Q-20 -40 0 -44 Q-4 -36 2 -34 Q16 -40 18 -28 Q20 -16 14 -10 Z", a, O) +
    E(0, -16, 14, 13, m, O) + face(0, -17, 13, "calm", m, "smile") +
    Pa("M-14 -22 Q-10 -34 4 -32 Q-2 -28 -2 -22 Q-8 -26 -14 -22Z", a, "") + Pa("M0 -46 q4 6 0 9 q-4 -3 0 -9Z", "#C9F3FF", 'stroke="#6a9ac0" stroke-width="0.6"'); },
  Snowdrop: () => { const m = S.ice, a = NB; return shadow(40) + quad({ s: 1.35, main: m, legs: "long", hoof: "#9FC6E6", eyes: "bright",
    tail: ({ bx, by, brx, s }) => Pa(`M${f1(bx + brx * 0.85)} ${f1(by - 6 * s)} Q${f1(bx + brx + 24 * s)} ${f1(by - 4 * s)} ${f1(bx + brx + 14 * s)} ${f1(by + 24 * s)} Q${f1(bx + brx + 8 * s)} ${f1(by + 8 * s)} ${f1(bx + brx * 0.8)} ${f1(by + 4 * s)}Z`, "#FFFFFF"),
    marks: ({ bx, by, brx, bry, s }) => Pa(`M${f1(bx - brx * 0.9)} ${f1(by - bry * 0.3)} Q${f1(bx - brx * 0.2)} ${f1(by - bry * 1.3)} ${f1(bx + brx * 0.4)} ${f1(by - bry * 0.6)} L${f1(bx + brx * 0.3)} ${f1(by)} Q${f1(bx - brx * 0.3)} ${f1(by - bry * 0.5)} ${f1(bx - brx * 0.85)} ${f1(by + bry * 0.2)}Z`, a, 'stroke="#6a9ac0" stroke-width="0.8"') +
      Pa(`M${f1(bx - 2 * s)} ${f1(by - 2 * s)} l${f1(9 * s)} ${f1(-4 * s)} l${f1(9 * s)} ${f1(4 * s)} l${f1(-2 * s)} ${f1(14 * s)} l${f1(-7 * s)} ${f1(6 * s)} l${f1(-7 * s)} ${f1(-6 * s)}Z`, NB2, 'stroke="#2a4a9a" stroke-width="1" stroke-linejoin="round"') + star(bx + 7 * s, by + 5 * s, 3.5 * s, NB),
    behindHead: ({ hx, hy, hr, s }) => Pa(`M${f1(hx + hr * 0.2)} ${f1(hy - hr * 0.9)} Q${f1(hx + hr * 1.5)} ${f1(hy - hr * 0.5)} ${f1(hx + hr * 1.7)} ${f1(hy + hr * 1.3)} Q${f1(hx + hr * 1.2)} ${f1(hy + hr * 0.8)} ${f1(hx + hr * 0.9)} ${f1(hy + hr * 1.4)} Q${f1(hx + hr * 0.5)} ${f1(hy + hr)} ${f1(hx + hr * 0.6)} ${f1(hy)}Z`, "#FFFFFF"),
    onHead: ({ hx, hy, hr, s }) => ears(hx, hy, hr, "pony", m) + Pa(`M${f1(hx - hr * 0.6)} ${f1(hy - hr * 0.55)} L${f1(hx)} ${f1(hy - hr * 0.95)} L${f1(hx + hr * 0.6)} ${f1(hy - hr * 0.55)} L${f1(hx)} ${f1(hy - hr * 0.3)}Z`, a, 'stroke="#6a9ac0" stroke-width="0.8"') + uniHorn(hx, hy - hr * 0.85, s * 1.1, NB) }); },
  "Boulder Bun": () => { const m = S.ice, a = RG; return shadow(46) + quad({ s: 1.55, main: m, fat: 1.25, long: 1.05, legs: "stubby", head: 1.1, eyes: "sharp",
    marks: ({ bx, by, brx, bry, s }) => [...Array(9)].map((_, i) => { const x = bx - brx * 0.85 + i * brx * 0.21; return Pa(`M${f1(x)} ${f1(by + bry * 0.55)} l${f1(3 * s)} ${f1(6 * s)} l${f1(3 * s)} ${f1(-6 * s)}`, m, O); }).join("") + Pa(`M${f1(bx - brx * 0.6)} ${f1(by - bry * 0.95)} Q${f1(bx)} ${f1(by - bry * 1.25)} ${f1(bx + brx * 0.6)} ${f1(by - bry * 0.9)} Q${f1(bx)} ${f1(by - bry * 0.7)} ${f1(bx - brx * 0.6)} ${f1(by - bry * 0.95)}Z`, a, 'fill-opacity="0.6"'),
    tail: ({ bx, by, brx, s }) => tube(`M${f1(bx + brx * 0.9)} ${f1(by - 2 * s)} q${f1(8 * s)} ${f1(4 * s)} ${f1(10 * s)} ${f1(12 * s)}`, 3, a) + C(bx + brx * 0.9 + 10 * s, by + 12 * s, 3.5 * s, a, O),
    behindHead: ({ hx, hy, hr, s }) => [-1, 1].map(d => E(hx + d * hr * 1.0, hy + 2 * s, 8 * s, 11 * s, m, O)).join(""),
    onHead: ({ hx, hy, hr, s }) => [-1, 0, 1].map(k => Pa(`M${f1(hx + k * 4 * s)} ${f1(hy - hr * 0.85)} q${f1(k * 2 * s)} ${f1(-8 * s)} ${f1(k * 6 * s + 2 * s)} ${f1(-10 * s)}`, "none", `stroke="${a}" stroke-width="2.2" stroke-linecap="round"`)).join(""),
    afterFace: ({ hx, hy, hr, s }) => [-1, 1].map(d => Pa(`M${f1(hx + d * 6 * s)} ${f1(hy + 9 * s)} Q${f1(hx + d * 20 * s)} ${f1(hy + 22 * s)} ${f1(hx + d * 18 * s)} ${f1(hy + 6 * s)} Q${f1(hx + d * 16 * s)} ${f1(hy + 14 * s)} ${f1(hx + d * 8 * s)} ${f1(hy + 6 * s)}Z`, "#FFF8E6")).join("") + tube(`M${f1(hx)} ${f1(hy + 6 * s)} q${f1(-1 * s)} ${f1(12 * s)} ${f1(-7 * s)} ${f1(14 * s)} q${f1(-5 * s)} ${f1(0)} ${f1(-4 * s)} ${f1(-5 * s)}`, 7 * s, m) }); },
  Dreamy: () => { const m = S.ice, a = MY; return E(0, 36, 30, 4, "#000", 'fill-opacity="0.08"') +
    [[-30, 20, 10], [-14, 24, 12], [4, 22, 10], [-44, 22, 7]].map(([x, y, r]) => C(x, y, r, "#FFFFFF", 'stroke="#BFD8F0" stroke-width="1"')).join("") +
    Pa("M38 -6 Q54 -22 62 -36 Q58 -18 70 -14 Q56 -10 44 4Z", m) +
    Pa("M-52 -2 Q-54 -34 -14 -38 Q30 -40 46 -8 Q50 10 30 16 Q-10 24 -40 16 Q-52 10 -52 -2Z", m, O) +
    Pa("M-46 6 Q-10 24 34 10 Q30 18 0 20 Q-30 20 -46 10Z", a, "") + [0, 1, 2, 3].map(i => `<path d="M${-36 + i * 14} 12 l2 6" stroke="#9AB8D6" stroke-width="1"/>`).join("") +
    [[-24, -40, 10], [-6, -44, 13], [14, -40, 10], [28, -32, 8]].map(([x, y, r]) => C(x, y, r, "#FFFFFF", 'stroke="#BFD8F0" stroke-width="1"')).join("") +
    E(-6, 2, 6, 9, m, `${O} ${rot(30, -6, 2)}`) +
    face(-30, -12, 15, "calm", m, "smile") + C(-6, -52, 1, "#fff") +
    `<path d="M-2 -58 q0 -6 4 -8 M2 -58 q2 -6 6 -6" stroke="#9AD0F5" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    [[40, -46], [-52, -30], [56, 8]].map(([x, y]) => star(x, y, 4, MY2)).join(""); },
  Crystal: () => { const m = S.ice, a = NB; const facet = (cx, cy, d, span, h) => { let o = ""; for (let i = 0; i < 4; i++) { const t = i / 3; o += Pa(`M${f1(cx)} ${f1(cy)} L${f1(cx + d * span * (0.5 + t * 0.5))} ${f1(cy - h * (1 - t * 0.6))} L${f1(cx + d * span * (0.35 + t * 0.5))} ${f1(cy - h * (0.55 - t * 0.5))}Z`, i % 2 ? "#FFF2C0" : a, 'stroke="#5a8ab0" stroke-width="0.9" stroke-linejoin="round" fill-opacity="0.9"'); } return o; };
    return shadow(36) + biped({ s: 1.3, main: m, belly: "#FFFFFF", eyes: "bright",
      back: ({ by }) => facet(-10, by - 14, -1, 60, 52) + facet(10, by - 14, 1, 60, 52),
      tail: ({ by, brx }) => tube(`M${f1(brx * 0.5)} ${f1(by + 14)} Q${f1(brx + 26)} ${f1(by + 22)} ${f1(brx + 24)} ${f1(by - 2)}`, 9, m) + Pa(`M${f1(brx + 24)} ${f1(by)} l-6 -6 l6 -12 l6 12Z`, a, 'stroke="#5a8ab0" stroke-width="0.9"'),
      behindHead: ({ hy, hr }) => [-1, 0, 1].map(k => Pa(`M${f1(k * 9 - 5)} ${f1(hy - hr * 0.6)} L${f1(k * 12)} ${f1(hy - hr - (k ? 14 : 22))} L${f1(k * 9 + 5)} ${f1(hy - hr * 0.6)}Z`, a, 'stroke="#5a8ab0" stroke-width="0.9" stroke-linejoin="round"')).join(""),
      marks: ({ by, brx }) => [[-brx * 0.75, by - 6], [brx * 0.75, by + 2]].map(([x, y]) => Pa(`M${f1(x - 3)} ${f1(y + 3)} L${f1(x)} ${f1(y - 7)} L${f1(x + 3)} ${f1(y + 3)}Z`, a, 'stroke="#5a8ab0" stroke-width="0.6"')).join("") }) +
      sparkles([[-50, -10, 4], [48, -46, 3.5], [54, 10, 3]], "#FFFFFF"); },
  Hailstone: () => { const m = S.ice, a = RG; return shadow(34) + biped({ s: 1.4, main: m, eyes: "sharp", mouth: "fang", wide: 1.1,
    marks: ({ by, brx, bry, s }) => [...Array(8)].map((_, i) => { const x = -brx * 0.8 + i * brx * 0.23; return Pa(`M${f1(x)} ${f1(by + bry * 0.7)} l${f1(3 * s)} ${f1(6 * s)} l${f1(3 * s)} ${f1(-6 * s)}`, m, O); }).join("") + E(0, by + 2 * s, brx * 0.55, bry * 0.6, "#E8F6FF", 'fill-opacity="0.9"'),
    front: ({ by, brx, s }) => [-1, 1].map(d => E(d * (brx + 4 * s), by + 6 * s, 7 * s, 6 * s, a, O)).join(""),
    behindHead: ({ hy, hr, s }) => hornPair(0, hy - hr * 0.5, s * 1.2, RG2, 1.5),
    onHead: ({ hy, hr, s }) => E(0, hy + hr * 0.25, hr * 0.7, hr * 0.5, a, 'fill-opacity="0.9"') + [...Array(5)].map((_, i) => Pa(`M${f1(-hr * 0.7 + i * hr * 0.35)} ${f1(hy - hr * 0.7)} l${f1(3 * s)} ${f1(-6 * s)} l${f1(3 * s)} ${f1(6 * s)}`, m, O)).join("") }); },
  Moonbeam: () => { const m = S.ice, a = MY; return aura(34, "#C9B6FF") +
    Pa("M-30 26 Q0 46 30 26 Q0 36 -30 26Z", "#FFE07A", 'stroke="#a07a10" stroke-width="0.8"') +
    `<path d="M-14 -14 Q-28 10 -20 26 M14 -14 Q28 10 20 26" stroke="${a}" stroke-width="0"/>` +
    Pa("M-14 -6 Q-26 18 -18 28 L18 28 Q26 18 14 -6Z", a, O) + star(0, 14, 4, "#FFE07A") +
    E(0, 6, 9, 14, m, O) + [-1, 1].map(d => E(d * 7, 26, 3.5, 3, m, O)).join("") +
    [-1, 1].map(d => `<path d="M${d * 6} -30 Q${d * 14} -44 ${d * 20} -50" stroke="${DARK}" stroke-width="1.2" fill="none"/>` + C(d * 20, -51, 4, "#FFE07A", O) + C(d * 20, -51, 7, "#FFE07A", 'fill-opacity="0.3"')).join("") +
    E(0, -16, 18, 15, m, O) + Pa("M-6 -32 A8 8 0 1 0 6 -32 A6 6 0 1 1 -6 -32Z", "#FFE07A", 'stroke="#a07a10" stroke-width="0.6"') +
    face(0, -16, 17, "calm", m, "o") + sparkles([[-36, -20, 3], [34, -10, 3.5], [30, -40, 2.5]], "#B79CFF"); },
  // ===== SPARK =====
  Boomie: () => { const m = S.spark, a = NB2; return shadow(30) +
    boltWing(-8, -4, -1, 60, 50, a) + boltWing(8, -4, 1, 60, 50, a) +
    [-1, 0, 1].map(k => Pa(`M${k * 6} 16 l${k * 10 - 4} 18 l6 -4 l${k * 4 + 2} 12 l2 -24Z`, k ? a : m, O + ' stroke-linejoin="round"')).join("") +
    E(0, 6, 16, 18, m, O) + E(0, 10, 10, 11, "#FFF6D0") +
    [-1, 1].map(d => Pa(`M${d * 7} 22 l${d * 2} 8 l${d * -4} 0 M${d * 7} 22 l${d * 6} 7`, "none", `stroke="#F2A030" stroke-width="2.2" stroke-linecap="round"`)).join("") +
    Pa("M-4 -28 L-10 -48 L0 -38 L4 -54 L8 -36 L16 -44 L10 -26Z", a, O + ' stroke-linejoin="round"') +
    E(0, -18, 15, 13, m, O) + face(0, -19, 14, "sharp", m, "beak") + sparkles([[-48, 14, 4], [46, -50, 3.5]], NB2); },
  "Plum Fizz": () => { const m = S.spark, a = RG; return E(0, 26, 28, 8, "#C9B6FF", 'stroke="#6a4a9a" stroke-width="1"') + E(0, 23, 14, 6, "#E8E3FF", 'fill-opacity="0.8" stroke="#6a4a9a" stroke-width="0.8"') + [-18, 0, 18].map(x => C(x, 28, 2, "#FFE07A")).join("") +
    `<path d="M-10 32 L-16 44 M0 34 L0 46 M10 32 L16 44" stroke="#FFE07A" stroke-width="2" opacity=".6"/>` +
    Pa("M-12 0 Q-26 20 -18 24 L18 24 Q26 20 12 0Z", a, O) + [-8, 0, 8].map(x => spark4(x, 16, 2.5, RG2)).join("") +
    E(0, 8, 9, 12, m, O) +
    [-1, 0, 1].map(k => `<path d="M${k * 6} -30 Q${k * 14} -40 ${k * 16} ${k ? -48 : -54}" stroke="${DARK}" stroke-width="1.2" fill="none"/>` + spark4(k * 16, k ? -50 : -56, 5, a)).join("") +
    E(0, -14, 19, 16, m, O) + E(0, -24, 10, 4, RG2, 'fill-opacity="0.5"') + face(0, -14, 17, "sharp", m, "grin") +
    C(14, 2, 5, "#FFE07A", O) + C(14, 2, 8, "#FFE07A", 'fill-opacity="0.3"'); },
  Wisp: () => { const m = S.spark, a = MY; return aura(30, MY) +
    [-1, 1].map(d => E(d * 18, -10, 18, 12, a, `fill-opacity="0.75" stroke="#c0a040" stroke-width="0.8" ${rot(d * -30, d * 18, -10)}`) + E(d * 14, 8, 11, 7, MY2, `fill-opacity="0.75" stroke="#c0a040" stroke-width="0.8" ${rot(d * 30, d * 14, 8)}`) + C(d * 22, -14, 3, "#FFFFFF")).join("") +
    Pa("M-9 0 Q-14 22 0 26 Q14 22 9 0Z", MY, O) + E(0, 4, 7, 9, m, O) +
    `<path d="M10 2 L22 -12" stroke="#c0a040" stroke-width="1.6" stroke-linecap="round"/>` + star(23, -14, 6, "#FFE07A", 'stroke="#c0a040" stroke-width="0.6"') +
    E(0, -14, 13, 12, m, O) + star(0, -30, 7, "#FFE07A", 'stroke="#c0a040" stroke-width="0.7"') + face(0, -15, 12, "calm", m, "smile") +
    sparkles([[-30, 20, 3], [30, 22, 2.5], [-26, -34, 2.5]], MY); },
  Rumble: () => { const m = S.spark, a = NB2; return shadow(40) + biped({ s: 1.5, main: m, belly: "#FFF6D0", eyes: "bright", mouth: "grin", wide: 1.05,
    back: ({ by, hy, hr }) => [...Array(5)].map((_, i) => { const y = hy + 2 + i * 13, x = 18 + i * 5; return boltWing(x - 6, y, 1, 22 - i * 2, 18 - i * 2, a); }).join(""),
    tail: ({ by, brx, s }) => Pa(`M${f1(brx * 0.6)} ${f1(by - 2)} Q${f1(brx + 34)} ${f1(by + 10)} ${f1(brx + 44)} ${f1(by + 26)} Q${f1(brx + 16)} ${f1(by + 26)} ${f1(brx * 0.4)} ${f1(by + 18)}Z`, m) + boltWing(brx + 30, by + 14, 1, 16, 14, a),
    front: ({ by, brx, s }) => "" }); },
  Crackle: () => { const m = RG, a = "#2E2638"; return shadow(32) + biped({ s: 1.25, main: S.spark, belly: "#FFF6D0", eyes: "sharp", mouth: "fang",
    back: ({ by }) => [-1, 1].map(d => batWing(d * 10, by - 12, d, 54, 44, m, a)).join("") + [[-40, -50], [36, -56]].map(([x, y]) => [-8, 0, 8].map(k => C(x + k, y + (k ? 2 : -3), 8, "#8A96B6", O)).join("") + `<path d="M${x} ${y + 6} l-4 9 l5 0 l-4 10" stroke="${RG2}" stroke-width="2" fill="none" stroke-linejoin="round"/>`).join(""),
    tail: ({ by, brx }) => tube(`M${f1(brx * 0.5)} ${f1(by + 14)} Q${f1(brx + 22)} ${f1(by + 24)} ${f1(brx + 22)} ${f1(by - 2)}`, 8, S.spark) + Pa(`M${f1(brx + 22)} ${f1(by)} l-6 -4 l9 -10 l-3 6 l6 2 l-10 12Z`, "#FFE07A", O),
    behindHead: ({ hy, hr }) => [-14, -5, 5, 14].map(x => C(x, hy - hr * 0.75, 8, a, O)).join(""),
    marks: ({ by, brx }) => `<path d="M-6 ${f1(by - 14)} l6 8 l-5 2 l7 9" stroke="${a}" stroke-width="2.4" fill="none" stroke-linejoin="round"/>`,
    onHead: ({ hy, hr, s }) => hornPair(0, hy - hr * 0.6, s, "#FFE07A") }); },
  Buzzy: () => { const m = S.spark, a = "#3a2a2a"; return shadow(34) + quad({ s: 1.2, main: m, legs: "long", hoof: a, eyes: "bright",
    back: ({ bx, by, s }) => bugWings(bx, by - 14 * s, 1.8, MY2),
    tail: ({ bx, by, brx, s }) => Pa(`M${f1(bx + brx * 0.85)} ${f1(by - 4 * s)} Q${f1(bx + brx + 18 * s)} ${f1(by)} ${f1(bx + brx + 10 * s)} ${f1(by + 20 * s)} Q${f1(bx + brx + 6 * s)} ${f1(by + 6 * s)} ${f1(bx + brx * 0.8)} ${f1(by + 4 * s)}Z`, a),
    marks: ({ bx, by, brx, bry, s }) => [-0.4, 0, 0.4].map(u => `<rect x="${f1(bx + u * brx - 3 * s)}" y="${f1(by - bry * 0.95)}" width="${f1(6 * s)}" height="${f1(bry * 1.85)}" rx="${f1(2 * s)}" fill="${a}"/>`).join(""),
    behindHead: ({ hx, hy, hr, s }) => [...Array(6)].map((_, i) => C(hx + hr * 0.3 + i * 3 * s, hy - hr * 0.6 + i * 5 * s, 5 * s, MY, O)).join(""),
    onHead: ({ hx, hy, hr, s }) => ears(hx, hy, hr, "pony", m) + [-1, 1].map(d => `<path d="M${f1(hx + d * 4 * s)} ${f1(hy - hr * 0.85)} Q${f1(hx + d * 8 * s)} ${f1(hy - hr - 12 * s)} ${f1(hx + d * 12 * s)} ${f1(hy - hr - 12 * s)}" stroke="${a}" stroke-width="1.3" fill="none"/>` + C(hx + d * 12 * s, hy - hr - 12 * s, 2.4 * s, a)).join("") + C(hx - 2 * s, hy - hr * 0.7, 5 * s, a, O) }); },
  Sparkle: () => { const m = S.spark, a = NB; return shadow(36) + quad({ s: 1.3, main: m, legs: "long", hoof: "#E0B83A", eyes: "bright",
    tail: ({ bx, by, brx, s }) => Pa(`M${f1(bx + brx * 0.85)} ${f1(by - 6 * s)} Q${f1(bx + brx + 24 * s)} ${f1(by - 8 * s)} ${f1(bx + brx + 16 * s)} ${f1(by + 22 * s)} Q${f1(bx + brx + 10 * s)} ${f1(by + 6 * s)} ${f1(bx + brx * 0.8)} ${f1(by + 4 * s)}Z`, NB2) + [0, 1, 2].map(i => star(bx + brx + (20 + i * 9) * s, by + (16 - i * 10) * s, 3 * s, a)).join(""),
    marks: ({ bx, by, s }) => star(bx + 2 * s, by - 2 * s, 7 * s, a, 'stroke="#c0a040" stroke-width="0.7"'),
    behindHead: ({ hx, hy, hr, s }) => Pa(`M${f1(hx + hr * 0.2)} ${f1(hy - hr * 0.9)} Q${f1(hx + hr * 1.6)} ${f1(hy - hr * 0.5)} ${f1(hx + hr * 1.8)} ${f1(hy + hr * 1.3)} Q${f1(hx + hr * 1.2)} ${f1(hy + hr * 0.8)} ${f1(hx + hr * 0.9)} ${f1(hy + hr * 1.4)} Q${f1(hx + hr * 0.5)} ${f1(hy + hr)} ${f1(hx + hr * 0.6)} ${f1(hy)}Z`, NB2),
    onHead: ({ hx, hy, hr, s }) => ears(hx, hy, hr, "pony", m) + uniHorn(hx, hy - hr * 0.8, s, a) + star(hx, hy - hr * 0.8 - 22 * s, 4.5 * s, a, 'stroke="#c0a040" stroke-width="0.6"'),
    afterFace: () => sparkles([[-48, -46, 4], [40, -50, 3.5], [-50, 6, 3]], "#FFD35A") }); },
  Jolt: () => { const m = S.spark, a = RG; return shadow(18) +
    Pa("M-14 2 L-12 26 L12 26 L14 2Z", a, O) + `<rect x="-8" y="8" width="16" height="8" rx="2" fill="${RG2}" ${O}/>` + C(-3, 12, 1.5, "#FFE07A") + C(3, 12, 1.5, "#FFFFFF") +
    [-1, 1].map(d => `<path d="M${d * 14} 6 L${d * 24} 14" stroke="${a}" stroke-width="4" stroke-linecap="round"/>` + C(d * 25, 15, 4.5, "#8A96B6", O) + spark4(d * 30, 10, 4, "#FFE07A")).join("") +
    [-1, 1].map(d => `<rect x="${d * 7 - 3.5}" y="24" width="7" height="7" rx="2" fill="${a}" ${O}/>`).join("") +
    `<path d="M0 -32 L0 -44" stroke="${DARK}" stroke-width="1.3"/><path d="M0 -44 l-5 -4 l7 -2 l-3 -6 l8 6 l-7 2 l3 4Z" fill="#FFE07A" ${O}/>` +
    E(0, -12, 20, 18, m, O) +
    (FACE = { x: 0, y: -14, r: 18 }, "") +
    `<g class="eye">` + C(0, -14, 9, "#FFFFFF", `stroke="${DARK}" stroke-width="1"`) + C(1, -14, 5.5, DARK) + C(3, -16, 2.2, "#FFFFFF") + C(-1, -11, 1, "#fff") + `</g>` +
    `<g class="eyec"><path d="M-7 -13 q7 5 14 0" fill="none" stroke="${DARK}" stroke-width="1.6" stroke-linecap="round"/></g>` +
    `<path d="M-10 -24 L10 -21" stroke="${DARK}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<g class="mouth"><path d="M-6 -2 Q0 2 6 -2" stroke="${DARK}" stroke-width="1.2" fill="none"/><path d="M2 -1 l1 2.4 l1 -2.6Z" fill="#fff"/></g>` + E(-12, -6, 3, 2, "#FF8FA0", 'class="blush" fill-opacity="0.6"') + E(12, -6, 3, 2, "#FF8FA0", 'class="blush" fill-opacity="0.6"') +
    `<g class="sickface"><path d="M-8 -15 q8 -4 16 0" fill="none" stroke="${DARK}" stroke-width="1.6" stroke-linecap="round"/><path d="M-6 -11 q6 3 12 0" fill="none" stroke="#8fa3c8" stroke-width="1"/><path d="M-5 -1 q1.5 -1.5 3 0 q1.5 1.5 3 0 q1.5 -1.5 3 0" fill="none" stroke="${DARK}" stroke-width="1"/>` + E(-12, -6, 3.4, 2.2, "#9ED68C", 'fill-opacity="0.75"') + E(12, -6, 3.4, 2.2, "#9ED68C", 'fill-opacity="0.75"') + `<path class="sweat" d="M16 -26 q3 4 0 6 q-3 -2 0 -6Z" fill="#9FD4F5" stroke="#5aa6d8" stroke-width="0.5"/></g>`; },
  Glowy: () => { const m = S.spark, a = MY; return C(0, -10, 40, MY, 'fill-opacity="0.2"') +
    [-24, -14, -4, 6, 16, 26].map((x, i) => `<path d="M${x * 0.7} 4 q${(i % 2 ? 1 : -1) * 8} 10 0 20 q${(i % 2 ? -1 : 1) * 8} 10 0 20" stroke="${i % 2 ? MY2 : MY}" stroke-width="4" fill="none" stroke-linecap="round"/>`).join("") +
    Pa("M-30 4 Q-34 -40 0 -42 Q34 -40 30 4 Q20 10 10 4 Q0 10 -10 4 Q-20 10 -30 4Z", m, O + ' fill-opacity="0.95"') +
    [[-18, -24], [16, -28], [-6, -34], [22, -10], [-22, -6]].map(([x, y]) => C(x, y, 2.6, MY) + C(x, y, 4.5, MY, 'fill-opacity="0.35"')).join("") +
    face(0, -12, 18, "calm", m, "smile") + `<path d="M-20 -36 Q0 -46 20 -36" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".8"/>` +
    sparkles([[-40, 20, 3], [40, -30, 3.5]], MY2); },
};
// ---------- v4: the plant family ----------
const PG = "#9ED98A", LD = "#5DB85A", LM = "#7FCB6C", STEM = "#4E9A47", BARK = "#A9744F", PINK = "#FFB8D4";
// ---------- little plant parts ----------
// a leaf from (x,y), length L, width w, pointing at angle a (degrees, 0 = right)
const leaf = (x, y, L, w, a, fill, vein = STEM) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})">` +
  Pa(`M0 0 Q${f1(L * 0.45)} ${f1(-w)} ${f1(L)} 0 Q${f1(L * 0.45)} ${f1(w)} 0 0Z`, fill, O + ' stroke-linejoin="round"') +
  `<path d="M${f1(L * 0.08)} 0 L${f1(L * 0.82)} 0" stroke="${vein}" stroke-width="0.8" stroke-linecap="round" opacity=".7"/></g>`;
const flower = (x, y, r, petal, mid, n = 5, a0 = 0) => { let o = ""; for (let i = 0; i < n; i++) { const a = a0 + i * 2 * Math.PI / n; o += E(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5, r * 0.36, petal, O + " " + rot(a * 180 / Math.PI, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62)); } return o + C(x, y, r * 0.34, mid, O); };
const sprout = (x, y, s, l = LD) => `<path d="M${f1(x)} ${f1(y)} Q${f1(x - 1 * s)} ${f1(y - 5 * s)} ${f1(x)} ${f1(y - 9 * s)}" stroke="${STEM}" stroke-width="${f1(2 * s)}" fill="none" stroke-linecap="round"/>` + leaf(x, y - 8 * s, 11 * s, 4.5 * s, -150, l) + leaf(x, y - 9 * s, 13 * s, 5 * s, -35, LM);
const clover = (x, y, s) => [-90, 30, 150].map(a => { const r = a * Math.PI / 180; const cx = x + Math.cos(r) * 4.2 * s, cy = y + Math.sin(r) * 4.2 * s; return C(cx + Math.cos(r + 1.2) * 1.8 * s, cy + Math.sin(r + 1.2) * 1.8 * s, 3 * s, LD, O) + C(cx + Math.cos(r - 1.2) * 1.8 * s, cy + Math.sin(r - 1.2) * 1.8 * s, 3 * s, LD, O); }).join("") + C(x, y, 1.6 * s, STEM);
const mushroom = (x, y, s, cap = "#E8604C") => `<rect x="${f1(x - 3 * s)}" y="${f1(y - 6 * s)}" width="${f1(6 * s)}" height="${f1(7 * s)}" rx="${f1(2.5 * s)}" fill="#FFF4DC" ${O}/>` + Pa(`M${f1(x - 9 * s)} ${f1(y - 5 * s)} Q${f1(x - 8 * s)} ${f1(y - 15 * s)} ${f1(x)} ${f1(y - 15 * s)} Q${f1(x + 8 * s)} ${f1(y - 15 * s)} ${f1(x + 9 * s)} ${f1(y - 5 * s)}Z`, cap) + C(x - 4 * s, y - 10 * s, 1.6 * s, "#FFFFFF") + C(x + 3 * s, y - 12 * s, 1.3 * s, "#FFFFFF") + C(x + 5 * s, y - 8 * s, 1.1 * s, "#FFFFFF");
const leafWing = wingWrap((cx, cy, d, span, h, fill, vein) => {
  const p = `M${f1(cx)} ${f1(cy)} C${f1(cx + d * span * 0.25)} ${f1(cy - h * 1.15)} ${f1(cx + d * span * 0.85)} ${f1(cy - h * 1.2)} ${f1(cx + d * span)} ${f1(cy - h * 0.95)} C${f1(cx + d * span * 0.85)} ${f1(cy - h * 0.25)} ${f1(cx + d * span * 0.45)} ${f1(cy + h * 0.15)} ${f1(cx)} ${f1(cy)}Z`;
  let v = `<path d="M${f1(cx)} ${f1(cy)} Q${f1(cx + d * span * 0.5)} ${f1(cy - h * 0.75)} ${f1(cx + d * span * 0.95)} ${f1(cy - h * 0.92)}" stroke="${vein}" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
  for (const t of [0.3, 0.5, 0.7]) { const bx = cx + d * span * t * 0.98, by = cy - h * (0.42 + t * 0.55) * 0.95; v += `<path d="M${f1(bx)} ${f1(by)} l${f1(d * span * 0.12)} ${f1(h * 0.28)} M${f1(bx)} ${f1(by)} l${f1(d * span * 0.06)} ${f1(-h * 0.26)}" stroke="${vein}" stroke-width="1" fill="none" stroke-linecap="round" opacity=".8"/>`; }
  return Pa(p, fill) + v;
});

const EXTRA = {
  Budlet: { behind: leaf(-15, 8, 11, 4.5, 160, LM) + leaf(15, 8, 11, 4.5, 20, LM), front: sprout(0, -15, 1) + C(1.5, -27.5, 2.6, PINK, O) },
  Cloverhop: { behind: leaf(14, 22, 12, 5, 20, LD) + C(27, 24, 5, PINK, O) + C(25, 20, 3, "#FFD3E4"), front: clover(0, -31, 1.05) + flower(-7, -46, 4.5, PINK, "#FFE07A") },
  Mosswump: { behind: leaf(-15, 20, 10, 4.5, 165, LD), front: mushroom(7, -26, 0.95) + leaf(-11, -28, 9, 3.5, -130, LM) },
  Petalpuff: { behind: [...Array(10)].map((_, i) => { const a = i * Math.PI / 5; return E(Math.cos(a) * 18, -13 + Math.sin(a) * 16, 7.5, 4.6, PINK, O + " " + rot(a * 180 / Math.PI, Math.cos(a) * 18, -13 + Math.sin(a) * 16)); }).join(""), front: flower(0, -29, 5, "#FFFFFF", "#FFD54A", 6) }
};
Object.assign(ULT, {
  Sunroar: () => shadow(44) + quad({ s: 1.4, main: PG, legs: "stubby", head: 1.05, eyes: "bright", claws: true,
    tail: ({ bx, by, brx, s }) => tube(`M${f1(bx + brx * 0.85)} ${f1(by)} Q${f1(bx + brx + 8 * s)} ${f1(by)} ${f1(bx + brx + 3 * s)} ${f1(by - 15 * s)}`, 4.5, LD) + flower(bx + brx + 2 * s, by - 19 * s, 6 * s, NB, NB2, 7),
    marks: ({ bx, by, brx, bry, s }) => leaf(bx - brx * 0.1, by - bry * 0.5, 12 * s, 4 * s, -20, LD) + leaf(bx + brx * 0.35, by - bry * 0.35, 10 * s, 3.5 * s, -5, LD),
    behindHead: ({ hx, hy, hr, s }) => { let o = ""; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rx = hx + Math.cos(a) * hr * 1.25, ry = hy + Math.sin(a) * hr * 1.12; o += E(rx, ry, 8 * s, 4.2 * s, NB, O + " " + rot(a * 180 / Math.PI, rx, ry)); } return o + E(hx, hy, hr * 1.12, hr * 1.0, NB2, O) + [...Array(12)].map((_, i) => { const a = i * Math.PI / 6; return C(hx + Math.cos(a) * hr * 1.03, hy + Math.sin(a) * hr * 0.92, 1.3 * s, NB); }).join(""); },
    onHead: ({ hx, hy, hr, s }) => [-1, 1].map(d => leaf(hx + d * hr * 0.35, hy - hr * 0.78, 9 * s, 3.4 * s, -90 + d * 28, LD)).join(""),
    afterFace: ({ hx, hy, hr, s }) => Pa(`M${f1(hx)} ${f1(hy - hr * 0.72)} l${f1(3 * s)} ${f1(3.5 * s)} l${f1(-3 * s)} ${f1(3.5 * s)} l${f1(-3 * s)} ${f1(-3.5 * s)}Z`, NB2, `stroke="${NB}" stroke-width="1.2"`) }) +
    sparkles([[-48, -40, 4], [44, -44, 3.5], [50, 4, 3]], NB),
  Snapdrake: () => shadow(24) + biped({ s: 1.05, main: PG, belly: "#E6F7D8", eyes: "sharp", mouth: "fang",
    back: ({ by }) => leafWing(-10, by - 12, -1, 48, 40, RG, RG2) + leafWing(10, by - 12, 1, 48, 40, RG, RG2),
    tail: ({ by, brx }) => tube(`M${f1(brx * 0.5)} ${f1(by + 14)} Q${f1(brx + 24)} ${f1(by + 24)} ${f1(brx + 20)} ${f1(by - 2)} Q${f1(brx + 16)} ${f1(by - 12)} ${f1(brx + 8)} ${f1(by - 8)}`, 5, LD) + leaf(brx + 14, by + 16, 9, 3.5, 60, LD) + C(brx + 8, by - 8, 4.5, RG2, O) + C(brx + 6.5, by - 9.5, 1.3, "#FFFFFF"),
    behindHead: ({ hy, hr }) => [-1, 1].map(d => { const x = d * hr * 0.72, y = hy - hr * 0.55, a = d * 38;
      let t = ""; for (let i = -2; i <= 2; i++) { const tx = x + Math.cos((a - 90 + i * 22) * Math.PI / 180) * hr * 0.66, ty = y + Math.sin((a - 90 + i * 22) * Math.PI / 180) * hr * 0.44; t += Pa(`M${f1(tx - 1.6)} ${f1(ty + 1)} L${f1(tx + (tx - x) * 0.25)} ${f1(ty + (ty - y) * 0.45)} L${f1(tx + 1.6)} ${f1(ty + 1)}Z`, "#FFFFFF", 'stroke="#8a6a5a" stroke-width="0.5"'); }
      return t + E(x, y, hr * 0.7, hr * 0.46, PG, O + " " + rot(a, x, y)) + E(x, y + 1.5, hr * 0.52, hr * 0.3, RG2, rot(a, x, y + 1.5)); }).join(""),
    marks: ({ by, brx, s }) => [-1, 1].map(d => Pa(`M${f1(d * brx * 0.72)} ${f1(by - 6 * s)} l${f1(d * 4 * s)} ${f1(3 * s)} l${f1(-d * 4 * s)} ${f1(3 * s)}`, "none", `stroke="${RG}" stroke-width="1.6" stroke-linecap="round"`)).join("") }),
  Fernwhisp: () => { const fern = (d) => { let o = tube(`M${d * 4} -24 Q${d * 10} -40 ${d * 20} -42 Q${d * 27} -42 ${d * 25} -36 Q${d * 23} -32 ${d * 19} -35`, 2.4, LD); for (const t of [0.25, 0.5, 0.75]) { const x = d * (4 + 14 * t), y = -24 - 18 * t; o += leaf(x, y, 6, 2.4, d > 0 ? -140 : -40, LM); } return o; };
    return shadow(12) + aura(42, MY) + bugWings(0, -2, 1.35, MY2) +
      [-16, 0, 16].map((x, i) => `<path d="M${x * 0.3} 16 Q${x * 0.7} 30 ${x} 38" stroke="${STEM}" stroke-width="1.6" fill="none" stroke-linecap="round"/>` + Pa(`M${x - 3.5} 36 Q${x} 46 ${x + 3.5} 36 Q${x} 39 ${x - 3.5} 36Z`, i === 1 ? MY2 : MY)).join("") +
      [-1, 1].map(fern).join("") +
      leaf(-6, 16, 11, 4, 120, LM) + leaf(6, 16, 11, 4, 60, LM) + leaf(0, 17, 10, 4, 90, LD) +
      E(0, 6, 12, 13, PG, O) + E(0, 9, 7.5, 8, "#E6F7D8") + [-1, 1].map(d => E(d * 11, 4, 3.5, 6, PG, O + " " + rot(d * -30, d * 11, 4))).join("") +
      E(0, -14, 14, 12.5, PG, O) + face(0, -15, 14, "calm", PG, "smile") + flower(9, -25, 4, MY, MY2, 5) +
      sparkles([[-36, -28, 4], [34, -40, 3], [38, 14, 3.5], [-40, 14, 2.5]], MY2); },
  Oakshell: () => shadow(48) + quad({ s: 1.45, main: PG, fat: 1.15, long: 1.0, legs: "stubby", head: 0.92, eyes: "bright",
    tail: ({ bx, by, brx, s }) => Pa(`M${f1(bx + brx * 0.85)} ${f1(by + 2 * s)} L${f1(bx + brx + 6 * s)} ${f1(by + 6 * s)} L${f1(bx + brx * 0.85)} ${f1(by + 9 * s)}Z`, PG),
    marks: ({ bx, by, brx, bry, s }) => { const top = by - bry * 1.02, L = bx - brx * 0.95, R = bx + brx * 0.95, base = by + bry * 0.25;
      let o = Pa(`M${f1(L)} ${f1(base)} Q${f1(L - 2 * s)} ${f1(top)} ${f1(bx)} ${f1(top - 4 * s)} Q${f1(R + 2 * s)} ${f1(top)} ${f1(R)} ${f1(base)}Z`, "#6FB35E");
      o += `<path d="M${f1(L + 1)} ${f1(base - 1.5 * s)} L${f1(R - 1)} ${f1(base - 1.5 * s)}" stroke="${NB}" stroke-width="${f1(3.2 * s)}" stroke-linecap="round"/>`;
      for (const [u, v] of [[-0.45, 0.45], [0, 0.4], [0.45, 0.45], [-0.22, 0.05], [0.22, 0.05]]) { const x = bx + u * brx, y = top + (base - top) * (0.15 + v) ; let hx = ""; for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; hx += (k ? "L" : "M") + f1(x + Math.cos(a) * 5.4 * s) + " " + f1(y + Math.sin(a) * 4.4 * s); } o += `<path d="${hx}Z" fill="none" stroke="${NB}" stroke-width="1.1" opacity=".9"/>`; }
      const tx = bx + 6 * s, ty = top - 2 * s; { const s0 = s; s = s0 * 0.8; }
      o += `<rect x="${f1(tx - 2.6 * s)}" y="${f1(ty - 14 * s)}" width="${f1(5.2 * s)}" height="${f1(16 * s)}" rx="${f1(1.5 * s)}" fill="${BARK}" ${O}/>` + `<path d="M${f1(tx)} ${f1(ty - 9 * s)} l${f1(6 * s)} ${f1(-5 * s)}" stroke="${BARK}" stroke-width="${f1(2.4 * s)}" stroke-linecap="round"/>`;
      o += C(tx - 9 * s, ty - 18 * s, 9 * s, LD, O) + C(tx + 9 * s, ty - 20 * s, 9 * s, LD, O) + C(tx, ty - 26 * s, 11 * s, LM, O) + C(tx + 3 * s, ty - 16 * s, 8 * s, LM, O);
      for (const [dx, dy] of [[-10, -20], [8, -26], [-2, -32], [12, -16], [-4, -17]]) o += flower(tx + dx * s, ty + dy * s, 3.4 * s, NB2, NB, 5);
      for (const [dx, dy] of [[4, -21], [-8, -27]]) o += C(tx + dx * s, ty + dy * s, 1.9 * s, NB, O);
      return o; },
    afterFace: ({ hx, hy, hr, s }) => leaf(hx + hr * 0.2, hy - hr * 0.85, 8 * s, 3 * s, -60, LM) }) + sparkles([[-48, -46, 3.5], [50, -56, 3]], NB),
  "Prickle Rex": () => shadow(36) + biped({ s: 1.2, main: PG, belly: "#E6F7D8", wide: 1.08, eyes: "sharp", mouth: "grin",
    back: ({ by, brx, bry, s }) => [...Array(7)].map((_, i) => { const t = Math.PI * (1.08 + i * 0.14), x = Math.cos(t) * brx * 1.02, y = by + Math.sin(t) * bry * 1.02, ox = Math.cos(t) * 9 * s, oy = Math.sin(t) * 9 * s; return Pa(`M${f1(x - oy * 0.45)} ${f1(y + ox * 0.45)} L${f1(x + ox)} ${f1(y + oy)} L${f1(x + oy * 0.45)} ${f1(y - ox * 0.45)}Z`, RG, O + ' stroke-linejoin="round"'); }).join(""),
    tail: ({ by, brx, s }) => tube(`M${f1(brx * 0.4)} ${f1(by + 14 * s)} Q${f1(brx + 22 * s)} ${f1(by + 22 * s)} ${f1(brx + 22 * s)} ${f1(by + 4 * s)}`, 10, PG) + [0, 1, 2].map(i => Pa(`M${f1(brx + 4 * s + i * 7 * s)} ${f1(by + 12 * s - i * 4 * s)} l${f1(2 * s)} ${f1(-6 * s)} l${f1(3 * s)} ${f1(5 * s)}Z`, RG)).join(""),
    marks: ({ by, brx, bry, s }) => [[-0.7, -0.3], [-0.75, 0.25], [0.7, -0.3], [0.75, 0.25], [-0.55, -0.7], [0.55, -0.7]].map(([u, v]) => `<path d="M${f1(u * brx - 1.6)} ${f1(by + v * bry)} l1.6 -2.4 l1.6 2.4" stroke="#FFFFFF" stroke-width="1" fill="none" stroke-linecap="round"/>`).join(""),
    onHead: ({ hy, hr, s }) => [-1, 0, 1].map(k => Pa(`M${f1(k * 6 * s - 2.5 * s)} ${f1(hy - hr * 0.8)} l${f1(2.5 * s)} ${f1(-5 * s)} l${f1(2.5 * s)} ${f1(5 * s)}Z`, RG)).join("") + flower(hr * 0.62, hy - hr * 0.78, 7 * s, RG2, "#FFD54A", 6) }),
  Mooncap: () => shadow(16) + aura(44, MY) +
    [[-34, 10, 2.5], [36, 0, 2], [-28, -4, 1.6], [30, 20, 1.8], [24, -50, 1.5]].map(([x, y, r]) => C(x, y, r, MY2, 'fill-opacity="0.8"')).join("") +
    [-1, 1].map(d => leaf(d * 7, 26, 8, 3, d > 0 ? 20 : 160, LD)).join("") +
    E(0, 15, 12, 12, PG, O) + E(0, 18, 7, 7, "#E6F7D8") + [-1, 1].map(d => E(d * 11, 13, 3.2, 5.5, PG, O + " " + rot(d * -35, d * 11, 13))).join("") +
    E(0, -4, 15, 13, PG, O) + face(0, -4, 14, "calm", PG, "smile") +
    Pa("M-34 -16 Q-33 -50 0 -52 Q33 -50 34 -16 Q0 -10 -34 -16Z", MY) + E(0, -16, 32, 4.5, "#EEE6FF", O) +
    [[-18, -30, 5], [4, -42, 4.5], [20, -28, 4], [-4, -26, 3], [-26, -22, 2.6], [26, -20, 2.4]].map(([x, y, r]) => C(x, y, r, MY2, O)).join("") +
    Pa("M8 -58 A7 7 0 1 0 16 -48 A5.5 5.5 0 1 1 8 -58Z", MY2, O) +
    sparkles([[-42, -30, 3.5], [42, -40, 3], [44, 18, 3]], MY2),
  Blossomane: () => shadow(40) + quad({ s: 1.3, main: PG, legs: "long", hoof: NB, head: 0.95, eyes: "bright",
    back: ({ bx, by, s }) => leafWing(bx - 4 * s, by - 6 * s, 1, 34 * s, 30 * s, LM, NB),
    tail: ({ bx, by, brx, s }) => [0, 1, 2].map(i => flower(bx + brx + 4 * s + i * 2 * s, by - 2 * s + i * 8 * s, (7 - i) * s, NB2, NB, 5, i)).join(""),
    marks: ({ bx, by, brx, bry, s }) => [-0.3, 0, 0.3].map((u, i) => leaf(bx + u * brx, by - bry * 0.85, 8 * s, 3 * s, -80 + i * 20, NB, "#a07a10")).join(""),
    behindHead: ({ hx, hy, hr, s }) => ears(hx, hy, hr, "pony", PG) + [[0.75, -0.75, 7], [1.15, -0.25, 6.5], [1.25, 0.35, 6], [0.3, -1.0, 6]].map(([u, v, r], i) => flower(hx + u * hr, hy + v * hr, r * s, NB2, NB, 5, i * 0.6)).join(""),
    onHead: ({ hx, hy, hr, s }) => uniHorn(hx, hy - hr * 0.8, s, NB) + flower(hx - hr * 0.55, hy - hr * 0.75, 4.5 * s, NB2, NB, 5) }) +
    sparkles([[-44, -48, 3.5], [44, -50, 3], [-50, 0, 2.5]], NB),
  Ivyfang: () => shadow(32) + quad({ s: 1.25, main: PG, head: 1.0, eyes: "sharp", mouth: "fang", claws: true,
    tail: ({ bx, by, brx, s }) => [0, 1, 2, 3].map(i => leaf(bx + brx * 0.8 + i * 3 * s, by - i * 7 * s, 16 * s, 6.5 * s, -25 - i * 22, i % 2 ? RG : "#5E5274", "#2f2838")).join("") + [[0, 0], [3, 2], [-1, 3.5]].map(([dx, dy]) => C(bx + brx + 10 * s + dx * s, by - 30 * s + dy * s, 2.6 * s, RG2, O)).join(""),
    marks: ({ bx, by, brx, bry, s }) => `<path d="M${f1(bx - brx * 0.8)} ${f1(by + bry * 0.4)} Q${f1(bx - brx * 0.2)} ${f1(by - bry * 0.9)} ${f1(bx + brx * 0.3)} ${f1(by + bry * 0.1)} T${f1(bx + brx * 0.85)} ${f1(by - bry * 0.3)}" stroke="${RG}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` +
      [[-0.55, -0.15, -60], [-0.05, -0.35, 20], [0.45, -0.05, -40]].map(([u, v, a]) => leaf(bx + u * brx, by + v * bry, 7 * s, 2.8 * s, a, RG, "#2f2838")).join("") + C(bx + 0.2 * brx, by + 0.15 * bry, 2 * s, RG2, O),
    behindHead: ({ hx, hy, hr, s }) => ears(hx, hy, hr, "fox", PG, RG),
    onHead: ({ hx, hy, hr, s }) => Pa(`M${f1(hx - hr * 1.0)} ${f1(hy - 1 * s)} Q${f1(hx)} ${f1(hy - hr * 0.5)} ${f1(hx + hr * 1.0)} ${f1(hy - 1 * s)} Q${f1(hx)} ${f1(hy + hr * 0.32)} ${f1(hx - hr * 1.0)} ${f1(hy - 1 * s)}Z`, RG, "") + leaf(hx + hr * 0.15, hy - hr * 0.82, 8 * s, 3 * s, -70, RG, "#2f2838") }),
  Lilyloom: () => E(0, 30, 44, 9, MY2, O) + Pa("M0 30 L22 22 L14 31Z", "#C9F4E6", "") + `<ellipse cx="0" cy="34" rx="52" ry="5" fill="none" stroke="${MY2}" stroke-width="1" opacity=".6"/>` +
    flower(-30, 26, 6, MY, "#FFE07A", 6) + flower(32, 27, 5, "#FFFFFF", MY2, 6) + aura(42, MY) +
    [-1, 1].map(d => tube(`M${d * 8} 4 Q${d * 30} 0 ${d * 36} 16`, 3, MY2)).join("") +
    E(0, 12, 15, 13, PG, O) + E(0, 15, 9, 8, "#E6F7D8") + [-1, 1].map(d => E(d * 9, 23, 6, 3.5, PG, O)).join("") +
    [...Array(7)].map((_, i) => { const a = Math.PI * (1.12 + i * 0.127), x = Math.cos(a) * 17, y = -16 + Math.sin(a) * 15; return E(x, y, 8, 4, i % 2 ? MY : "#D3C2FF", O + " " + rot(a * 180 / Math.PI, x, y)); }).join("") +
    [-1, 1].map(d => leaf(d * 10, -22, 13, 4.5, d > 0 ? -25 : -155, LM)).join("") +
    E(0, -14, 15, 13.5, PG, O) + face(0, -14, 15, "calm", PG, "smile") + C(0, -29, 3, MY2, O) +
    sparkles([[-42, -36, 3.5], [40, -40, 3], [46, 6, 2.5]], MY)
});

// Leafy extras for the plant rookie and champions (they use the shared body shapes).
function extra(id) { return EXTRA[id] || null; }
// Draw one ultimate. hook (optional) adds outfit layers: behind = behind the body, body = on the body, front = on top.
// Returns the drawing plus where its face and body are.
function drawUlt(id, hook) {
  FACE = null; BODY = null; HOOK = hook || null;
  let svg = ULT[id]();
  const info = { face: FACE, body: BODY };
  if (hook && hook.behind && (!BODY || BODY.kind !== "biped")) svg = hook.behind(info) + svg;
  if (hook && hook.front) svg += hook.front(info);
  HOOK = null;
  return { svg, info };
}
const api = { LINES, ULT, drawUlt, extra };
if (typeof module !== "undefined" && module.exports) module.exports = api;
root.SWC_ULTS = api;
})(typeof window !== "undefined" ? window : globalThis);
