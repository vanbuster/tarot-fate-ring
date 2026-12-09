// Ink and gilt trails follow actual ring rotation, then stop drawing as the impulse settles.
const orbitMotion = (() => {
  const canvas = document.getElementById("orbitTrails");
  const ctx = canvas.getContext("2d");
  const audioButton = document.getElementById("orbitAudio");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let width = 0, height = 0, frame = 0, angle = 0;
  let sound = null, soundOn = false, lastTick = 0, active = false;
  const trail = [];
  let switchPhase = 1, switchDirection = 1, seatTop = 0, seatWidth = 120;
  const seatBursts = [];
  const star = new Path2D("M0 -1.8L.35 -.35 1.8 0 .35 .35 0 1.8 -.35 .35 -1.8 0 -.35 -.35Z");
  const foil = new Path2D("M0 -1.7L.7 0 0 1.7 -.7 0Z");
  // Reuse the engraved flecks. Stagger, travel and flutter stay stable on every frame.
  const flecks = Array.from({ length: 44 }, (_, i) => ({
    birth: i / 44 * .49, span: i === 43 ? 1 - i / 44 * .49 : .41 + ((i * 37) % 17) / 160,
    along: .24 + ((i * 71) % 41) / 35, lift: .10 + ((i * 17) % 37) / 64,
    grain: 1 + ((i * 11) % 13) / 5, scatter: (i * 29 % 41) / 41 - .5
  }));
  const radians = Math.PI / 180;
  const streams = [
    { tint: "#edaf64", light: "#fff2c9", shadow: "#654338", offset: .23, weight: 1 },
    { tint: "#bea6ef", light: "#f6e9ff", shadow: "#5c4168", offset: 3.18, weight: .76 }
  ];

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.round(rect.width)); height = Math.max(1, Math.round(rect.height));
    const scale = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    ctx?.setTransform(scale, 0, 0, scale, 0, 0);
    const card = document.querySelector(".tarot-card.focused")?.getBoundingClientRect();
    seatTop = Math.max(8, Math.min(height - 6, card ? card.top - rect.top + 5 : height * .85));
    seatWidth = card?.width || 120;
    switchPhase = 1;
    seatBursts.length = 0;
  }
  function clearTrail() {
    cancelAnimationFrame(frame);
    frame = 0;
    trail.length = 0;
    switchPhase = 1;
    seatBursts.length = 0;
    ctx?.clearRect(0, 0, width, height);
  }
  function point(phase, inset = 0) {
    return [width * .5 + Math.sin(phase) * (width * .465 - inset),
            height * .5 + Math.cos(phase) * (height * .33 - inset)];
  }
  function head(x, y, alpha, energy, color) {
    const size = 5 + 6 * energy;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, size * 2.7);
    glow.addColorStop(0, color); glow.addColorStop(.25, "#ffe7c5a0"); glow.addColorStop(1, "#ffdca700");
    ctx.globalAlpha = alpha; ctx.fillStyle = glow;
    ctx.fillRect(x - size * 2.7, y - size * 2.7, size * 5.4, size * 5.4);
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const radius = i % 2 ? size * .24 : size;
      ctx.lineTo(x + Math.cos(i * Math.PI / 4) * radius, y + Math.sin(i * Math.PI / 4) * radius * 1.25);
    }
    ctx.fill();
  }
  function switchProgress(progress, direction) {
    if (!active || reduce.matches || document.hidden || !ctx) return;
    switchPhase = progress;
    switchDirection = Math.sign(direction) || 1;
    if (progress === 0) seatBursts.length = 0;
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function crossSeat(direction) {
    if (switchPhase < 1 || !active || reduce.matches || document.hidden || !ctx) return;
    const now = performance.now(), last = seatBursts.at(-1);
    if (last && last.direction !== direction) seatBursts.length = 0;
    else if (last && now - last.start < 80) return;
    if (seatBursts.length === 3) seatBursts.shift();
    seatBursts.push({ start: now, direction });
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function paintFlecks(progress, direction, stride) {
    const spread = stride === 1 ? seatWidth : seatWidth * .7;
    for (let i = 0; i < flecks.length; i += stride) {
      const f = flecks[i], age = (progress - f.birth) / f.span;
      if (age <= 0 || age >= 1) continue;
      const glide = age * (2 - age), arch = 4 * age * (1 - age);
      const x = width * .5 + direction * spread * (.35 + f.scatter * .50 - f.along * glide);
      const y = seatTop - spread * f.lift * arch + f.scatter * 12 + age * age * 6;
      const size = f.grain * Math.min(1.25, spread / 110);
      const shape = i % 7 === 0 ? star : foil;
      ctx.save();
      ctx.translate(x, y);
      const alpha = Math.min(1, age * 15) * (1 - age * age);
      if (shape === star) {
        // The glint's wake follows the tangent of this fleck's own curved flight.
        ctx.globalAlpha = alpha * .45; ctx.strokeStyle = "#fff0cb"; ctx.lineWidth = .9;
        ctx.beginPath(); ctx.moveTo(direction * spread * f.along * (1 - age) * .1,
          spread * f.lift * (1 - 2 * age) * .20); ctx.lineTo(0, 0); ctx.stroke();
      }
      ctx.rotate(direction * (f.scatter + glide * (shape === star ? .45 : 3)));
      ctx.scale(size, size);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 3 === 1 ? "#ccb4f2" : "#ffdf9a";
      ctx.strokeStyle = i % 3 === 1 ? "#78567d" : "#976b42";
      ctx.lineWidth = .8 / size;
      ctx.stroke(shape); ctx.fill(shape);
      if (shape === star) {
        ctx.fillStyle = "#fffbec";
        ctx.fillRect(-.28, -.28, .56, .56);
      }
      ctx.restore();
    }
  }
  function paint(now) {
    frame = 0;
    if (!active || !ctx) return;
    if (reduce.matches || document.hidden) { clearTrail(); return; }
    const last = trail.at(-1);
    if (last && Math.abs(angle - last.angle) > .01) {
      const rate = Math.abs(angle - last.angle) / Math.max(8, now - last.at);
      const energy = 1 - Math.exp(-rate / .26);
      trail.push({ angle, at: now, energy, life: 360 + 880 * energy });
    }
    // Keep one preceding vertex to join the oldest surviving segment.
    while (trail.length > 1 && now - trail[1].at >= 1240) trail.shift();
    ctx.clearRect(0, 0, width, height);
    let visible = false;
    for (const stream of streams) {
      // Batch neighbouring pieces by opacity so the cost stays similar at 30 and 120 Hz.
      const bands = new Map();
      for (let i = 1; i < trail.length; i++) {
        const a = trail[i - 1], b = trail[i];
        const fade = 1 - Math.max(0, now - b.at) / b.life;
        if (fade <= 0) continue;
        const shade = Math.ceil(fade * (1.5 - .5 * fade) * 12);
        if (!bands.has(shade)) bands.set(shade, { arc: new Path2D(), hair: new Path2D(), index: new Path2D(), motes: new Path2D(), energy: 0 });
        const band = bands.get(shade);
        band.energy = Math.max(band.energy, b.energy);
        const t0 = a.angle * radians + stream.offset, t1 = b.angle * radians + stream.offset;
        const start = Math.PI / 2 - t0, end = Math.PI / 2 - t1;
        band.arc.moveTo(...point(t0));
        band.arc.ellipse(width / 2, height / 2, width * .465, height * .33, 0, start, end, end < start);
        band.hair.moveTo(...point(t0, 6));
        band.hair.ellipse(width / 2, height / 2, Math.max(1, width * .465 - 6), Math.max(1, height * .33 - 6), 0, start, end, end < start);
        // Constellation grains and time divisions occupy fixed positions on the dial.
        const division = Math.round(b.angle / 4);
        if (division !== Math.round(a.angle / 4)) {
          const phase = division * 4 * radians + stream.offset;
          const major = division % 4 === 0;
          band.index.moveTo(...point(phase, 8)); band.index.lineTo(...point(phase, major ? 16 : 11));
          const [x, y] = point(phase, -4 - 4 * Math.abs(Math.sin(division)));
          const size = major ? 1.8 : 1;
          band.motes.rect(x - size, y - size, size * 2, size * 2);
        }
      }
      for (const [shade, band] of bands) {
        visible = true;
        const alpha = shade / 12;
        const weight = (1 + 1.65 * band.energy) * stream.weight;
        ctx.globalAlpha = alpha * .22; ctx.strokeStyle = stream.tint; ctx.lineWidth = weight * 5.5; ctx.stroke(band.arc);
        ctx.globalAlpha = alpha * .50; ctx.strokeStyle = stream.shadow; ctx.lineWidth = weight * 2.6; ctx.stroke(band.arc);
        ctx.globalAlpha = alpha; ctx.strokeStyle = stream.tint; ctx.lineWidth = weight * 2; ctx.stroke(band.arc);
        ctx.strokeStyle = stream.light; ctx.lineWidth = weight * .85; ctx.stroke(band.arc);
        ctx.lineWidth = 1; ctx.stroke(band.hair);
        ctx.strokeStyle = stream.tint; ctx.stroke(band.index);
        ctx.fillStyle = stream.light; ctx.fill(band.motes);
      }
      const tip = trail.at(-1);
      if (tip) {
        const alpha = Math.max(0, 1 - (now - tip.at) / 400);
        if (alpha > 0) { visible = true; head(...point(tip.angle * radians + stream.offset), alpha, tip.energy, stream.light); }
      }
    }
    ctx.globalAlpha = 1;
    if (switchPhase < 1) paintFlecks(switchPhase, switchDirection, 1);
    while (seatBursts.length && now - seatBursts[0].start >= 470) seatBursts.shift();
    for (const burst of seatBursts) paintFlecks((now - burst.start) / 470, burst.direction, 4);
    if (visible || seatBursts.length) frame = requestAnimationFrame(paint);
    else trail.length = 0;
  }
  function tone(frequency,duration,level,delay=0) {
    if (!soundOn || !sound || sound.state!=="running") return;
    const start=sound.currentTime+delay, end=start+duration;
    const voice=sound.createOscillator(), amp=sound.createGain();
    voice.type="sine"; voice.frequency.setValueAtTime(frequency,start);
    amp.gain.setValueAtTime(.0001,start); amp.gain.exponentialRampToValueAtTime(level,start+.012);
    amp.gain.exponentialRampToValueAtTime(.0001,end);
    voice.connect(amp);amp.connect(sound.destination);voice.start(start);voice.stop(end);
    voice.onended=()=>{voice.disconnect();amp.disconnect();};
  }
  audioButton.onclick=async()=>{
    try {
      if (!soundOn) {
        if (!sound) sound=new (window.AudioContext || window.webkitAudioContext)();
        await sound.resume();soundOn=true;tone(660,.18,.037);
      } else { soundOn=false;await sound.suspend(); }
      audioButton.setAttribute("aria-pressed",String(soundOn));
      audioButton.textContent=soundOn?"音效 · 开":"音效 · 关";
    } catch { soundOn=false;audioButton.disabled=true;audioButton.textContent="音效不可用"; }
  };
  function begin(elements) {
    clearTrail(); active = true; angle = 0; resize();
    if (!reduce.matches) elements.forEach(({el},index)=>{
      const distance=Math.min(index,elements.length-index);
      el.animate([{translate:"0 30px",scale:".87"},{translate:"0 -3px",scale:"1.01",offset:.76},{translate:"0 0",scale:"1"}],
        {duration:430,delay:distance*15,easing:"cubic-bezier(.2,.74,.24,1)",fill:"backwards"});
    });
    tone(392,.28,.03);tone(587,.32,.019,.06);
  }
  function move(nextAngle) {
    const previous = angle;
    angle = nextAngle;
    if (!active || reduce.matches || document.hidden || !ctx || Math.abs(angle - previous) < .01) return;
    if (!trail.length) trail.push({ angle: previous, at: performance.now() - 16, energy: 0, life: 360 });
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function tick() {
    const now=performance.now();
    if(now-lastTick>65){tone(840,.055,.018);lastTick=now;}
  }
  function stop() {active = false; clearTrail();}
  function draw() {tone(523.25,.32,.034);tone(783.99,.54,.029,.09);tone(1046.5,.46,.013,.17);}
  window.addEventListener("resize",()=>{if(active) resize();});
  document.addEventListener("visibilitychange",()=>{if (document.hidden) clearTrail();});
  reduce.addEventListener("change", () => {
    if (reduce.matches) clearTrail();
    else if (active) resize();
  });
  return {begin,move,tick,stop,draw,switchProgress,crossSeat};
})();
