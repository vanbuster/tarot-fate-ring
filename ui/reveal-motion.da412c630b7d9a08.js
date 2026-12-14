const revealMotion = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let stage = null;
  let settleTimer = 0;
  let aperture = null;
  let gallery = null;
  let underlay = null;
  const rim = document.createElement("div");
  rim.className = "folio-rim";
  rim.setAttribute("aria-hidden", "true");
  const caption = document.createElement("div");
  caption.className = "folio-caption";
  caption.setAttribute("aria-hidden", "true");
  const requested = new URLSearchParams(location.search).get("motion");
  const variant = ["iris", "folio", "orbit"].includes(requested) ? requested : "orbit";
  const heroMs = 2120;
  const shield = document.createElement("div");
  shield.className = "reveal-shield";
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = "跳过放牌";
  skip.addEventListener("click", settle);
  shield.append(skip);
  rim.innerHTML = "<i></i><b></b>";
  const nearArc = document.createElement("div");
  nearArc.className = "folio-near-arc";
  nearArc.setAttribute("aria-hidden", "true");
  const transfers = new Set();

  function clearTransfers() { transfers.forEach(finish => finish()); }

  function between(a, b, t, dx, dy) {
    const mix = key => a[key] + (b[key] - a[key]) * t;
    return { left: mix("left") + dx, top: mix("top") + dy, width: mix("width"), height: mix("height") };
  }

  // Keep all flight geometry in viewport space. Only the sheet inside this
  // rectangle turns, so the first and last frames still match the real print.
  function carry(print, from, to, duration, delay = 0, concealed = [], peak = null, heading = 1, landed = null) {
    print.classList.add("art-return");
    print.setAttribute("aria-hidden", "true");
    const base = peak || from;
    Object.assign(print.style, {
      left: base.left + "px", top: base.top + "px",
      width: base.width + "px", height: base.height + "px"
    });
    document.body.appendChild(print);
    concealed.forEach(el => el.classList.add("print-in-transit"));
    const pose = r => `translate3d(${r.left - base.left}px,${r.top - base.top}px,0) scale(${r.width / base.width},${r.height / base.height})`;
    let frames = [{ transform: pose(from) }, { transform: pose(to) }];
    if (peak) {
      const bend = Math.min(innerWidth * .13, 105);
      const rise = variant === "orbit" ? -bend * heading : variant === "folio" ? bend * heading : 0;
      const drop = variant === "orbit" ? bend * heading : variant === "folio" ? -bend * .42 * heading : 0;
      const shoulder = between(from, peak, .60, rise, variant === "iris" ? -25 : -12);
      const sweep = between(peak, to, .51, drop, variant === "orbit" ? 32 : -15);
      frames = [
        { transform: pose(from), easing: "cubic-bezier(.2,.58,.53,1)" },
        { transform: pose(shoulder), offset: .115, easing: "cubic-bezier(.15,.45,.3,1)" },
        { transform: pose(peak), offset: .27 },
        { transform: pose(peak), offset: .68, easing: "cubic-bezier(.44,.02,.70,.71)" },
        { transform: pose(sweep), offset: .845, easing: "cubic-bezier(.23,.62,.21,1)" },
        { transform: pose(to) }
      ];
    }
    const flight = print.animate(frames,
      { duration, delay, easing: peak ? "linear" : "cubic-bezier(.24,.72,.2,1)", fill: "both" });
    function finish() {
      transfers.delete(finish);
      flight.onfinish = flight.oncancel = null;
      flight.cancel();
      print.remove();
      concealed.forEach(el => el.classList.remove("print-in-transit"));
    }
    transfers.add(finish);
    flight.onfinish = () => { finish(); landed?.(); };
    flight.oncancel = finish;
  }

  function slotOrigins(slots, reveal, drawn) {
    if (!reveal || reduced.matches || document.hidden || !slots.animate) return [];
    const thumbs = Array.from(slots.querySelectorAll(".slot-thumb"));
    return thumbs.map((thumb, index) => {
      if (drawn && index === thumbs.length - 1) return { thumb, ...drawn };
      return { thumb, from: drawn?.previous.get(thumb) || thumb.querySelector("img").getBoundingClientRect() };
    });
  }

  function openInstrument(center, height) {
    for (const piece of [rim, nearArc]) {
      piece.dataset.motion = variant;
      Object.assign(piece.style, {left: center.x + "px", top: center.y + "px"});
      piece.style.setProperty("--instrument", Math.min(innerWidth * .89, height * 1.47) + "px");
    }
    document.body.append(rim);
    if (variant === "orbit") document.body.append(nearArc);
  }

  function liftFace(print, origin, target, card) {
    const art = print.querySelector("img");
    art.loading = "eager";
    const rotor = document.createElement("div");
    rotor.className = "folio-rotor";
    const face = document.createElement("div");
    face.className = "folio-face";
    face.append(art);
    const back = origin.el?.querySelector(".card-back")?.cloneNode(true);
    if (back) {
      back.className = "folio-back card-back";
      rotor.append(back);
    }
    rotor.append(face);
    caption.textContent = [target.closest(".reading-card").querySelector(".reading-role").textContent,
      card.cn, card.reversed ? "逆位" : "正位"].join("　·　");
    print.replaceChildren(rotor, caption);
    print.classList.add("reveal-hero");
    print.dataset.motion = variant;
    cardArt.bind(card, face, art);
    const sign = origin.direction || 1;
    const axis = variant === "iris" ? "X" : "Y";
    // Manually entered cards already face the reader. A ring card starts
    // with its actual back, crosses edge-on once, and keeps its orientation.
    const finishAngle = back ? (variant === "folio" ? -180 : 180) * sign : 0;
    face.style.transform = `rotate${axis}(${finishAngle}deg)`;
    if (back) {
      // Some compositors flatten nested 3D planes. Swap the visible printing
      // at its edge-on instant as well as using the physical face transform.
      const edge = .123;
      const exchange = (node, first, second) => node.animate([
        {visibility:first}, {visibility:first, offset:edge},
        {visibility:second, offset:edge}, {visibility:second}
      ], {duration:heroMs, fill:"both"});
      exchange(back, "visible", "hidden");
      exchange(face, "hidden", "visible");
    }
    const pose = (angle, bank) => `rotateZ(${bank * sign}deg) rotate${axis}(${angle}deg)`;
    const lean = variant === "orbit" ? -15 : variant === "folio" ? 7 : 0;
    rotor.animate([
      { transform: pose(0, 0), easing: "cubic-bezier(.35,.05,.45,.94)" },
      { transform: pose(back ? finishAngle * .48 : 18, lean), offset: .12, easing: "cubic-bezier(.24,.6,.22,1)" },
      { transform: pose(finishAngle, 0), offset: .28 },
      { transform: pose(finishAngle, 0), offset: .68, easing: "ease-in-out" },
      { transform: pose(finishAngle + (variant === "iris" ? 9 : -21) * sign, -lean * .62), offset: .83 },
      { transform: pose(finishAngle, 0) }
    ], {duration:heroMs, fill:"both"});
  }

  // The projected horizon shares the instrument's physical tilt in both
  // portrait and landscape. All path points are prepared once at the handoff.
  function horizon(center, radiusX, radiusY) {
    const tilt = -20 * Math.PI / 180;
    const points = Array.from({length:40}, (_, i) => {
      const a = i * 2 * Math.PI / 40;
      const x = radiusX * Math.cos(a), y = radiusY * Math.sin(a);
      return (center.x + x*Math.cos(tilt) - y*Math.sin(tilt)).toFixed(1) + "px " +
        (center.y + x*Math.sin(tilt) + y*Math.cos(tilt)).toFixed(1) + "px";
    });
    return "polygon(" + points.join(",") + ")";
  }

  function settle() {
    clearTransfers();
    aperture?.cancel();
    aperture = null;
    clearTimeout(settleTimer);
    const skippedWithFocus = document.activeElement === skip;
    shield.remove();
    if (skippedWithFocus) stage?.querySelector("h1")?.focus({ preventScroll: true });
    rim.remove();
    nearArc.remove();
    caption.remove();
    underlay?.classList.remove("reveal-underlay");
    underlay = null;
    stage?.classList.remove("is-revealing", "from-slots");
    if (stage) delete stage.dataset.revealMotion;
    stage = null;
  }
  function begin(screen, origins, table) {
    settle();
    if (reduced.matches || document.hidden || !screen.animate) return;
    stage = screen;
    const previews = [...screen.querySelectorAll(".art-preview")];
    if (origins.length && table) {
      underlay = table;
      underlay.classList.add("reveal-underlay");
      screen.classList.add("from-slots");
      document.body.append(shield);
      const destinations = previews.map(button => button.querySelector("img").getBoundingClientRect());
      screen.dataset.revealMotion = variant;
      const height = Math.min(352, innerHeight * .43);
      const center = { x: innerWidth / 2, y: innerHeight * .44 };
      const spread = screen.parentElement;
      spread.style.setProperty("--folio-x", center.x + "px");
      spread.style.setProperty("--folio-y", center.y + "px");
      spread.style.setProperty("--folio-radius", Math.ceil(Math.hypot(center.x, innerHeight - center.y) + 2) + "px");
      openInstrument(center, height);
      if (variant === "orbit") {
        const radius = 1.4 * Math.hypot(innerWidth, innerHeight);
        aperture = screen.animate([
          {clipPath:horizon(center, 0, 0)},
          {clipPath:horizon(center, innerWidth*.78, height*.37), offset:.43},
          {clipPath:horizon(center, radius, radius)}
        ], { duration:780, delay:485, easing:"cubic-bezier(.35,.03,.22,1)", fill:"both" });
      }
      origins.forEach((origin, index) => {
        const { thumb, from } = origin;
        const target = previews[index];
        const to = destinations[index];
        if (!from.width || !to?.width) return;
        const print = thumb.cloneNode(true);
        cardArt.bind(selected[index], print);
        const last = index === origins.length - 1;
        if (last) {
          const sourceImage = thumb.querySelector("img");
          const ratio = sourceImage.naturalHeight ? sourceImage.naturalWidth / sourceImage.naturalHeight : .61;
          const width = Math.min(innerWidth * .66, height * ratio);
          const peak = {left:center.x-width/2, top:center.y-height/2, width, height};
          liftFace(print, origin, target, selected[index]);
          const concealed = origin.el ? [origin.el, thumb, target] : [thumb, target];
          carry(print, from, to, heroMs, 0, concealed, peak, origin.direction, origin.el ? ringHaptics.land : null);
        } else {
          carry(print, from, to, 650, 700 + 90 * index, [thumb, target]);
        }
      });
    }
    stage.classList.add("is-revealing");
    settleTimer = setTimeout(settle, origins.length ? heroMs + 90 : 1200);
  }
  // Anchor the dialog transform on the print centre, so the print itself lands
  // exactly on the thumbnail even when the caption or header wraps.
  function thumbnailPose({ dialog, film, origin }) {
    const destination = film.getBoundingClientRect();
    const source = origin.querySelector("img").getBoundingClientRect();
    const frame = dialog.getBoundingClientRect();
    if (!source.width || !source.height || !destination.width || !destination.height) return null;
    const cx = destination.left + destination.width / 2;
    const cy = destination.top + destination.height / 2;
    dialog.style.transformOrigin = `${cx - frame.left}px ${cy - frame.top}px`;
    const dx = source.left + source.width / 2 - cx;
    const dy = source.top + source.height / 2 - cy;
    return `translate(${dx}px, ${dy}px) scale(${source.width/destination.width}, ${source.height/destination.height})`;
  }

  function openArt(dialog, origin) {
    settle();
    const item = { dialog, origin, film: dialog.querySelector(".art-film"), animation: null };
    gallery = item;
    dialog.classList.add("art-open");
    if (reduced.matches || !dialog.animate) return;
    const start = thumbnailPose(item);
    if (!start) return;
    dialog.classList.add("art-entering");
    item.animation = dialog.animate([{ transform: start }, { transform: "none" }], {
      duration: 390, easing: "cubic-bezier(.18,.78,.24,1)"
    });
    item.animation.onfinish = () => {
      item.animation = null;
      dialog.classList.remove("art-entering");
    };
  }

  function closeArt(dialog) {
    const item = gallery;
    if (!item || item.dialog !== dialog) { dialog.close(); return; }
    const from = item.film.getBoundingClientRect();
    const canAnimate = !reduced.matches && dialog.animate && item.origin.isConnected && from.width && from.height;
    const print = canAnimate ? item.film.cloneNode(true) : null;
    // Dismiss the native modal immediately so keyboard, scrolling and the
    // reading beneath it work while the decorative copy returns to its slot.
    dialog.close();
    clearArt(dialog);
    if (item.origin.isConnected) item.origin.focus({ preventScroll: true });
    if (!print) return;
    const to = item.origin.querySelector("img").getBoundingClientRect();
    if (!to.width || !to.height) return;
    carry(print, from, to, 180, 0, [item.origin]);
  }

  function clearArt(dialog) {
    if (!gallery || gallery.dialog !== dialog) return;
    const { animation } = gallery;
    gallery = null;
    animation?.cancel();
    dialog.classList.remove("art-open", "art-entering");
    dialog.style.removeProperty("transform-origin");

  }

  function finishMotion() {
    settle();
    if (!gallery) return;
    gallery.animation?.cancel();
    gallery.animation = null;
    gallery.dialog.classList.remove("art-entering");
  }
  reduced.addEventListener("change", event => { if (event.matches) finishMotion(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) finishMotion(); });
  window.addEventListener("resize", finishMotion);
  document.addEventListener("keydown", event => {
    if (underlay && (event.key === "Escape" || event.key === "Tab")) settle();
  });
  document.addEventListener("scroll", event => {
    if (event.target !== document && event.target.id !== "readingScreen") return;
    // A programmatic reset to the top can deliver a scroll event a frame later.
    if (underlay && !window.scrollY && !stage.scrollTop) return;
    if (underlay) settle();
    else clearTransfers();
  }, { capture: true, passive: true });
  return { begin, settle, slotOrigins, openArt, closeArt, clearArt };
})();
