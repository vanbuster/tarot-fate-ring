// The flyer's centre and comet share a viewport-space Bézier curve. Each draw
// owns its overlay, so rapid selections can land in independent slots.
const drawMotion = (() => {
  const active = new Set();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const duration = 940;

  function fly(card, sourceCard, source, thumb) {
    if (reduced.matches || !source.width || !source.height ||
        !CSS.supports("offset-path", 'path("M 0 0 Q 1 1 2 2")')) return;
    const target = thumb.getBoundingClientRect();
    if (!target.width || !target.height) return;
    const sx = source.left + source.width / 2;
    const sy = source.top + source.height / 2;
    const tx = target.left + target.width / 2;
    const ty = target.top + target.height / 2;
    const inward = tx < innerWidth / 2 ? 1 : -1;
    const cx = (sx + tx) / 2 + inward * Math.min(115, innerWidth * .13);
    const cy = Math.max(40, Math.min(sy, ty) - Math.min(165, innerHeight * .22));
    const path = `path("M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}")`;

    const layer = document.createElement("div");
    layer.className = "draw-layer";
    layer.setAttribute("aria-hidden", "true");
    layer.style.setProperty("--draw-path", path);
    layer.innerHTML = '<span class="draw-tail"></span><div class="draw-comet"><div class="draw-turn"></div></div><span class="draw-impact"></span>';
    const tail = layer.querySelector(".draw-tail");
    const comet = layer.querySelector(".draw-comet");
    const turn = layer.querySelector(".draw-turn");
    const impact = layer.querySelector(".draw-impact");
    comet.style.width = source.width + "px";
    comet.style.height = source.height + "px";
    const back = sourceCard.querySelector(".card-back").cloneNode(true);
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
    // Keep the overlay in the same styling scope as the source card.
    selectScreen.appendChild(layer);
    // A screen can create a fixed containing block; use its actual origin.
    const origin = layer.getBoundingClientRect();
    if (origin.left || origin.top) {
      layer.style.setProperty("--draw-path", `path("M ${sx-origin.left} ${sy-origin.top} Q ${cx-origin.left} ${cy-origin.top} ${tx-origin.left} ${ty-origin.top}")`);
    }
    Object.assign(impact.style, {
      left: (tx - origin.left) + "px", top: (ty - origin.top) + "px",
      width: (target.width + 12) + "px", height: (target.height + 8) + "px"
    });

    const options = { duration, fill: "both", easing: "linear" };
    const travel = [
      { offset: 0, offsetDistance: "0%", transform: "scale(1)" },
      { offset: .34, offsetDistance: "21%", transform: "scale(1.05)" },
      { offset: .58, offsetDistance: "38%", transform: "scale(.97)" },
      { offset: .76, offsetDistance: "64%", transform: "scale(.74)" },
      { offset: 1, offsetDistance: "100%", transform: `scale(${target.width/source.width},${target.height/source.height})` }
    ];
    const flight = comet.animate(travel, options);
    turn.animate([
      { offset: 0, transform: "rotateZ(0) rotateY(0)" },
      { offset: .14, transform: "rotateZ(-4deg) rotateY(22deg)" },
      { offset: .37, transform: "rotateZ(-5deg) rotateY(180deg)" },
      { offset: .62, transform: "rotateZ(-3deg) rotateY(180deg)" },
      { offset: 1, transform: "rotateZ(0) rotateY(180deg)" }
    ], options);
    tail.animate([
      { offset: 0, offsetDistance: "0%", opacity: 0 },
      { offset: .28, offsetDistance: "3%", opacity: .75 },
      { offset: .58, offsetDistance: "18%", opacity: .7 },
      { offset: .84, offsetDistance: "57%", opacity: .8 },
      { offset: 1, offsetDistance: "100%", opacity: 0 }
    ], options);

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
