/* Skylar's Wonder Creatures v4: action animations.
   Every pet has its own way of doing each action (eating, grooming, fetching, playing, being petted,
   showering, medicine, sleeping and waking), picked from its family, stage, personality and whether it flies.
   Same styles as on the plant family mock-up page. */
(function (root) {
  "use strict";
  const P = root.SWC_PETS || (typeof require !== "undefined" ? require("./pets.js") : null);
const ACTIONS = [
    ["eat", "🍓 Eat"], ["groom", "🪮 Groom"], ["fetch", "🎾 Fetch"], ["play", "🤸 Play"], ["pet", "🤚 Petting"],
    ["shower", "🚿 Shower"], ["medicine", "💊 Medicine"], ["sleep", "😴 Sleep"], ["wake", "☀️ Wake up"]
  ];
  const STYLES = {
    eat: { "nib3": "3 small bites", "nib6": "6 tiny nibbles", "chomp2": "2 big chomps", "gulp": "One big gulp", "savour": "Slow and dreamy", "sniff": "Sniffs first, then nibbles" },
    groom: { "wiggle": "Happy wiggle", "shake": "Shakes off the fluff", "roll": "Rolls side to side", "fluff": "Puffs up proud", "preen": "Tidies itself", "spin": "Twirls to show off" },
    fetch: { "dash": "Dashes off and back", "pounce": "Crouch and pounce", "fly": "Catches it in the air", "head": "Bounces it on its head", "lazy": "Watches, then strolls" },
    play: { "hop": "Bouncy hops", "spin": "Spins round", "flip": "Backflip", "loop": "Loop the loop", "zoom": "Zoomies", "peek": "Peekaboo" },
    pet: { "lean": "Leans into your hand", "roll": "Rolls over for a rub", "shy": "Shy, then snuggles", "purr": "Purrs and wiggles" },
    shower: { "shake": "Shakes dry", "splash": "Splashes about", "shiver": "Shivers, then fluffs up", "bask": "Soaks it up happily" },
    medicine: { "brave": "Takes it bravely", "face": "Pulls a funny face", "dodge": "Dodges once, then takes it" },
    sleep: { "curl": "Curls up small", "snore": "Snore bubble", "walk": "Sleepwalks", "float": "Floats while asleep", "flop": "Flops over on its side", "doze": "Dozes standing up", "droop": "Droops like a sleepy flower" },
    wake: { "stretch": "Big stretch", "spring": "Springs up", "slow": "Slow, sleepy start", "bloom": "Opens up like a flower" }
  };
  const FLY = ["wings", "bird", "griffin", "pony", "sprite", "seadragon", "ghost", "jelly", "whale", "floaty"];
  function hash(id) { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; }
  function assign(p, keys) {
    const k = (x) => keys.includes(x), h = hash(p.id), pick = (arr, salt = 0) => arr[((h >> salt) >>> 0) % arr.length];
    const flyer = p.feats.some(f => FLY.includes(f)) || (p.feats.includes("dragon") && p.stage === "ult");
    const rook = p.stage === "rookie", leaf = p.family === "leaf";
    const r = {};
    r.eat = rook ? "nib3" : k("hungry") ? (h % 2 ? "gulp" : "chomp2") : k("nibbler") ? "nib6" : k("calm") ? "savour" : k("tidy") ? "sniff" : pick(["chomp2", "nib3", "gulp", "sniff"], 2);
    r.groom = rook ? "wiggle" : (flyer && h % 2) ? "preen" : k("messy") ? "shake" : (k("bouncy") || k("lively")) ? "spin" : k("tidy") ? "fluff" : k("calm") ? "roll" : pick(["wiggle", "roll", "fluff"], 3);
    r.fetch = rook ? "pounce" : (flyer && h % 3) ? "fly" : k("speedy") ? "dash" : k("bouncy") ? (h % 2 ? "pounce" : "head") : (k("slow") || k("calm") || k("sleepy")) ? "lazy" : pick(["dash", "head", "pounce"], 4);
    r.play = rook ? "hop" : (flyer && (h >> 1) % 2) ? "loop" : k("bouncy") ? "flip" : k("speedy") ? "zoom" : k("lively") ? "spin" : (k("calm") || k("sleepy")) ? "peek" : pick(["hop", "peek", "spin"], 5);
    r.pet = k("clingy") ? "lean" : k("easy") ? "roll" : k("calm") ? "purr" : p.branch === "rogue" ? "shy" : pick(["lean", "purr", "shy", "roll"], 6);
    r.shower = leaf ? "bask" : p.family === "fire" ? (h % 2 ? "shiver" : "shake") : k("messy") ? "splash" : k("tidy") ? "shake" : pick(["splash", "shake"], 7);
    r.medicine = (k("sleepy") || k("calm")) ? "brave" : (k("lively") || k("speedy") || k("bouncy")) ? "dodge" : p.branch === "rogue" ? "face" : pick(["brave", "face", "dodge"], 8);
    r.sleep = flyer ? "float" : leaf ? (h % 2 ? "droop" : "curl") : rook ? "curl" : (k("lively") || k("speedy") || k("bouncy")) ? "walk" : (k("hungry") || p.branch === "hearty") ? (h % 2 ? "snore" : "flop") : k("sleepy") ? "flop" : k("calm") ? (h % 2 ? "curl" : "doze") : pick(["doze", "snore", "walk"], 9);
    r.wake = leaf ? (rook || h % 3 ? "bloom" : "stretch") : k("sleepy") ? "slow" : (k("lively") || k("bouncy") || k("speedy")) ? "spring" : pick(["stretch", "slow"], 10);
    // sleepwalkers fly? no: a flyer floats instead
    return r;
  }
  
  // ---------- animation styles ----------
  const B = "translate(-6%,2%) rotate(-8deg) scale(1.05,.94)", R = "translate(-3%,0) rotate(-4deg)";
  function bites(times, opt = {}) {
    const bite = opt.big ? "translate(-9%,3%) rotate(-12deg) scale(1.1,.88)" : opt.small ? "translate(-4%,1%) rotate(-5deg) scale(1.03,.97)" : B;
    const pre = opt.pre || ["0%{transform:none}"];
    const fr = [...pre, `${times[0] - 5}%{transform:${R}}`];
    for (const t of times) fr.push(`${t}%{transform:${bite}}`, `${t + (opt.gap || 4)}%{transform:${R}}`);
    const end = times[times.length - 1] + 9;
    fr.push(`${end}%{transform:none}`, `${end + 8}%{transform:translateY(-8%) scale(.98,1.03)}`, `${end + 14}%,100%{transform:none}`);
    const pr = [`0%,${times[0] - 1}%{transform:scale(1);opacity:1}`];
    times.forEach((t, i) => { const left = 1 - (i + 1) / times.length; const nxt = times[i + 1] ? times[i + 1] - 1 : t + 3; pr.push(`${t + 1}%,${nxt}%{transform:scale(${left.toFixed(2)});opacity:${left > 0 ? 1 : 0}}`); });
    pr.push(`${times[times.length - 1] + 4}%,99%{transform:scale(0);opacity:0}`, `100%{transform:scale(1);opacity:0}`);
    return { mv: fr.join(""), pr: pr.join("") };
  }
  const jitter = (a, b, amp, step = 3) => { const r = []; let s = 1; for (let t = a; t <= b; t += step) { r.push(`${t}%{transform:translateX(${s * amp}%)}`); s = -s; } return r.join(""); };
  const S = {
    eat: {
      nib3: bites([20, 38, 56]),
      nib6: bites([14, 22, 30, 38, 46, 54], { small: true, gap: 3 }),
      chomp2: Object.assign(bites([26, 50], { big: true, gap: 6 }), { eyes: [[25, 30], [49, 54]] }),
      sniff: bites([40, 50, 60, 70], { small: true, pre: ["0%{transform:none}", "8%{transform:translateX(-3%) rotate(-3deg)}", "11%{transform:none}", "14%{transform:translateX(-3%) rotate(-3deg)}", "17%{transform:none}", "20%{transform:translateX(-3%) rotate(-3deg)}", "23%,30%{transform:none}"] }),
      savour: Object.assign(bites([28, 52, 76], { gap: 8 }), { eyes: [[22, 90]], fx: ["hearts"] }),
      gulp: { mv: "0%,14%{transform:none}24%{transform:scale(.94,1.08) translateY(-3%)}34%{transform:scale(.94,1.1) translateY(-4%)}38%{transform:scale(1.14,.9)}52%{transform:scale(1.12,.92)}58%{transform:none}68%{transform:translateY(-10%)}76%,100%{transform:none}",
        pr: "0%,12%{transform:translate(0,0) scale(1);opacity:1}24%{transform:translate(120%,-320%) scale(1)}34%{transform:translate(190%,-260%) scale(.8);opacity:1}36%,99%{transform:translate(190%,-260%) scale(0);opacity:0}100%{transform:none;opacity:0}",
        eyes: [[37, 54]], fx: ["sparkles"] }
    },
    groom: {
      wiggle: { mv: "0%,10%{transform:none}" + [16, 28, 40, 52, 64].map((t, i) => `${t}%{transform:rotate(${i % 2 ? 7 : -7}deg)}`).join("") + "72%,100%{transform:none}" },
      shake: { mv: "0%,56%{transform:none}" + jitter(58, 80, 6, 2) + "82%,100%{transform:none}", fx: ["sparkles"], eyes: [[58, 82]] },
      roll: { mv: "0%,8%{transform:none}22%{transform:rotate(-22deg)}38%{transform:rotate(22deg)}54%{transform:rotate(-22deg)}70%{transform:rotate(22deg)}82%,100%{transform:none}", eyes: [[12, 80]] },
      fluff: { mv: "0%,15%{transform:none}32%,70%{transform:scale(1.15)}36%{transform:scale(1.18)}80%,100%{transform:none}", fx: ["sparkles"], eyes: [[34, 68]] },
      preen: { mv: "0%,10%{transform:none}22%{transform:rotate(-9deg) translateY(-2%)}38%{transform:rotate(9deg) translateY(-2%)}54%{transform:rotate(-9deg) translateY(-2%)}70%,100%{transform:none}", eyes: [[16, 68]], fx: ["sparkles"] },
      spin: { mv: "0%,50%{transform:none}58%{transform:scaleX(-1) translateY(-5%)}66%{transform:scaleX(1) translateY(-5%)}74%{transform:scaleX(-1) translateY(-5%)}82%{transform:none}100%{transform:none}", fx: ["sparkles"] }
    },
    fetch: {
      dash: { mv: "0%,16%{transform:none}30%{transform:translateX(95%) rotate(6deg)}44%{transform:translateX(95%) scaleX(-1)}60%{transform:translateX(0) scaleX(-1) rotate(-4deg)}64%{transform:none}74%{transform:translateY(-9%)}82%,100%{transform:none}",
        pr: "0%{transform:none;opacity:1}14%{transform:translateX(320%) rotate(360deg);opacity:1}15%,45%{opacity:0;transform:translateX(320%)}46%{opacity:1;transform:translate(420%,-250%)}60%,88%{transform:translate(-220%,-250%);opacity:1}94%,100%{transform:translate(-220%,-250%);opacity:0}" },
      pounce: { mv: "0%,10%{transform:none}26%{transform:translateY(4%) scale(1.12,.82)}40%{transform:translate(16%,-26%) rotate(10deg)}52%{transform:translate(26%,0) scale(1.08,.9)}62%{transform:translate(26%,0)}82%,100%{transform:none}",
        pr: "0%,50%{transform:none}53%{transform:scale(1.25,.6) translateY(30%)}58%,100%{transform:none}" },
      fly: { mv: "0%,16%{transform:none}32%{transform:translateY(-30%)}40%{transform:translateY(-34%) rotate(-8deg)}56%{transform:translateY(-24%)}76%,100%{transform:none}",
        pr: "0%,8%{transform:none;opacity:1}26%{transform:translate(-120%,-520%)}38%{transform:translate(-220%,-470%)}56%{transform:translate(-220%,-410%)}76%,88%{transform:translate(-220%,-260%);opacity:1}94%,100%{transform:translate(-220%,-260%);opacity:0}" },
      head: { mv: "0%,12%{transform:none}" + [22, 38, 54, 70].map(t => `${t}%{transform:translateY(2%) scale(1.04,.95)}${t + 6}%{transform:none}`).join("") + "100%{transform:none}",
        pr: "0%{transform:none}12%{transform:translate(-220%,-560%)}" + [30, 46, 62].map(t => `${t}%{transform:translate(-220%,-720%)}${t + 8}%{transform:translate(-220%,-560%)}`).join("") + "86%{transform:translate(-120%,-200%)}96%,100%{transform:none}" },
      lazy: { mv: "0%,10%{transform:none}22%,46%{transform:rotate(8deg)}52%{transform:none}60%{transform:translate(6%,-2%)}68%{transform:translateX(12%)}76%{transform:translate(18%,-2%)}84%{transform:translateX(22%)}96%,100%{transform:none}",
        pr: "0%,6%{transform:none}44%,90%{transform:translateX(160%) rotate(300deg)}100%{transform:none}", eyes: [[22, 30]] }
    },
    play: {
      hop: { mv: "0%,8%{transform:none}" + [14, 38, 62].map(t => `${t}%{transform:translateY(2%) scale(1.06,.92)}${t + 9}%{transform:translateY(-22%) scale(.96,1.05)}${t + 18}%{transform:none}`).join("") + "100%{transform:none}" },
      spin: { mv: "0%,15%{transform:rotate(0)}50%{transform:translateY(-8%) rotate(360deg)}60%,100%{transform:rotate(360deg)}", fx: ["sparkles"] },
      flip: { mv: "0%,14%{transform:rotate(0)}24%{transform:translateY(2%) scale(1.08,.9)}44%{transform:translateY(-32%) rotate(-180deg)}58%{transform:translateY(-8%) rotate(-345deg)}66%{transform:translateY(0) rotate(-360deg) scale(1.08,.92)}74%,100%{transform:rotate(-360deg)}" },
      loop: { mv: "0%{transform:rotate(0) scale(.85)}12%{transform:translate(18%,-8%) rotate(-40deg) scale(.85)}24%{transform:translate(20%,-28%) rotate(-120deg) scale(.85)}36%{transform:translate(0,-38%) rotate(-180deg) scale(.85)}48%{transform:translate(-20%,-28%) rotate(-250deg) scale(.85)}60%{transform:translate(-18%,-8%) rotate(-320deg) scale(.85)}70%,100%{transform:rotate(-360deg) scale(.85)}", origin: "50% 50%", fx: ["sparkles"] },
      zoom: { mv: "0%{transform:none}10%{transform:translateX(-26%) rotate(-5deg)}11%{transform:translateX(-26%) scaleX(-1)}22%{transform:translateX(26%) scaleX(-1) rotate(5deg)}23%{transform:translateX(26%)}34%{transform:translateX(-26%) rotate(-5deg)}35%{transform:translateX(-26%) scaleX(-1)}46%{transform:scaleX(-1)}47%,58%{transform:none}66%{transform:translateY(-8%)}74%,100%{transform:none}" },
      peek: { mv: "0%,8%{transform:none}18%,38%{transform:translateY(58%)}46%{transform:translateY(-10%) scale(1.05)}54%{transform:none}62%,78%{transform:translateY(58%)}86%{transform:translateY(-8%)}92%,100%{transform:none}", eyes: [[18, 40], [62, 80]] }
    },
    pet: {
      lean: { mv: "0%,10%{transform:none}25%{transform:rotate(-9deg) translateX(-3%)}45%{transform:rotate(-12deg) translateX(-3%)}65%{transform:rotate(-8deg) translateX(-2%)}85%,100%{transform:none}", eyes: [[18, 85]], fx: ["hearts"] },
      roll: { mv: "0%,14%{transform:rotate(0)}34%{transform:rotate(-180deg) scale(.9)}44%{transform:rotate(-170deg) scale(.9)}52%{transform:rotate(-190deg) scale(.9)}60%{transform:rotate(-180deg) scale(.9)}82%,100%{transform:rotate(-360deg)}", origin: "50% 55%", eyes: [[30, 70]], fx: ["hearts"] },
      shy: { mv: "0%,8%{transform:none}22%,44%{transform:translateX(10%) scale(.9) rotate(6deg)}60%{transform:translateX(-2%) rotate(-8deg)}84%{transform:translateX(-2%) rotate(-9deg)}94%,100%{transform:none}", eyes: [[58, 86]], fx: ["hearts"] },
      purr: { mv: "0%,14%{transform:none}" + jitter(16, 82, 1.4, 2) + "86%,100%{transform:none}", eyes: [[14, 86]], fx: ["hearts"] }
    },
    shower: {
      shake: { mv: "0%,56%{transform:none}" + jitter(58, 82, 7, 2) + "84%,100%{transform:none}", eyes: [[8, 54]], fx: ["drops", "spray"] },
      splash: { mv: "0%,4%{transform:none}" + [8, 28, 48].map(t => `${t + 8}%{transform:translateY(-18%)}${t + 16}%{transform:translateY(2%) scale(1.08,.9)}`).join("") + "72%,100%{transform:none}", fx: ["drops", "spray"] },
      shiver: { mv: "0%{transform:scale(.94)}" + jitter(2, 60, 1.6, 2).replace(/translateX\(([-\d.]+)%\)/g, "translateX($1%) scale(.94)") + "74%,84%{transform:scale(1.16)}92%,100%{transform:none}", fx: ["drops"] },
      bask: { mv: "0%,8%{transform:none}30%{transform:scale(.96,1.08) rotate(-4deg)}50%{transform:scale(.96,1.1) rotate(4deg)}70%{transform:scale(.96,1.08) rotate(-4deg)}90%,100%{transform:none}", eyes: [[10, 90]], fx: ["drops", "sparkles"] }
    },
    medicine: {
      brave: { mv: "0%,28%{transform:none}34%{transform:scale(1.07,.93)}40%{transform:none}50%{transform:translateY(-7%) scale(1.06)}60%,100%{transform:none}", eyes: [[32, 40]], fx: ["sparkles"],
        pr: "0%{transform:translateX(-140%);opacity:0}14%{transform:none;opacity:1}28%,34%{transform:translate(45%,-15%) rotate(-10deg);opacity:1}44%,100%{transform:translateX(-140%);opacity:0}" },
      face: { mv: "0%,28%{transform:none}34%{transform:scale(1.07,.93)}40%{transform:none}44%{transform:scale(.9,1.1)}" + [48, 52, 56, 60, 64].map((t, i) => `${t}%{transform:rotate(${i % 2 ? 6 : -6}deg) scale(1.04,.94)}`).join("") + "72%,100%{transform:none}", eyes: [[42, 68]],
        pr: "0%{transform:translateX(-140%);opacity:0}14%{transform:none;opacity:1}28%,34%{transform:translate(45%,-15%) rotate(-10deg);opacity:1}44%,100%{transform:translateX(-140%);opacity:0}" },
      dodge: { mv: "0%,16%{transform:none}26%,34%{transform:translateX(14%) rotate(10deg)}42%{transform:translateX(2%)}48%{transform:scale(1.07,.93)}54%{transform:none}64%{transform:translateY(-8%)}72%,100%{transform:none}", eyes: [[46, 52]],
        pr: "0%{transform:translateX(-140%);opacity:0}12%{transform:none;opacity:1}22%{transform:translate(45%,-15%)}34%{transform:translate(70%,-15%)}44%,48%{transform:translate(60%,-15%) rotate(-10deg);opacity:1}58%,100%{transform:translateX(-140%);opacity:0}" }
    },
    sleep: {
      curl: { mv: "0%,100%{transform:translateY(5%) scale(1.06,.8) rotate(-4deg)}50%{transform:translateY(5%) scale(1.1,.76) rotate(-4deg)}", sleep: 1, fx: ["zzz"] },
      snore: { mv: "0%,100%{transform:none}45%{transform:scale(1.05,.95)}", sleep: 1, fx: ["zzz", "bubble"] },
      walk: { mv: "0%{transform:translateX(-18%)}" + [6, 12, 18, 24, 30, 36, 42].map((t, i) => `${t}%{transform:translate(${(-18 + (i + 1) * 4.5).toFixed(1)}%,${i % 2 ? 0 : -3}%) rotate(${i % 2 ? -4 : 4}deg)}`).join("") + "48%{transform:translateX(18%)}52%{transform:translateX(18%) scaleX(-1)}" + [58, 64, 70, 76, 82, 88, 94].map((t, i) => `${t}%{transform:translate(${(18 - (i + 1) * 4.5).toFixed(1)}%,${i % 2 ? 0 : -3}%) scaleX(-1) rotate(${i % 2 ? -4 : 4}deg)}`).join("") + "98%{transform:translateX(-18%) scaleX(-1)}100%{transform:translateX(-18%)}", sleep: 1, fx: ["zzz"] },
      float: { mv: "0%,100%{transform:translateY(-14%) rotate(-3deg)}50%{transform:translateY(-21%) rotate(3deg)}", sleep: 1, fx: ["zzz", "shadow"] },
      flop: { mv: "0%,100%{transform:translate(10%,2%) rotate(-86deg) scale(.92)}50%{transform:translate(10%,2%) rotate(-86deg) scale(.95,.9)}", sleep: 1, fx: ["zzz"] },
      doze: { mv: "0%{transform:none}40%{transform:rotate(7deg) translateY(2%)}60%{transform:rotate(10deg) translateY(3%)}63%{transform:rotate(-3deg)}70%,100%{transform:none}", sleep: 1, fx: ["zzz"] },
      droop: { mv: "0%{transform:none}45%{transform:rotate(-15deg) translateY(3%) scale(1,.95)}70%{transform:rotate(-18deg) translateY(3%) scale(1,.94)}90%{transform:rotate(-4deg)}100%{transform:none}", origin: "50% 95%", sleep: 1, fx: ["zzz"] }
    },
    wake: {
      stretch: { mv: "0%,20%{transform:translateY(4%) scale(1.04,.9)}40%,55%{transform:scale(.9,1.16)}65%{transform:none}75%{transform:translateY(-6%)}82%,100%{transform:none}", eyes: [[0, 42]], fx: ["zzzend"] },
      spring: { mv: "0%,24%{transform:translateY(4%) scale(1.03,.92)}36%{transform:translateY(-32%) scale(.95,1.08)}48%{transform:translateY(0) scale(1.08,.92)}56%,100%{transform:none}", eyes: [[0, 30]], fx: ["zzzend", "bang"] },
      slow: { mv: "0%,28%{transform:translateY(4%) scale(1.03,.92)}42%{transform:rotate(-5deg)}54%{transform:rotate(5deg)}66%{transform:scale(.95,1.07)}80%,100%{transform:none}", eyes: [[0, 56], [60, 66]], fx: ["zzzend"] },
      bloom: { mv: "0%,28%{transform:translateY(6%) scale(.82)}46%{transform:scale(1.12)}55%{transform:scale(.97)}62%,100%{transform:none}", eyes: [[0, 42]], fx: ["zzzend", "petals"] }
    }
  };
  const PROP = { eat: "berry", groom: "brush", fetch: "ball", pet: "hand", medicine: "spoon" };
  const DEFPR = {
    groom: "0%{transform:translate(0,0) rotate(-20deg);opacity:0}8%{opacity:1}20%{transform:translate(-120%,40%) rotate(-35deg)}32%{transform:translate(0,30%) rotate(-20deg)}44%{transform:translate(-120%,70%) rotate(-35deg)}56%{transform:translate(0,50%) rotate(-20deg);opacity:1}64%,100%{transform:translate(0,50%);opacity:0}",
    pet: "0%{transform:translateX(0);opacity:0}10%{opacity:1}" + [20, 35, 50, 65, 80].map((t, i) => `${t}%{transform:translateX(${i % 2 ? 25 : -25}%)}`).join("") + "88%,100%{transform:translateX(0);opacity:0}"
  };
  
  const PROP_SVG = {
    berry: '<svg viewBox="-12 -14 24 26"><path d="M0 -6 C8 -8 11 2 6 8 C3 11 -3 11 -6 8 C-11 2 -8 -8 0 -6Z" fill="#E8485A" stroke="#8a3a3a" stroke-width=".8"/><circle cx="-3" cy="0" r=".9" fill="#FFE07A"/><circle cx="3" cy="2" r=".9" fill="#FFE07A"/><circle cx="0" cy="5" r=".9" fill="#FFE07A"/><path d="M-5 -7 L0 -11 L5 -7 L0 -5Z" fill="#5DB85A"/></svg>',
    meat: '<svg viewBox="-13 -13 26 26"><path d="M-2 -9 C8 -11 12 -2 8 4 C5 8 -2 8 -5 4 C-8 0 -8 -7 -2 -9Z" fill="#C8643C" stroke="#7a3a2a" stroke-width=".8"/><path d="M-1 -6 C5 -7 8 -2 5 2" stroke="#E89A6A" stroke-width="1.6" fill="none" stroke-linecap="round"/><rect x="-11" y="4" width="9" height="3.6" rx="1.8" fill="#FFF4DC" stroke="#8a6a5a" stroke-width=".6" transform="rotate(-35 -6 6)"/><circle cx="-11" cy="10" r="2.4" fill="#FFF4DC" stroke="#8a6a5a" stroke-width=".6"/><circle cx="-12.5" cy="7.5" r="2.2" fill="#FFF4DC" stroke="#8a6a5a" stroke-width=".6"/></svg>',
    ball: '<svg viewBox="-10 -10 20 20"><circle r="9" fill="#FF8FA0" stroke="#a05060" stroke-width=".8"/><path d="M-9 0 Q0 -5 9 0" stroke="#fff" stroke-width="2" fill="none"/></svg>',
    brush: '<svg viewBox="-12 -12 24 24"><rect x="-2" y="0" width="4" height="12" rx="2" fill="#C8905A" stroke="#7a5a3a" stroke-width=".6"/><rect x="-9" y="-9" width="18" height="10" rx="4" fill="#9ED0F2" stroke="#5a8ab0" stroke-width=".6"/><path d="M-7 1v3M-4 1v3M-1 1v3M2 1v3M5 1v3" stroke="#fff" stroke-width="1.2"/></svg>',
    bush: '<svg viewBox="0 0 160 50"><g fill="#7FCB6C" stroke="#4E9A47" stroke-width="1.2"><circle cx="22" cy="36" r="20"/><circle cx="55" cy="28" r="26"/><circle cx="95" cy="30" r="25"/><circle cx="135" cy="36" r="21"/></g><rect x="0" y="40" width="160" height="10" fill="#7FCB6C"/></svg>'
  };
  const eyeKF = (name, w) => { const a = [], b = []; const pts = [[0, 1]]; for (const [s, e] of w) { pts.push([Math.max(s - 1, 0), 1], [s, 0], [e, 0], [Math.min(e + 1, 100), 1]); } pts.push([100, 1]); pts.sort((x, y) => x[0] - y[0]);
    const fix = []; for (const p of pts) { if (fix.length && fix[fix.length - 1][0] === p[0]) fix[fix.length - 1] = p; else fix.push(p); }
    if (w.some(([s]) => s === 0)) fix[0] = [0, 0];
    return `@keyframes ${name}{${fix.map(([t, o]) => `${t}%{opacity:${o}}`).join("")}}@keyframes ${name}c{${fix.map(([t, o]) => `${t}%{opacity:${1 - o}}`).join("")}}`; };
  
  // ---------- the CSS for every style (one go for actions, looping for sleep) ----------
  const ONE = 2.6, LOOP = 3.6; // seconds
  function css() {
    let o = "";
    for (const [act] of ACTIONS) for (const [st, d] of Object.entries(S[act])) {
      const k = `${act}-${st}`, sleep = !!d.sleep;
      const sel = sleep ? `#pet.sleeping.as-${st}:not(.sick)` : `#pet.aa-${k}`;
      const run = sleep ? `${LOOP}s ease-in-out infinite` : `${ONE}s ease-in-out 1 both`;
      o += `@keyframes m-${k}{${d.mv}}${sel} .pet-svg{animation:m-${k} ${run}${d.origin ? `;transform-origin:${d.origin}` : ""}}`;
      const pr = d.pr || DEFPR[act];
      if (pr && !sleep) o += `@keyframes p-${k}{${pr}}.act-layer.aa-${k} .aprop{animation:p-${k} ${run}}`;
      if (!sleep && d.eyes) o += eyeKF(`e-${k}`, d.eyes) + `${sel} .eye{animation:e-${k} ${run};display:inline}${sel} .eyec{display:inline;animation:e-${k}c ${run}}`;
    }
    // facing left or right: mirror with "scale" so the animation's own moves are mirrored too
    o += `#pet.flip[class*=" aa-"] .pet-svg,#pet.flip.sleeping[class*=" as-"]:not(.sick) .pet-svg{scale:-1 1}.act-layer.flip{transform:scaleX(-1)}`;
    return o;
  }
  // what to show for one action: the style, its prop and its little effects
  const GAME_ACT = { feedBerry: "eat", feedMeat: "eat", groom: "groom", play: "play", pet: "pet", shower: "shower", medicine: "medicine", wake: "wake", fetch: "fetch" };
  const cache = {};
  function stylesFor(id) {
    if (cache[id]) return cache[id];
    const p = P.PETS[id];
    return (cache[id] = assign(p, P.traitsFor(id).keys));
  }
  function plan(id, gameAction) {
    const act = GAME_ACT[gameAction]; if (!act || !id || !P.PETS[id]) return null;
    const st = stylesFor(id)[act], d = S[act][st];
    let prop = PROP[act] || null;
    if (act === "eat" && gameAction === "feedMeat") prop = "meat";
    if (act === "play" && st === "peek") prop = "bush";
    return { act, style: st, key: `${act}-${st}`, label: STYLES[act][st], prop, fx: d.fx || [], ms: ONE * 1000 };
  }
  function sleepStyle(id) { return id && P.PETS[id] ? stylesFor(id).sleep : null; }

  // ---------- in the page ----------
  let injected = false;
  function inject() {
    if (injected || typeof document === "undefined") return;
    injected = true;
    const s = document.createElement("style"); s.id = "actCSS"; s.textContent = css(); document.head.appendChild(s);
  }
  const ALL = [];
  for (const [act] of ACTIONS) for (const st of Object.keys(S[act])) if (!S[act][st].sleep) ALL.push(`aa-${act}-${st}`);
  const SLEEPS = Object.keys(S.sleep).map(st => "as-" + st);
  let endTimer = null;
  // play one action on the pet. layer: a box over the pet for the prop. Returns the plan (or null).
  function play(petEl, layer, id, gameAction) {
    inject();
    const pl = plan(id, gameAction); if (!pl) return null;
    stop(petEl, layer);
    void petEl.offsetWidth;
    petEl.classList.add("aa", "aa-" + pl.key);
    if (layer) {
      layer.className = "act-layer aa-" + pl.key + (petEl.classList.contains("flip") ? " flip" : "");
      layer.innerHTML = pl.prop ? `<div class="aprop ${pl.prop}">${PROP_SVG[pl.prop] || ""}</div>` : "";
    }
    endTimer = setTimeout(() => stop(petEl, layer), pl.ms + 80);
    return pl;
  }
  function stop(petEl, layer) {
    clearTimeout(endTimer);
    petEl.classList.remove("aa", ...ALL);
    if (layer) { layer.className = "act-layer"; layer.innerHTML = ""; }
  }
  function busy(petEl) { return petEl.classList.contains("aa"); }
  // keep the right sleeping style on while asleep
  function sleepClass(petEl, id, asleep) {
    inject();
    const want = asleep ? "as-" + sleepStyle(id) : null;
    for (const c of SLEEPS) if (c !== want) petEl.classList.remove(c);
    if (want && !petEl.classList.contains(want)) petEl.classList.add(want);
  }

  const api = { ACTIONS, STYLES, S, assign, plan, stylesFor, sleepStyle, css, play, stop, busy, sleepClass, ONE, LOOP };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SWC_ACTS = api;
})(typeof window !== "undefined" ? window : globalThis);
