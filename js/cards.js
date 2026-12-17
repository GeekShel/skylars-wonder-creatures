/* Skylar's Wonder Creatures: collector's card details (v4.1).
   Every fun fact is original and written for our own pets. Each one is tied to one of the
   pet's habits, and that habit also picks how its card opens. */
(function (root) {
  "use strict";
  const P = root.SWC_PETS || (typeof require !== "undefined" ? require("./pets.js") : null);

  // Rookies have no habits yet, so each one has a mood of its own
  const ROOKIE_MOOD = {
    Toasty: { key: "warm", label: "Warm-hearted" },
    Snowbun: { key: "shy", label: "Shy" },
    Zippy: { key: "fizzy", label: "Fizzy" },
    Budlet: { key: "curious", label: "Curious" }
  };

  // [habit it's tied to, fun fact]
  const FACTS = {
    Toasty: ["warm", "Toasty's tail flame glows brighter whenever someone it loves comes near. It's so warm-hearted that it can't hide how happy it is."],
    Snowbun: ["shy", "Snowbun hides behind its floppy ears when it meets someone new. Say hello twice and it will peek out to say hello back."],
    Zippy: ["fizzy", "Zippy fizzes like a shaken drink when it's excited. The sparks on its back pop loudest at breakfast time."],
    Budlet: ["curious", "Budlet turns its little sprout towards anything new, the way a plant turns to the sun. Nothing escapes its curious leaves."],
    Blazy: ["bouncy", "Blazy can bounce higher than its own head three times in a row. All that jumping is why it's always first to the food bowl."],
    Cocoa: ["poopy", "Cocoa digs a tidy little hole before every potty break. That's handy, because it needs a lot of them!"],
    Cinnamon: ["tidy", "Cinnamon licks its paws clean before every nap, so it never takes a speck of ash to bed."],
    Slushie: ["speedy", "Slushie slides across a frozen pond faster than a snowball rolls downhill. Speedy pups make the best ice skaters."],
    Marshmallow: ["slow", "Marshmallow takes forty slow steps to cross the snow field, and stops to sniff every snowflake on the way."],
    Snowglobe: ["calm", "Tiny snowflakes swirl inside Snowglobe's bubble ears when it moves, but it just sits calmly and watches them settle."],
    Fizzwing: ["bouncy", "Fizzwing bounces off clouds like a trampoline. Every bounce gives its lime wings a little spark boost."],
    Bumblebolt: ["messy", "Bumblebolt leaves a trail of glowing pollen everywhere it buzzes. It's messy, but the flowers love it."],
    Glimmer: ["tidy", "Glimmer polishes its glow with its paws every morning, so it shines the same soft colour all day."],
    Cloverhop: ["lively", "Cloverhop has never once walked. It hops, skips or spins everywhere, because it's far too full of beans to stroll."],
    Mosswump: ["slow", "Mosswump moves so slowly that tiny mushrooms sometimes sprout on its hat while it's still walking."],
    Petalpuff: ["nibbler", "Petalpuff eats one berry at a time, nibbling round the edge so it looks like a little flower."],
    Sunny: ["calm", "Sunny's gold crest only glows when it's calm. If it gets too excited the crest dims, so it practises slow, deep breaths."],
    Smudge: ["speedy", "Smudge runs so fast that it leaves a puff of smoke shaped just like itself behind."],
    Lumi: ["nibbler", "Lumi only needs one sunflower seed a day. It soaks up sunshine for the rest of its energy."],
    "Lava Cake": ["tidy", "Lava Cake keeps its frill spotless and wipes away every drip of lava with a big leaf."],
    Pepper: ["poopy", "Pepper's droppings are tiny warm pebbles. It makes so many that the sanctuary uses them to heat the bath!"],
    Toffee: ["clingy", "Toffee follows its keeper everywhere and leans in for a hug every few steps. Its caramel mane smells sweeter after a cuddle."],
    Honeyglow: ["tidy", "Honeyglow smooths every single feather before it takes off, because a tidy griffin flies straighter."],
    Cinder: ["messy", "Cinder leaves little scorch-mark footprints wherever it goes. Messy, but you'll never lose track of it."],
    Lantern: ["slow", "Lantern walks slowly on purpose so its lantern tail never flickers out. Night travellers follow its steady glow home."],
    Twinkle: ["tidy", "Twinkle sets out the aurora lights on its back in the same neat order every single night."],
    Misty: ["hungry", "You can't see through Misty when it's hungry. After a big meal it turns see-through again, which is how you know it's full."],
    Ripple: ["sleepy", "Ripple sleeps floating on its back, drifting in slow circles round the pond while it dreams."],
    Snowdrop: ["tidy", "Snowdrop polishes its ice shields until they shine like mirrors, then uses them to check that its mane is neat."],
    "Boulder Bun": ["hungry", "Boulder Bun eats a whole snowbank of crunchy frost-grass every morning. Its big appetite keeps its woolly coat extra thick."],
    Dreamy: ["clingy", "Dreamy floats down for a soft cloud cuddle whenever it hasn't seen its keeper for a while."],
    Crystal: ["tidy", "Crystal sorts its glittering scales by size. If one is out of place, it can't settle until it's fixed."],
    Hailstone: ["messy", "Hailstone sneezes snowballs. That's messy for the sanctuary floor, but perfect for snowball fights."],
    Moonbeam: ["sleepy", "Moonbeam's antennae glow brightest when it's half asleep, so it makes a very handy night light."],
    Boomie: ["lively", "Boomie claps its wings to make tiny thunder rumbles. It's so lively that it does this whenever it's happy, which is always."],
    "Plum Fizz": ["speedy", "Plum Fizz zooms around so quickly that it often arrives before its own sound does."],
    Wisp: ["clingy", "Wisp rides on its keeper's shoulder and twinkles a little brighter whenever a friend is close."],
    Rumble: ["easy", "Nothing bothers Rumble. Thunder, rain or a dropped snack, it just shrugs its lightning spikes and carries on."],
    Crackle: ["speedy", "Crackle races storm clouds across the sky and always wins by a whisker."],
    Buzzy: ["slow", "Buzzy flies slowly from flower to flower, humming a different tune at each one."],
    Sparkle: ["easy", "Sparkle is so easy-going that it lets the other pets plait its starry mane."],
    Jolt: ["messy", "Jolt's antenna crackles when it's excited and scatters sparks all over the floor. The other pets call it the sparkler."],
    Glowy: ["bouncy", "Glowy wobbles like jelly every time it lands, and every bounce changes the colour of its glow."],
    Sunroar: ["tidy", "Sunroar combs its golden petal mane with a paw before every roar, so it always looks its best."],
    Snapdrake: ["speedy", "Snapdrake's flytrap jaws snap shut in the blink of an eye. It's the quickest catcher in the sanctuary."],
    Fernwhisp: ["slow", "Fernwhisp floats so slowly that butterflies land on its mint wings for a rest."],
    Oakshell: ["calm", "Oakshell is so calm that birds build nests in the blossom tree on its back, and it never minds one bit."],
    "Prickle Rex": ["sleepy", "Prickle Rex naps standing up, just like a cactus. Its crimson flower closes while it sleeps."],
    Mooncap: ["nibbler", "Mooncap lives on dew drops. Just three a night fill its tiny tummy."],
    Blossomane: ["easy", "Blossomane lets the wind choose which way to wander. Being so easy-going, it always ends up somewhere pretty."],
    Ivyfang: ["hungry", "Ivyfang sneaks berries from the garden so quietly that you only notice when the bush is empty. Its big appetite made it a snack expert."],
    Lilyloom: ["clingy", "Lilyloom's lily pad always floats towards the one it loves most. Push it away and it drifts right back to you."]
  };

  const MOOD_LABEL = { warm: "Warm-hearted", shy: "Shy", fizzy: "Fizzy", curious: "Curious" };
  const BRANCH_WORD = { playful: "Playful", hearty: "Hearty", gentle: "Gentle", noble: "Noble", rogue: "Cheeky", mystic: "Dreamy" };

  // how each card opens, picked by the habit its fun fact is tied to
  const OPEN = {
    bouncy: { fx: ["✨", "⭐"], sounds: ["bounce", "bounce", "cardflip"] },
    speedy: { fx: ["💨", "💨"], sounds: ["whoosh", "cardflip"] },
    slow: { fx: ["🍃", "✨"], sounds: ["cardflip"] },
    calm: { fx: ["🫧", "✨"], sounds: ["sparkle", "cardflip"] },
    tidy: { fx: ["✨", "✨"], sounds: ["sparkle", "cardflip"] },
    messy: { fx: ["💫", "🌀"], sounds: ["whoosh", "pop", "cardflip"] },
    lively: { fx: ["⭐", "🎉"], sounds: ["whoosh", "cardflip"] },
    nibbler: { fx: ["🍓"], sounds: ["crunch", "cardflip"] },
    hungry: { fx: ["🍖", "🍓"], sounds: ["crunch", "cardflip"] },
    clingy: { fx: ["💗", "💕"], sounds: ["purr", "cardflip"] },
    sleepy: { fx: ["💤", "🌙"], sounds: ["snore", "cardflip"] },
    easy: { fx: ["🍃", "🌸"], sounds: ["cardflip"] },
    poopy: { fx: ["💨", "💩"], sounds: ["pop", "cardflip"] },
    regular: { fx: ["✨"], sounds: ["cardflip"] },
    nibble: { fx: ["🍓"], sounds: ["cardflip"] },
    warm: { fx: ["🔥", "✨"], sounds: ["sparkle", "cardflip"] },
    shy: { fx: ["❄️", "💗"], sounds: ["tap", "cardflip"] },
    fizzy: { fx: ["⚡", "✨"], sounds: ["shake", "cardflip"] },
    curious: { fx: ["🌱", "❓"], sounds: ["tap", "cardflip"] }
  };
  const FAMILY_FX = { fire: "🔥", ice: "❄️", spark: "⚡", leaf: "🌸" };
  const FAMILY_ICON = { fire: "🔥", ice: "❄️", spark: "⚡", leaf: "🌿" };

  function habitLabel(key) {
    return MOOD_LABEL[key] || (P.TRAIT_TEXT && P.TRAIT_TEXT[key]) || key;
  }

  // What the card says about its nature: a mood word plus its habits
  function personality(id) {
    const p = P.PETS[id];
    if (p.stage === "rookie") return { word: ROOKIE_MOOD[id].label, habits: [] };
    return { word: BRANCH_WORD[p.branch], habits: P.traitsFor(id).keys.map(k => ({ key: k, label: P.TRAIT_TEXT[k] })) };
  }

  function fact(id) {
    const f = FACTS[id];
    return f ? { key: f[0], label: habitLabel(f[0]), text: f[1] } : null;
  }
  function openStyle(id) {
    const f = FACTS[id];
    const key = f && OPEN[f[0]] ? f[0] : "tidy";
    return { key, fx: OPEN[key].fx.concat(FAMILY_FX[P.PETS[id].family]), sounds: OPEN[key].sounds };
  }

  // How to meet each pet, matching the v4.2 line points in engine.js (each line's four best actions)
  function howTo(id) {
    const p = P.PETS[id];
    if (p.stage === "rookie") {
      const egg = { fire: "Give an egg lots of warm baths", ice: "Give an egg lots of cool baths", spark: "Give an egg lots of shakes (hold the button for a big one)", leaf: "Give an egg lots of sunbathing" }[p.family];
      return { path: [id], text: egg + " before it hatches." };
    }
    if (p.stage === "champ") {
      const how = {
        playful: "sweet berries, play, fetch and grooming",
        hearty: "meat meals, fetch, showers and poop clean-ups",
        gentle: "sweet berries, petting, grooming and poop clean-ups. Cleaning within 10 minutes counts double"
      }[p.branch];
      return { path: [p.parent, id], text: `While it's a ${p.parent}, give it mostly ${how}. It grows up at 100 growth points.` };
    }
    const champ = p.parent, rookie = P.PETS[champ].parent;
    const how = {
      noble: "give it mostly sweet berries, fetch, grooming and showers",
      rogue: "give it mostly meat meals, play, fetch and poop clean-ups",
      mystic: "give it mostly sweet berries, petting, grooming and poop clean-ups. Cleaning within 10 minutes counts double"
    }[p.branch];
    return { path: [rookie, champ, id], text: `While it's a ${champ}, ${how}. It grows up at 200 growth points.` };
  }

  // numbered in keeper's book order: each family's rookie, champions, then ultimates
  const BOOK = [];
  for (const fam of P.FAMILIES) {
    const r = P.ROOKIE_OF[fam];
    BOOK.push(r, ...P.PETS[r].children, ...P.PETS[r].children.flatMap(c => P.PETS[c].children));
  }
  function cardNumber(id) { return BOOK.indexOf(id) + 1; }

  const api = { BOOK, FACTS, OPEN, ROOKIE_MOOD, FAMILY_ICON, personality, fact, openStyle, howTo, habitLabel, cardNumber };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SWC_CARDS = api;
})(typeof window !== "undefined" ? window : globalThis);
