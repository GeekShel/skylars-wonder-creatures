/* Skylar's Wonder Creatures: all sounds and music are made live in the browser
   with the Web Audio API. Every tune and sound here is original. */
(function (root) {
  "use strict";
  let ctx = null, master = null, musicBus = null, sfxBus = null, echo = null;
  let musicOn = false, musicTimer = null, currentSong = null, songPos = 0, nextNoteTime = 0;
  const settings = { on: false, music: 0.5, sfx: 0.8 };

  function ensure() {
    if (ctx) return true;
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    // a soft echo for mystic voices
    echo = ctx.createDelay(); echo.delayTime.value = 0.18;
    const fb = ctx.createGain(); fb.gain.value = 0.35;
    echo.connect(fb); fb.connect(echo); echo.connect(sfxBus);
    apply();
    return true;
  }
  function apply() {
    if (!ctx) return;
    master.gain.value = settings.on ? 1 : 0;
    musicBus.gain.value = settings.music * 0.35;
    sfxBus.gain.value = settings.sfx * 0.6;
  }
  function set(s) {
    Object.assign(settings, s);
    if (settings.on) { ensure(); if (ctx && ctx.state === "suspended") ctx.resume(); }
    apply();
    if (settings.on && currentSong) startMusic(currentSong); else if (!settings.on) stopMusic(true);
  }

  // ---- building blocks ----
  function tone(freq, start, dur, type, vol, dest, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, start);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g); g.connect(dest || sfxBus);
    o.start(start); o.stop(start + dur + 0.05);
    return o;
  }
  let noiseBuf = null;
  function noise(start, dur, vol, filterType, freq, dest, q) {
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = filterType || "bandpass"; f.frequency.value = freq || 1500; f.Q.value = q || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    s.connect(f); f.connect(g); g.connect(dest || sfxBus);
    s.start(start, Math.random() * 0.5); s.stop(start + dur + 0.05);
    return f;
  }
  const ok = () => settings.on && ensure();
  const now = () => ctx.currentTime + 0.01;

  // ---- pet voices: by family, deeper each stage, flavoured by branch ----
  function voice(family, stage, branch) {
    if (!ok()) return;
    const t = now();
    const depth = { rookie: 1.25, champ: 1, ult: 0.75 }[stage] || 1;
    const dest = branch === "mystic" ? echo : sfxBus;
    const gruff = branch === "rogue";
    const bright = branch === "noble";
    if (family === "fire") { // warm little yip and crackle
      tone(700 * depth, t, 0.16, gruff ? "square" : "triangle", 0.25, dest, 420 * depth);
      tone(900 * depth, t + 0.17, 0.12, "triangle", 0.18, dest, 600 * depth);
      for (let i = 0; i < 4; i++) noise(t + 0.05 + i * 0.05, 0.03, 0.12, "highpass", 3000);
      if (bright) tone(1800 * depth, t + 0.1, 0.15, "sine", 0.08, dest);
    } else if (family === "ice") { // soft squeak and chime
      tone(1100 * depth, t, 0.14, gruff ? "square" : "sine", 0.22, dest, 1500 * depth);
      tone(1760 * depth, t + 0.14, 0.4, "sine", 0.12, dest);
      tone(2637 * depth, t + 0.16, 0.35, "sine", 0.06, dest);
      if (bright) tone(3520 * depth, t + 0.2, 0.3, "sine", 0.05, dest);
    } else { // quick chirp and fizz
      tone(800 * depth, t, 0.08, gruff ? "sawtooth" : "square", 0.12, dest, 1600 * depth);
      tone(900 * depth, t + 0.1, 0.08, "square", 0.1, dest, 1900 * depth);
      noise(t + 0.18, 0.18, 0.12, "highpass", 5000);
      if (bright) tone(2400 * depth, t + 0.1, 0.12, "sine", 0.07, dest);
    }
  }

  // ---- activity sounds ----
  const SFX = {
    crunch() { const t = now(); for (let i = 0; i < 4; i++) noise(t + i * 0.11, 0.07, 0.35, "bandpass", 1800 + Math.random() * 800, null, 2); },
    splash() { const t = now(); const f = noise(t, 0.7, 0.35, "lowpass", 3000); f.frequency.exponentialRampToValueAtTime(400, t + 0.7); noise(t + 0.15, 0.5, 0.2, "bandpass", 1200); },
    brush() { const t = now(); for (let i = 0; i < 3; i++) noise(t + i * 0.22, 0.18, 0.2, "highpass", 4000); },
    bounce() { const t = now(); tone(300, t, 0.2, "sine", 0.3, null, 700); tone(500, t + 0.22, 0.15, "sine", 0.2, null, 900); },
    purr() { const t = now(); const o = tone(70, t, 0.8, "sawtooth", 0.12); const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 22; lg.gain.value = 25; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + 0.85); },
    pop() { const t = now(); tone(600, t, 0.08, "sine", 0.35, null, 1400); },
    sneeze() { const t = now(); tone(500, t, 0.25, "triangle", 0.12, null, 900); noise(t + 0.28, 0.25, 0.4, "bandpass", 2500); },
    sparkle() { const t = now(); [1568, 2093, 2637, 3136].forEach((f, i) => tone(f, t + i * 0.07, 0.3, "sine", 0.12)); },
    tap() { const t = now(); tone(440, t, 0.06, "triangle", 0.15); },
    refuse() { const t = now(); tone(330, t, 0.12, "triangle", 0.18, null, 260); tone(262, t + 0.13, 0.16, "triangle", 0.15, null, 220); },
    shake() { const t = now(); for (let i = 0; i < 5; i++) noise(t + i * 0.06, 0.05, 0.2, "bandpass", 900); },
    steam() { const t = now(); noise(t, 0.6, 0.15, "highpass", 2500); tone(392, t, 0.3, "sine", 0.1); },
    shiver() { const t = now(); for (let i = 0; i < 6; i++) tone(1300 + (i % 2) * 200, t + i * 0.05, 0.05, "sine", 0.08); },
    snore() { const t = now(); noise(t, 0.6, 0.15, "lowpass", 500); },
    hatch() { const t = now(); noise(t, 0.08, 0.4, "highpass", 2000); noise(t + 0.15, 0.08, 0.4, "highpass", 2000); [523, 659, 784, 1047].forEach((f, i) => tone(f, t + 0.35 + i * 0.12, 0.35, "triangle", 0.2)); tone(1319, t + 0.85, 0.6, "sine", 0.15); },
    fanfare() { const t = now(); const n = [392, 523, 659, 784, 659, 784, 1047]; const d = [0.15, 0.15, 0.15, 0.3, 0.12, 0.12, 0.6]; let x = t; n.forEach((f, i) => { tone(f, x, d[i] + 0.1, "square", 0.08); tone(f / 2, x, d[i] + 0.1, "triangle", 0.12); x += d[i]; }); },
    cardflip() { const t = now(); noise(t, 0.12, 0.25, "bandpass", 3000, null, 3); tone(1047, t + 0.12, 0.25, "sine", 0.15); tone(1568, t + 0.2, 0.3, "sine", 0.12); },
    goodbye() { const t = now(); [659, 587, 523, 392].forEach((f, i) => tone(f, t + i * 0.25, 0.4, "triangle", 0.15)); }
  };
  function play(name) { if (!ok()) return; try { SFX[name] && SFX[name](); } catch (e) { /* ignore */ } }

  // ---- music by scene (original melodies; note numbers are semitones from A4) ----
  const SONGS = {
    nest: { tempo: 66, wave: "sine", bass: "triangle", melody: [0, 4, 7, 4, 2, 5, 9, 5, 0, 4, 7, 12, 11, 7, 4, null], chords: [-12, -7, -12, -10] },         // soft lullaby
    garden: { tempo: 112, wave: "triangle", bass: "triangle", melody: [7, 9, 11, 7, 12, 11, 9, 7, 4, 7, 9, 4, 2, 4, 7, null], chords: [-5, -10, -8, -12] },  // cheerful tune
    forest: { tempo: 84, wave: "triangle", bass: "sine", melody: [0, 3, 7, 10, 7, 3, 5, 8, 12, 8, 5, 3, 2, 3, 0, null], chords: [-12, -16, -9, -14] },    // gentle woodland
    sky: { tempo: 76, wave: "sine", bass: "sine", melody: [12, 16, 19, 23, 21, 19, 16, 14, 12, 14, 16, 19, 16, 14, 11, null], chords: [-9, -5, -7, -12] } // airy, magical
  };
  const hz = n => 440 * Math.pow(2, n / 12);
  function scheduler() {
    if (!ctx || !musicOn || !currentSong) return;
    const song = SONGS[currentSong];
    const beat = 60 / song.tempo / 2;
    while (nextNoteTime < ctx.currentTime + 0.3) {
      const i = songPos % song.melody.length;
      const n = song.melody[i];
      if (n !== null) tone(hz(n), nextNoteTime, beat * 1.6, song.wave, 0.18, musicBus);
      if (i % 4 === 0) {
        const c = song.chords[(Math.floor(i / 4)) % song.chords.length];
        tone(hz(c), nextNoteTime, beat * 3.8, song.bass, 0.16, musicBus);
        tone(hz(c + 7), nextNoteTime, beat * 3.8, "sine", 0.07, musicBus);
      }
      nextNoteTime += beat; songPos++;
    }
  }
  function startMusic(name) {
    currentSong = name;
    if (!ok()) return;
    if (musicOn && musicTimer) return;
    musicOn = true; songPos = 0; nextNoteTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(scheduler, 100);
  }
  function stopMusic(keepSong) {
    musicOn = false; if (musicTimer) clearInterval(musicTimer); musicTimer = null;
    if (!keepSong) currentSong = null;
  }
  function setScene(name) {
    if (currentSong === name) return;
    stopMusic(); currentSong = name;
    if (settings.on) startMusic(name);
  }

  root.SWC_AUDIO = { set, play, voice, setScene, settings };
})(typeof window !== "undefined" ? window : globalThis);
