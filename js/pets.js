/* Skylar's Wonder Creatures: pet data and drawings.
   All 52 creatures are original. Drawings follow the agreed "v3" look:
   tiny round rookies, head-and-body champions, big standing ultimates. */
(function (root) {
  "use strict";

  // Soft main colour per family (set by the rookie for the whole line)
  const SOFT = { fire: "#FBB27E", ice: "#A9DBF7", spark: "#FBE27C", leaf: "#9ED98A" };
  const FAMILY_NAME = { fire: "Fire", ice: "Ice", spark: "Spark", leaf: "Plant" };
  const FAMILY_DESC = { fire: "warm orange", ice: "sky blue", spark: "sunny yellow", leaf: "leaf green" };
  const FAMILIES = ["fire", "ice", "spark", "leaf"];

  // name, branch, features, accent, children
  const TREE = {
    fire: {
      rookie: ["Toasty", ["flametail"], "#FFD35A"],
      champs: [
        ["Blazy", "playful", ["foxears", "mane", "flametail"], "#FFE04A", [
          ["Sunny", "noble", ["dragon"], "#F2C230", "Baby sun dragon with a gold crest"],
          ["Smudge", "rogue", ["wolf"], "#555060", "Smoky little wolf"],
          ["Lumi", "mystic", ["bird"], "#FFE89A", "Glowing phoenix chick"]]],
        ["Cocoa", "hearty", ["roundears", "patches", "mane"], "#8B5A3C", [
          ["Lava Cake", "noble", ["dino", "frill"], "#C8323A", "Chubby volcano dinosaur with a three-horned frill"],
          ["Pepper", "rogue", ["dragon", "spikes"], "#2b2b2b", "Spiky little dragon with tiny wings"],
          ["Toffee", "mystic", ["unicorn"], "#D99A4E", "Fluffy fire unicorn with a caramel mane"]]],
        ["Cinnamon", "gentle", ["roundears", "belly"], "#FFF1D6", [
          ["Honeyglow", "noble", ["griffin"], "#F2C230", "Sun griffin cub"],
          ["Cinder", "rogue", ["salamander"], "#C8323A", "Ember salamander"],
          ["Lantern", "mystic", ["foxears", "lantern"], "#FFF3A0", "Fox spirit with a glowing lantern tail"]]]
      ]
    },
    ice: {
      rookie: ["Snowbun", ["bunears"], "#FFFFFF"],
      champs: [
        ["Slushie", "playful", ["roundears", "swirl", "tail"], "#7FE0C4", [
          ["Twinkle", "noble", ["seadragon"], "#E39BE8", "Aurora sea dragon"],
          ["Misty", "rogue", ["ghost"], "#C9CED6", "Little ice ghost"],
          ["Ripple", "mystic", ["sprite"], "#7FE0C4", "Water sprite"]]],
        ["Marshmallow", "hearty", ["bearears", "whiteback"], "#FFFFFF", [
          ["Snowdrop", "noble", ["unicorn", "shield"], "#FFFFFF", "Snow unicorn with ice shields"],
          ["Boulder Bun", "rogue", ["mammoth"], "#7A8696", "Woolly mammoth calf"],
          ["Dreamy", "mystic", ["whale"], "#FFFFFF", "Floating cloud whale"]]],
        ["Snowglobe", "gentle", ["bubbleears", "belly"], "#E8F6FF", [
          ["Crystal", "noble", ["dragon"], "#D8F2FF", "Crystal dragon"],
          ["Hailstone", "rogue", ["yeti"], "#7A8696", "Frosty yeti cub"],
          ["Moonbeam", "mystic", ["alien"], "#E8E3FF", "Moon alien with glowing antennae"]]]
      ]
    },
    spark: {
      rookie: ["Zippy", ["backspark"], "#FFFFFF"],
      champs: [
        ["Fizzwing", "playful", ["wings", "tail"], "#9BE05A", [
          ["Boomie", "noble", ["bird"], "#4AA8F2", "Thunderbird chick"],
          ["Plum Fizz", "rogue", ["alien"], "#9A5AD0", "Purple spark alien"],
          ["Wisp", "mystic", ["sprite"], "#FFFFFF", "Tiny star fairy"]]],
        ["Bumblebolt", "hearty", ["stripes", "wings"], "#2b2b2b", [
          ["Rumble", "noble", ["dino", "backspark"], "#F28C3A", "Baby dinosaur with lightning spikes"],
          ["Crackle", "rogue", ["dragon"], "#2E3A6E", "Storm dragon"],
          ["Buzzy", "mystic", ["pony", "stripes"], "#2b2b2b", "Winged pony with bee stripes"]]],
        ["Glimmer", "gentle", ["glow", "roundears"], "#FFF8D0", [
          ["Sparkle", "noble", ["unicorn"], "#FFFFFF", "Star unicorn"],
          ["Jolt", "rogue", ["alien", "oneeye"], "#2E3A6E", "One-eyed alien with a spark antenna"],
          ["Glowy", "mystic", ["jelly"], "#FFF3A0", "Floating jelly alien"]]]
      ]
    },
    // v4: the plant family. Ultimates have their own drawings in ults.js; rookie and champions get leafy extras there too.
    leaf: {
      rookie: ["Budlet", [], "#FFE07A"],
      champs: [
        ["Cloverhop", "playful", ["bunears", "tail"], "#FFB8D4", [
          ["Sunroar", "noble", ["lion"], "#9ED98A", "Sunflower lion cub with a golden petal mane"],
          ["Snapdrake", "rogue", ["dragon"], "#9ED98A", "Little flytrap dragon with leafy wings"],
          ["Fernwhisp", "mystic", ["sprite"], "#9ED98A", "Floating fern fairy with mint wings"]]],
        ["Mosswump", "hearty", ["bearears", "patches"], "#5DB85A", [
          ["Oakshell", "noble", ["tortoise"], "#9ED98A", "Giant tortoise carrying a blossom tree"],
          ["Prickle Rex", "rogue", ["dino"], "#9ED98A", "Cactus dino with a crimson flower"],
          ["Mooncap", "mystic", ["floaty"], "#9ED98A", "Glowing mushroom spirit that drifts at night"]]],
        ["Petalpuff", "gentle", ["roundears", "belly"], "#FFF4D6", [
          ["Blossomane", "noble", ["unicorn"], "#9ED98A", "Blossom unicorn with a mane of blue flowers"],
          ["Ivyfang", "rogue", ["fox"], "#9ED98A", "Sly ivy fox with a leafy mask"],
          ["Lilyloom", "mystic", ["floaty"], "#9ED98A", "Water-lily fawn on a floating lily pad"]]]
      ]
    }
  };

  const ROOKIE_DESC = {
    Toasty: "A warm little blob with a flickering flame tail",
    Snowbun: "A soft snowy bun with long floppy ears",
    Zippy: "A fizzy little blob with sparks on its back",
    Budlet: "A round little bud with a two-leaf sprout on top"
  };
  const CHAMP_DESC = {
    Blazy: "Sporty fox pup with a sunny yellow mane",
    Cocoa: "Sturdy cub with cosy brown patches",
    Cinnamon: "Round, gentle cub with a cream belly",
    Slushie: "Playful pup with mint swirls",
    Marshmallow: "Big fluffy bear with a snowy white back",
    Snowglobe: "Soft little bear with clear bubble ears",
    Fizzwing: "Zippy flyer with lime wings",
    Bumblebolt: "Buzzy flyer with black bee stripes",
    Glimmer: "Calm little cub with a pale glow",
    Cloverhop: "Bouncy bunny with clover leaves and a pink blossom tail",
    Mosswump: "Chubby moss cub with a tiny mushroom hat",
    Petalpuff: "Soft puff with a ring of pink petals"
  };

  // Build a flat list of all 52 pets
  const PETS = {};
  const ORDER = [];
  for (const fam of FAMILIES) {
    const t = TREE[fam];
    const [rn, rf, racc] = t.rookie;
    PETS[rn] = { id: rn, family: fam, stage: "rookie", branch: "rookie", feats: rf, acc: racc, desc: ROOKIE_DESC[rn], parent: null, children: [] };
    ORDER.push(rn);
    for (const [cn, cbr, cf, cacc, ults] of t.champs) {
      PETS[cn] = { id: cn, family: fam, stage: "champ", branch: cbr, feats: cf, acc: cacc, desc: CHAMP_DESC[cn], parent: rn, children: [] };
      PETS[rn].children.push(cn);
      ORDER.push(cn);
    }
  }
  for (const fam of FAMILIES) {
    for (const [cn, , cf, , ults] of TREE[fam].champs) {
      for (const [un, ubr, uf, uacc, udesc] of ults) {
        const keep = cf.filter(f => ["patches", "stripes", "swirl", "belly", "whiteback", "glow"].includes(f));
        PETS[un] = { id: un, family: fam, stage: "ult", branch: ubr, feats: uf.concat(keep), acc: uacc, desc: udesc, parent: cn, children: [] };
        PETS[cn].children.push(un);
        ORDER.push(un);
      }
    }
  }
  const ROOKIE_OF = { fire: "Toasty", ice: "Snowbun", spark: "Zippy", leaf: "Budlet" };

  // Hints shown on locked collector's cards
  function hintFor(id) {
    const p = PETS[id];
    if (p.stage === "rookie") {
      return { fire: "Hatches from an egg given warm baths", ice: "Hatches from an egg given cold baths", spark: "Hatches from an egg that was shaken a lot", leaf: "Hatches from an egg given lots of sunbathing" }[p.family];
    }
    if (p.stage === "champ") {
      const how = { playful: "loves berries, play, fetch and grooming", hearty: "loves meat, fetch, showers and poop clean-ups", gentle: "loves berries, petting, grooming and quick poop clean-ups" }[p.branch];
      return `Grows from ${p.parent}. It ${how}`;
    }
    const how = { noble: "given berries, fetch, grooming and showers", rogue: "given meat, play, fetch and poop clean-ups", mystic: "given berries, petting, grooming and quick poop clean-ups" }[p.branch];
    return `Grows from ${p.parent} when it's ${how}`;
  }

  // ---------- Drawing (port of the agreed v3 drawing code) ----------
  const DARK = "#3a2a2a";
  const LINE = 'class="o"';
  const f1 = n => (Math.round(n * 10) / 10).toFixed(1);
  function E(x, y, rx, ry, fill, extra) {
    return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" ${extra || ""}/>`;
  }

  function critter(cx, cy, stage, main, acc, feats, branch, hook) {
    const o = [];
    let s, H, B;
    if (stage === "rookie") { s = 0.8; H = [cx, cy, 24 * s, 21 * s]; B = H; }
    else if (stage === "champ") { s = 1.0; H = [cx, cy - 13, 17, 15]; B = [cx, cy + 13, 15, 13]; }
    else { s = 1.3; H = [cx, cy - 20 * s, 16 * s, 14 * s]; B = [cx, cy + 8 * s, 14 * s, 17 * s]; }
    const [hx, hy, hrx, hry] = H; const [bx, by, brx, bry] = B;
    const has = (...k) => k.some(x => feats.includes(x));

    if (stage === "ult") o.push(`<circle class="aura" cx="${cx}" cy="${cy}" r="56" fill="#FFE07A" fill-opacity="0.18" stroke="#F2C230" stroke-width="0.8" stroke-opacity="0.7"/>`);
    if (has("glow")) o.push(`<circle cx="${f1(bx)}" cy="${f1((hy + by) / 2)}" r="${f1(Math.max(hry + bry, hrx) + 6 * s)}" fill="${acc}" fill-opacity="0.5"/>`);
    if (branch === "mystic") o.push(`<circle cx="${cx}" cy="${cy}" r="48" fill="none" stroke="#C9B6FF" stroke-width="1" stroke-dasharray="2 3"/>`);
    if (has("dragon", "griffin", "wings", "pony", "bird", "seadragon")) {
      // v3: bigger wings for champions
      const w = (stage === "champ" ? 22 : 15) * s, up = (stage === "champ" ? 16 : 10) * s;
      for (const d of [-1, 1]) {
        const x0 = bx + d * brx * 0.5;
        o.push(`<g class="wing ${d < 0 ? "wing-l" : "wing-r"}"><path d="M${f1(x0)} ${f1(by - bry * 0.4)} Q${f1(bx + d * (brx + w))} ${f1(by - bry - up)} ${f1(bx + d * (brx + w * 0.7))} ${f1(by + 2 * s)} Q${f1(bx + d * (brx + 3))} ${f1(by - 2 * s)} ${f1(x0)} ${f1(by + bry * 0.2)}Z" fill="${acc}" ${LINE}/>` + (stage === "champ" ? `<path d="M${f1(x0 + d * 3)} ${f1(by - bry * 0.3)} Q${f1(bx + d * (brx + w * 0.6))} ${f1(by - bry - up * 0.55)} ${f1(bx + d * (brx + w * 0.55))} ${f1(by - 2 * s)}" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="1.2" stroke-linecap="round"/>` : "") + `</g>`);
      }
    }
    if (has("sprite")) {
      for (const d of [-1, 1]) {
        const x = bx + d * (brx + 5 * s), y = by - bry * 0.5;
        o.push(E(x, y, 10 * s, 5.5 * s, acc, `class="wing" fill-opacity="0.6" stroke="#7a9ab0" stroke-width="0.6" transform="rotate(${d * -30} ${f1(x)} ${f1(y)})"`));
      }
    }
    if (has("flametail")) {
      o.push(`<path class="tail" d="M${f1(bx + brx * 0.8)} ${f1(by + bry * 0.3)} Q${f1(bx + brx + 14 * s)} ${f1(by)} ${f1(bx + brx + 8 * s)} ${f1(by - bry - 4 * s)} Q${f1(bx + brx + 3 * s)} ${f1(by - bry * 0.3)} ${f1(bx + brx * 0.6)} ${f1(by - bry * 0.1)}Z" fill="${acc}" ${LINE}/>`);
    } else if (has("tail", "salamander", "wolf", "dragon", "dino")) {
      const L = (has("salamander") ? 22 : 14) * s;
      o.push(`<path class="tail" d="M${f1(bx + brx * 0.7)} ${f1(by + bry * 0.4)} Q${f1(bx + brx + L)} ${f1(by + bry * 0.5)} ${f1(bx + brx + L * 0.8)} ${f1(by - bry * 0.4)}" fill="none" stroke="${main}" stroke-width="${f1(5 * s)}" stroke-linecap="round"/>`);
    }
    if (has("whale")) o.push(`<path class="tail" d="M${f1(bx + brx * 0.8)} ${f1(by)} L${f1(bx + brx + 13 * s)} ${f1(by - 10 * s)} L${f1(bx + brx + 11 * s)} ${f1(by + 8 * s)}Z" fill="${main}" ${LINE}/>`);
    if (has("jelly")) {
      for (let i = 0; i < 5; i++) {
        const x = bx - brx * 0.7 + i * brx * 0.35;
        o.push(`<path d="M${f1(x)} ${f1(by + bry * 0.6)} q${f1(3 * s)} ${f1(8 * s)} 0 ${f1(16 * s)}" fill="none" stroke="${main}" stroke-width="${f1(2.5 * s)}" stroke-linecap="round"/>`);
      }
    }
    if (hook && hook.behind) o.push(hook.behind);
    const ghosty = has("ghost", "jelly", "whale");
    if (stage === "champ" && !ghosty) for (const d of [-1, 1]) o.push(E(bx + d * brx * 0.5, by + bry * 0.9, 5, 3.5, main, LINE));
    if (stage === "ult" && !ghosty) {
      for (const d of [-1, 1]) {
        const lx = bx + d * brx * 0.45;
        o.push(`<rect x="${f1(lx - 4.5 * s)}" y="${f1(by + bry * 0.6)}" width="${f1(9 * s)}" height="${f1(11 * s)}" rx="${f1(4 * s)}" fill="${main}" ${LINE}/>`);
        const fy = by + bry * 0.6 + 11 * s;
        for (const k of [-2.5, 0, 2.5]) o.push(`<line x1="${f1(lx + k * s)}" y1="${f1(fy - 2.5 * s)}" x2="${f1(lx + k * s)}" y2="${f1(fy)}" stroke="${DARK}" stroke-width="0.7"/>`);
      }
    }
    if (stage !== "rookie") {
      if (has("ghost")) {
        o.push(`<path d="M${f1(bx - brx)} ${f1(by + bry)} L${f1(bx - brx)} ${f1(by - bry * 0.3)} A${f1(brx)} ${f1(bry)} 0 0 1 ${f1(bx + brx)} ${f1(by - bry * 0.3)} L${f1(bx + brx)} ${f1(by + bry)} q${f1(-brx / 3)} ${f1(-6 * s)} ${f1(-brx * 2 / 3)} 0 q${f1(-brx / 3)} ${f1(-6 * s)} ${f1(-brx * 2 / 3)} 0 q${f1(-brx / 3)} ${f1(-6 * s)} ${f1(-brx * 2 / 3)} 0Z" fill="${main}" ${LINE}/>`);
      } else o.push(E(bx, by, brx, bry, main, LINE));
    }
    function bodymarks() {
      const r = [];
      if (has("belly", "whale") || stage === "ult") r.push(E(bx, by + bry * 0.3, brx * 0.6, bry * 0.5, has("belly", "whale") ? acc : "#FFFFFF", 'fill-opacity="0.85"'));
      if (has("patches", "salamander")) for (const [dx, dy, rr] of [[-0.55, 0.2, 4], [0.5, 0.35, 3], [0.25, -0.4, 3]]) r.push(`<circle cx="${f1(bx + dx * brx)}" cy="${f1(by + dy * bry)}" r="${f1(rr * s)}" fill="${acc}"/>`);
      if (has("stripes")) for (const dx of [-0.45, 0, 0.45]) r.push(`<rect x="${f1(bx + dx * brx - 2.5 * s)}" y="${f1(by)}" width="${f1(5 * s)}" height="${f1(bry * 0.75)}" rx="${f1(2 * s)}" fill="${acc}"/>`);
      if (has("swirl")) r.push(`<path d="M${f1(bx - brx * 0.5)} ${f1(by + bry * 0.4)} q${f1(5 * s)} ${f1(-8 * s)} ${f1(10 * s)} 0 q${f1(5 * s)} ${f1(8 * s)} ${f1(10 * s)} 0" fill="none" stroke="${acc}" stroke-width="${f1(2.5 * s)}"/>`);
      if (has("yeti")) for (let i = 0; i < 6; i++) { const x = bx - brx * 0.75 + i * brx * 0.3; r.push(`<path d="M${f1(x)} ${f1(by + bry * 0.75)} l${f1(3 * s)} ${f1(5 * s)} l${f1(3 * s)} ${f1(-5 * s)}" fill="${main}" ${LINE}/>`); }
      return r;
    }
    if (stage !== "rookie") o.push(...bodymarks());
    if (hook && hook.body) o.push(hook.body);
    if (stage === "ult" && !ghosty) for (const d of [-1, 1]) o.push(E(bx + d * (brx - 1), by - bry * 0.15, 4 * s, 7 * s, main, LINE + ` transform="rotate(${d * -25} ${f1(bx + d * (brx - 1))} ${f1(by - bry * 0.15)})"`));
    if (has("shield")) o.push(`<path d="M${f1(bx - brx - 3 * s)} ${f1(by - 3 * s)} l${f1(8 * s)} ${f1(-3 * s)} l0 ${f1(12 * s)} l${f1(-8 * s)} ${f1(3 * s)}Z" fill="${acc}" stroke="#7a9ab0" stroke-width="0.8"/>`);
    if (has("lantern")) o.push(`<line x1="${f1(bx + brx)}" y1="${f1(by)}" x2="${f1(bx + brx + 9 * s)}" y2="${f1(by - 14 * s)}" stroke="${DARK}" stroke-width="1"/><circle class="lamp" cx="${f1(bx + brx + 9 * s)}" cy="${f1(by - 9 * s)}" r="${f1(5 * s)}" fill="${acc}" ${LINE}/>`);
    if (has("mane", "unicorn", "pony")) o.push(E(hx, hy - hry * 0.45, hrx * 0.95, hry * 0.7, acc, LINE));
    if (has("frill")) o.push(E(hx, hy - hry * 0.5, hrx * 1.15, hry * 0.6, acc, LINE));
    if (has("foxears", "wolf", "griffin")) {
      for (const d of [-1, 1]) {
        o.push(`<polygon points="${f1(hx + d * hrx * 0.8)},${f1(hy - hry * 0.35)} ${f1(hx + d * hrx * 0.65)},${f1(hy - hry - 10 * s)} ${f1(hx + d * hrx * 0.15)},${f1(hy - hry * 0.8)}" fill="${main}" ${LINE} stroke-linejoin="round"/>`);
        o.push(`<polygon points="${f1(hx + d * hrx * 0.67)},${f1(hy - hry * 0.5)} ${f1(hx + d * hrx * 0.6)},${f1(hy - hry - 4 * s)} ${f1(hx + d * hrx * 0.32)},${f1(hy - hry * 0.78)}" fill="#FFC8D0"/>`);
      }
    }
    if (has("roundears", "bearears", "yeti")) for (const d of [-1, 1]) o.push(`<circle cx="${f1(hx + d * hrx * 0.65)}" cy="${f1(hy - hry * 0.85)}" r="${f1(6 * s)}" fill="${main}" ${LINE}/><circle cx="${f1(hx + d * hrx * 0.65)}" cy="${f1(hy - hry * 0.85)}" r="${f1(3 * s)}" fill="#FFC8D0"/>`);
    if (has("bunears")) for (const d of [-1, 1]) o.push(E(hx + d * hrx * 0.4, hy - hry - 7 * s, 5 * s, 12 * s, main, LINE) + E(hx + d * hrx * 0.4, hy - hry - 6 * s, 2.3 * s, 8 * s, "#FFC8D0"));
    if (has("bubbleears")) for (const d of [-1, 1]) o.push(`<circle cx="${f1(hx + d * hrx * 0.7)}" cy="${f1(hy - hry * 0.85)}" r="${f1(7 * s)}" fill="#FFFFFF" fill-opacity="0.55" stroke="#7a9ab0" stroke-width="0.8"/>`);
    if (has("backspark", "spikes", "dino", "dragon", "seadragon")) {
      const n = 5;
      for (let i = 0; i < n; i++) {
        const a = Math.PI * (0.2 + 0.6 * i / (n - 1));
        const x = hx - Math.cos(a) * hrx * 0.85, y = hy - Math.sin(a) * hry * 0.95;
        const col = has("backspark") ? acc : main;
        o.push(`<polygon points="${f1(x - 4 * s)},${f1(y + 2 * s)} ${f1(x)},${f1(y - 8 * s)} ${f1(x + 4 * s)},${f1(y + 2 * s)}" fill="${col}" ${LINE} stroke-linejoin="round"/>`);
      }
    }
    if (has("alien")) for (const d of [-1, 1]) o.push(`<line x1="${f1(hx + d * 5 * s)}" y1="${f1(hy - hry + 2 * s)}" x2="${f1(hx + d * 10 * s)}" y2="${f1(hy - hry - 12 * s)}" stroke="${DARK}" stroke-width="1.2"/><circle class="lamp" cx="${f1(hx + d * 10 * s)}" cy="${f1(hy - hry - 13 * s)}" r="${f1(3.2 * s)}" fill="${acc}" ${LINE}/>`);
    if (has("mammoth")) for (const d of [-1, 1]) o.push(`<path d="M${f1(hx + d * 6 * s)} ${f1(hy + 8 * s)} q${f1(d * 10 * s)} ${f1(10 * s)} ${f1(d * 14 * s)} 0" fill="none" stroke="#FFF8E6" stroke-width="${f1(3 * s)}" stroke-linecap="round"/>`);
    o.push(E(hx, hy, hrx, hry, main, LINE));
    if (stage === "rookie") o.push(...bodymarks());
    if (has("whiteback")) o.push(`<path d="M${f1(hx - hrx * 0.9)} ${f1(hy - hry * 0.3)} A${f1(hrx)} ${f1(hry)} 0 0 1 ${f1(hx + hrx * 0.9)} ${f1(hy - hry * 0.3)} Q${f1(hx)} ${f1(hy - hry * 0.55)} ${f1(hx - hrx * 0.9)} ${f1(hy - hry * 0.3)}Z" fill="${acc}"/>`);
    if (has("unicorn")) o.push(`<polygon points="${f1(hx - 3 * s)},${f1(hy - hry + 2 * s)} ${f1(hx)},${f1(hy - hry - 14 * s)} ${f1(hx + 3 * s)},${f1(hy - hry + 2 * s)}" fill="#FFE07A" stroke="#a07a10" stroke-width="0.6"/>`);
    if (has("dragon", "seadragon")) for (const d of [-1, 1]) o.push(`<path d="M${f1(hx + d * hrx * 0.35)} ${f1(hy - hry * 0.85)} q${f1(d * 2 * s)} ${f1(-9 * s)} ${f1(d * 7 * s)} ${f1(-10 * s)}" fill="none" stroke="#FFF2C0" stroke-width="${f1(2.6 * s)}" stroke-linecap="round"/>`);
    // Face: big cute eyes (open eyes in .eye, closed eyes in .eyec for sleep/blink)
    const ey = hy - 0.5 * s, es = (stage === "rookie" ? 1.25 : 1.0) * s;
    const closed = [];
    if (has("oneeye")) {
      o.push(`<g class="eye"><circle cx="${f1(hx)}" cy="${f1(ey)}" r="${f1(6.5 * es)}" fill="#FFFFFF" stroke="${DARK}" stroke-width="0.8"/><circle cx="${f1(hx)}" cy="${f1(ey)}" r="${f1(4 * es)}" fill="${DARK}"/><circle cx="${f1(hx + 1.4 * es)}" cy="${f1(ey - 1.5 * es)}" r="${f1(1.4 * es)}" fill="#FFFFFF"/></g>`);
      closed.push(`<path d="M${f1(hx - 5 * es)} ${f1(ey)} q${f1(5 * es)} ${f1(4 * es)} ${f1(10 * es)} 0" fill="none" stroke="${DARK}" stroke-width="1.5" stroke-linecap="round"/>`);
    } else {
      const eyes = [];
      for (const d of [-1, 1]) {
        const ex = hx + d * hrx * 0.38;
        if (branch === "mystic") eyes.push(`<path d="M${f1(ex - 3.5 * es)} ${f1(ey)} q${f1(3.5 * es)} ${f1(3.5 * es)} ${f1(7 * es)} 0" fill="none" stroke="${DARK}" stroke-width="1.5" stroke-linecap="round"/>`);
        else eyes.push(`<ellipse cx="${f1(ex)}" cy="${f1(ey)}" rx="${f1(3.6 * es)}" ry="${f1(4.3 * es)}" fill="${DARK}"/><circle cx="${f1(ex + 1.3 * es)}" cy="${f1(ey - 1.6 * es)}" r="${f1(1.5 * es)}" fill="#FFFFFF"/><circle cx="${f1(ex - 1.2 * es)}" cy="${f1(ey + 1.7 * es)}" r="${f1(0.7 * es)}" fill="#FFFFFF"/>`);
        closed.push(`<path d="M${f1(ex - 3.5 * es)} ${f1(ey + 0.5)} q${f1(3.5 * es)} ${f1(2.5 * es)} ${f1(7 * es)} 0" fill="none" stroke="${DARK}" stroke-width="1.4" stroke-linecap="round"/>`);
        o.push(E(hx + d * hrx * 0.66, ey + 5 * es, 3.2 * es, 2 * es, "#FF8FA0", 'class="blush" fill-opacity="0.65"'));
      }
      o.push(`<g class="eye">${eyes.join("")}</g>`);
    }
    o.push(`<g class="eyec">${closed.join("")}</g>`);
    // Sick face (shown only while unwell): droopy tired eyes, wobbly mouth, green cheeks and a sweat drop
    {
      const sk = [];
      const xs = has("oneeye") ? [hx] : [hx - hrx * 0.38, hx + hrx * 0.38];
      for (const ex of xs) {
        sk.push(`<path d="M${f1(ex - 3.8 * es)} ${f1(ey - 0.5 * es)} q${f1(3.8 * es)} ${f1(-2.2 * es)} ${f1(7.6 * es)} 0" fill="none" stroke="${DARK}" stroke-width="1.5" stroke-linecap="round"/>`);
        sk.push(`<path d="M${f1(ex - 3 * es)} ${f1(ey + 1.6 * es)} q${f1(3 * es)} ${f1(1.6 * es)} ${f1(6 * es)} 0" fill="none" stroke="#8fa3c8" stroke-width="1" stroke-linecap="round"/>`);
      }
      for (const d of [-1, 1]) sk.push(E(hx + d * hrx * 0.62, ey + 5 * es, 3.6 * es, 2.2 * es, "#9ED68C", 'fill-opacity="0.75"'));
      const m = 1.5 * es;
      sk.push(`<path d="M${f1(hx - 3 * m)} ${f1(ey + 6 * es)} q${f1(m)} ${f1(-m)} ${f1(2 * m)} 0 q${f1(m)} ${f1(m)} ${f1(2 * m)} 0 q${f1(m)} ${f1(-m)} ${f1(2 * m)} 0" fill="none" stroke="${DARK}" stroke-width="1" stroke-linecap="round"/>`);
      const sx = hx + hrx * 0.85, sy = hy - hry * 0.45;
      sk.push(`<path class="sweat" d="M${f1(sx)} ${f1(sy - 4 * s)} q${f1(3 * s)} ${f1(4 * s)} 0 ${f1(6 * s)} q${f1(-3 * s)} ${f1(-2 * s)} 0 ${f1(-6 * s)}Z" fill="#9FD4F5" stroke="#5aa6d8" stroke-width="0.5"/>`);
      o.push(`<g class="sickface">${sk.join("")}</g>`);
    }
    if (has("bird", "griffin")) o.push(`<polygon points="${f1(hx - 3 * s)},${f1(ey + 4 * s)} ${f1(hx + 3 * s)},${f1(ey + 4 * s)} ${f1(hx)},${f1(ey + 8.5 * s)}" fill="#F2B030" stroke="#a07a10" stroke-width="0.6"/>`);
    else if (has("mammoth")) o.push(`<path d="M${f1(hx)} ${f1(ey + 4 * s)} q${f1(-1 * s)} ${f1(10 * s)} ${f1(-6 * s)} ${f1(12 * s)}" fill="none" stroke="${main}" stroke-width="${f1(5 * s)}" stroke-linecap="round"/>`);
    else {
      const m = 1.8 * es;
      o.push(`<path class="mouth" d="M${f1(hx - 2 * m)} ${f1(ey + 4.5 * es)} q${f1(m)} ${f1(m * 1.2)} ${f1(2 * m)} 0 q${f1(m)} ${f1(m * 1.2)} ${f1(2 * m)} 0" fill="none" stroke="${DARK}" stroke-width="1" stroke-linecap="round"/>`);
    }
    if (branch === "noble") {
      const t = hy - hry;
      o.push(`<polygon points="${f1(hx - 7 * s)},${f1(t + 1 * s)} ${f1(hx - 7 * s)},${f1(t - 7 * s)} ${f1(hx - 3.5 * s)},${f1(t - 3 * s)} ${f1(hx)},${f1(t - 9 * s)} ${f1(hx + 3.5 * s)},${f1(t - 3 * s)} ${f1(hx + 7 * s)},${f1(t - 7 * s)} ${f1(hx + 7 * s)},${f1(t + 1 * s)}" fill="#F2C230" stroke="#9a7410" stroke-width="0.6"/>`);
    }
    if (branch === "rogue") for (const d of [-1, 1]) o.push(`<path d="M${f1(hx + d * hrx * 0.62)} ${f1(ey - 7 * s)} L${f1(hx + d * hrx * 0.18)} ${f1(ey - 5 * s)}" stroke="${DARK}" stroke-width="1.7" stroke-linecap="round"/>`);
    if (branch === "mystic") {
      for (const [dx, dy] of [[-44, -30], [42, -14], [30, 38]]) {
        const x = cx + dx, y = cy + dy;
        o.push(`<path class="twinkle" d="M${x} ${y - 4} L${x + 1.2} ${y - 1.2} L${x + 4} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 4} L${x - 1.2} ${y + 1.2} L${x - 4} ${y} L${x - 1.2} ${y - 1.2}Z" fill="#B79CFF"/>`);
      }
    }
    return o.join("");
  }

  const STYLE = '<style>.o{stroke:#8a6a5a;stroke-width:0.9}.eyec{display:none}.sickface{display:none}</style>';

  // Full SVG for one pet. All stages share one viewBox so stage sizes stay true.
  function petSVG(id, opts) {
    opts = opts || {};
    const p = PETS[id];
    const body = critter(0, 0, p.stage, SOFT[p.family], p.acc, p.feats, p.branch);
    const cls = "pet-svg" + (opts.cls ? " " + opts.cls : "");
    return `<svg class="${cls}" viewBox="-66 -74 132 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${p.id}">${STYLE}<g class="body">${body}</g></svg>`;
  }

  // Egg drawing (shared by all eggs; spots in all three family colours)
  function eggSVG(crack) {
    const cracks = crack ? `<path class="crack" d="M-14 -6 l6 5 l5 -6 l6 6 l5 -5 l6 4" fill="none" stroke="#6b4a3a" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>` : "";
    return `<svg class="pet-svg egg-svg" viewBox="-66 -74 132 132" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Egg">
      <ellipse cx="0" cy="36" rx="26" ry="5" fill="#000" fill-opacity="0.12"/>
      <path d="M0 -36 C 22 -36 30 0 30 12 C 30 30 16 40 0 40 C -16 40 -30 30 -30 12 C -30 0 -22 -36 0 -36Z" fill="#FFF6E8" stroke="#8a6a5a" stroke-width="1"/>
      <circle cx="-12" cy="-8" r="5" fill="${SOFT.fire}"/><circle cx="10" cy="-18" r="4" fill="${SOFT.ice}"/>
      <circle cx="14" cy="10" r="6" fill="${SOFT.spark}"/><circle cx="-14" cy="22" r="4" fill="${SOFT.ice}"/>
      <circle cx="2" cy="26" r="3.5" fill="${SOFT.fire}"/><circle cx="-2" cy="4" r="3" fill="${SOFT.spark}"/>
      <circle cx="-20" cy="8" r="4" fill="${SOFT.leaf}"/><circle cx="18" cy="-4" r="3" fill="${SOFT.leaf}"/><circle cx="12" cy="26" r="3.5" fill="${SOFT.leaf}"/>
      <ellipse cx="-12" cy="-20" rx="5" ry="9" fill="#fff" fill-opacity="0.7" transform="rotate(20 -12 -20)"/>
      ${cracks}</svg>`;
  }

  // ---------- Personalities (from champion stage on) ----------
  // Each champion and ultimate has its own habits: how fast it gets hungry, tired, dirty or bored,
  // how often it poops, how fast it moves and how much it jumps. Built from its branch and family.
  const TRAIT_TEXT = {
    hungry: "Big appetite", nibbler: "Small eater", sleepy: "Sleepy head", lively: "Full of beans",
    messy: "Messy", tidy: "Tidy", clingy: "Loves company", easy: "Easy-going",
    poopy: "Poops a lot", regular: "Rarely poops", speedy: "Speedy", slow: "Takes its time",
    bouncy: "Jumps a lot", calm: "Rarely jumps"
  };
  const BRANCH_TRAITS = {
    playful: ["lively", "speedy", "bouncy", "hungry"], hearty: ["hungry", "poopy", "messy", "slow"], gentle: ["sleepy", "tidy", "calm", "nibbler"],
    noble: ["tidy", "easy", "regular", "calm"], rogue: ["hungry", "messy", "poopy", "speedy"], mystic: ["sleepy", "nibbler", "slow", "clingy"]
  };
  const FAMILY_TRAIT = { fire: ["hungry", "bouncy", "lively"], ice: ["calm", "nibbler", "tidy"], spark: ["speedy", "lively", "bouncy"], leaf: ["calm", "sleepy", "clingy"] };
  const OPPOSITE = { hungry: "nibbler", nibbler: "hungry", sleepy: "lively", lively: "sleepy", messy: "tidy", tidy: "messy", clingy: "easy", easy: "clingy", poopy: "regular", regular: "poopy", speedy: "slow", slow: "speedy", bouncy: "calm", calm: "bouncy" };
  function traitsFor(id) {
    const p = PETS[id];
    const t = { hunger: 1, energy: 1, hygiene: 1, happy: 1, poopEvery: 2, speed: 1, jump: 1, keys: [], labels: [] };
    if (!p || p.stage === "rookie") return t;
    // a stable pick for each pet: two from its branch, one from its family that doesn't clash
    let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = BRANCH_TRAITS[p.branch].slice();
    const keys = [];
    keys.push(pool.splice(h % pool.length, 1)[0]);
    keys.push(pool.splice((h >> 3) % pool.length, 1)[0]);
    const fl = FAMILY_TRAIT[p.family], off = (h >> 5) % fl.length;
    const fam = fl.map((_, i) => fl[(i + off) % fl.length]).find(k => !keys.includes(k) && !keys.includes(OPPOSITE[k]));
    if (fam) keys.push(fam);
    const strong = p.stage === "ult" ? 1.25 : 1; // ultimates show their habits more
    for (const k of keys) {
      if (k === "hungry") t.hunger *= 1.4 * strong; if (k === "nibbler") t.hunger *= 0.7 / strong;
      if (k === "sleepy") t.energy *= 1.4 * strong; if (k === "lively") t.energy *= 0.7 / strong;
      if (k === "messy") t.hygiene *= 1.4 * strong; if (k === "tidy") t.hygiene *= 0.7 / strong;
      if (k === "clingy") t.happy *= 1.4 * strong; if (k === "easy") t.happy *= 0.7 / strong;
      if (k === "poopy") t.poopEvery = 1; if (k === "regular") t.poopEvery = 3;
      if (k === "speedy") t.speed = 1.8; if (k === "slow") t.speed = 0.55;
      if (k === "bouncy") t.jump = 2.5; if (k === "calm") t.jump = 0.3;
    }
    t.keys = keys; t.labels = keys.map(k => TRAIT_TEXT[k]);
    return t;
  }

  const api = { FAMILIES, SOFT, FAMILY_NAME, FAMILY_DESC, PETS, ORDER, ROOKIE_OF, hintFor, petSVG, eggSVG, critter, traitsFor, TRAIT_TEXT };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SWC_PETS = api;
})(typeof window !== "undefined" ? window : globalThis);
