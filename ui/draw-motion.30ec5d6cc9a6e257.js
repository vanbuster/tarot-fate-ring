// The flyer's centre and comet share a viewport-space Bézier curve. Each draw
// owns its overlay, so rapid selections can land in independent slots.
const drawMotion = (() => {
  const active = new Set();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 880;

  function fly(card, sourceCard, source, thumb, direction = 1) {
    if (reduced.matches || !source.width || !source.height) return;
    const target = thumb.getBoundingClientRect();
    if (!target.width || !target.height) return;
    const dx = target.left + target.width / 2 - source.left - source.width / 2;
    const dy = target.top + target.height / 2 - source.top - source.height / 2;
    // Leave the ring along the same tangent as the selection turn.
    const shoulder = Math.min(142, innerWidth * .18);
    const cx = dx / 2 - direction * shoulder;
    const cy = Math.min(0, dy) - Math.min(165, innerHeight * .22);

    const layer = document.createElement("div");
    layer.className = "draw-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = '<div class="draw-comet"><span class="draw-tail"></span><div class="draw-turn"></div></div><span class="draw-impact"></span>';
    selectScreen.appendChild(layer);
    const origin = layer.getBoundingClientRect();
    const comet = layer.querySelector(".draw-comet");
    const turn = layer.querySelector(".draw-turn");
    const impact = layer.querySelector(".draw-impact");
    Object.assign(comet.style, {
      left: `${source.left - origin.left}px`, top: `${source.top - origin.top}px`,
      width: `${source.width}px`, height: `${source.height}px`
    });
    comet.style.setProperty("--flight-duration", `${duration}ms`);
    comet.style.setProperty("--heading", `${Math.atan2(dy - cy, dx - cx)}rad`);
    const print = sourceCard.querySelector(".card-back");
    const back = print.cloneNode(true);
    back.style.opacity = getComputedStyle(print).opacity;
    const face = document.createElement("div");
    face.className = "draw-face";
    face.textContent = card.cn;
    const art = new Image();
    art.alt = "";
    art.src = `./assets/web/ring/${card.id}.webp`;
    if (card.reversed) art.style.transform = "rotate(180deg)";
    art.addEventListener("error", () => art.remove(), { once: true });
    face.appendChild(art);
    // Start with the cached ring print. Reuse the full plate as soon as the slot's
    // image has decoded, without delaying the reveal on a slow connection.
    const fullPlate = thumb.querySelector("img");
    fullPlate.loading = "eager";
    fullPlate.decode().then(() => {
      if (art.isConnected) art.src = fullPlate.currentSrc;
    }).catch(() => {});
    turn.append(back, face);
    thumb.classList.add("draw-arriving");
    Object.assign(impact.style, {
      left: `${target.left - origin.left + target.width / 2}px`,
      top: `${target.top - origin.top + target.height / 2}px`,
      width: `${target.width + 12}px`, height: `${target.height + 8}px`
    });

    // Sample the arc once. During flight the compositor only moves and scales
    // the print, even on engines without CSS motion paths.
    const travel = Array.from({ length: 17 }, (_, i) => {
      const p = i / 16, bow = 2 * p * (1 - p);
      const x = dx * p * p + cx * bow, y = dy * p * p + cy * bow;
      const scale = end => 1 + .24 * bow + (end - 1) * p * p;
      return { transform: `translate3d(${x}px,${y}px,0) scale(${scale(target.width / source.width)},${scale(target.height / source.height)})` };
    });
    const flight = comet.animate(travel, { duration, easing: "cubic-bezier(.34,.36,.6,.96)", fill: "both" });
    const roll = (bank, yaw) => `rotateZ(${bank * direction}deg) rotateY(${yaw * direction}deg)`;
    turn.animate([
      { transform: roll(0, 0), easing: "cubic-bezier(.28,.2,.52,1)" },
      { offset: .2, transform: roll(-18, 43), easing: "cubic-bezier(.36,.02,.25,1)" },
      { offset: .52, transform: roll(5, 180), easing: "ease-out" },
      { transform: roll(0, 180) }
    ], { duration, fill: "both" });

    let resolve;
    const draw = { finished: new Promise(done => { resolve = done; }), finish };
    function finish() {
      if (!active.delete(draw)) return;
      thumb.classList.remove("draw-arriving");
      layer.remove();
      resolve();
    }
    active.add(draw);
    flight.onfinish = () => {
      if (!active.has(draw)) return;
      ringHaptics.land();
      thumb.classList.remove("draw-arriving");
      comet.hidden = true;
      const ripple = impact.animate([
        { transform: "translate(-50%, -50%) scale(.75)", opacity: .78 },
        { transform: "translate(-50%, -50%) scale(1.52)", opacity: 0 }
      ], { duration: 290, easing: "ease-out", fill: "both" });
      ripple.onfinish = ripple.oncancel = finish;
    };
    flight.oncancel = finish;
  }

  function settle() {
    for (const draw of active) draw.finish();
  }
  reduced.addEventListener("change", event => { if (event.matches) settle(); });
  window.addEventListener("resize", settle);
  window.addEventListener("scroll", settle, { passive: true, capture: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) settle(); });

  function afterLanding(callback) {
    if (!active.size) callback();
    else Promise.all(Array.from(active, draw => draw.finished)).then(callback);
  }
  return { fly, afterLanding, settle };
})();
