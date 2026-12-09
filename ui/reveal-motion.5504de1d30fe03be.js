const revealMotion = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let stage = null;
  let settleTimer = 0;
  let gallery = null;
  let underlay = null;
  const rim = document.createElement("div");
  rim.className = "folio-rim";
  rim.setAttribute("aria-hidden", "true");
  const caption = document.createElement("div");
  caption.className = "folio-caption";
  caption.setAttribute("aria-hidden", "true");
  const heroMs = 1760;
  const transfers = new Set();

  function clearTransfers() { transfers.forEach(finish => finish()); }

  // Both the slot handoff and the gallery return move a real print in viewport space.
  function carry(print, from, to, duration, delay = 0, concealed = [], peak = null) {
    print.classList.add("art-return");
    print.setAttribute("aria-hidden", "true");
    const base = peak || from;
    Object.assign(print.style, {
      left: base.left + "px", top: base.top + "px",
      width: base.width + "px", height: base.height + "px"
    });
    document.body.appendChild(print);
    concealed.forEach(el => el.classList.add("print-in-transit"));
    const pose = rect => `translate(${rect.left - base.left}px,${rect.top - base.top}px) scale(${rect.width / base.width},${rect.height / base.height})`;
    const frames = peak ? [
      { transform: pose(from), easing: "cubic-bezier(.22,.68,.22,1)" },
      { transform: "perspective(840px) rotateY(-5deg) rotateZ(-2deg)", offset: .32, easing: "ease-in-out" },
      { transform: "none", offset: .69, easing: "cubic-bezier(.44,.01,.25,1)" },
      { transform: pose(to) }
    ] : [{ transform: pose(from) }, { transform: pose(to) }];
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
    flight.onfinish = flight.oncancel = finish;
  }

  function slotOrigins(slots, reveal) {
    if (!reveal || reduced.matches || document.hidden || !slots.animate) return [];
    return Array.from(slots.querySelectorAll(".slot-thumb img"), img => ({
      thumb: img.parentElement, from: img.getBoundingClientRect()
    }));
  }

  function settle() {
    clearTransfers();
    clearTimeout(settleTimer);
    rim.remove();
    caption.remove();
    underlay?.classList.remove("reveal-underlay");
    underlay = null;
    stage?.classList.remove("is-revealing", "from-slots");
    stage = null;
  }
  function begin(screen, origins, table) {
    settle();
    if (reduced.matches || document.hidden || !screen.animate) return;
    stage = screen;
    const previews = [...screen.querySelectorAll(".art-preview")];
    const destinations = previews.map(button => button.querySelector("img").getBoundingClientRect());
    if (origins.length && table) {
      underlay = table;
      underlay.classList.add("reveal-underlay");
      screen.classList.add("from-slots");
      const height = Math.min(340, innerHeight * .43);
      const center = { x: innerWidth / 2, y: innerHeight * .44 };
      const spread = screen.parentElement;
      spread.style.setProperty("--folio-x", center.x + "px");
      spread.style.setProperty("--folio-y", center.y + "px");
      spread.style.setProperty("--folio-radius", Math.ceil(Math.hypot(center.x, innerHeight - center.y) + 2) + "px");
      table.append(rim);
      origins.forEach(({ thumb, from }, index) => {
        const target = previews[index];
        const to = destinations[index];
        if (!from.width || !to?.width) return;
        const print = thumb.cloneNode(true);
        cardArt.bind(selected[index], print);
        const last = index === origins.length - 1;
        if (last) {
          const img = print.querySelector("img");
          const sourceImage = thumb.querySelector("img");
          const ratio = sourceImage.naturalHeight ? sourceImage.naturalWidth / sourceImage.naturalHeight : .61;
          const width = Math.min(innerWidth * .66, height * ratio);
          const peak = {left:center.x-width/2, top:center.y-height/2, width, height};
          // Let the original art, including its orientation, occupy the opening.
          img.loading = "eager";
          print.classList.add("reveal-hero");
          const card = target.closest(".reading-card");
          caption.textContent = [card.querySelector(".reading-role").textContent, img.alt,
            card.querySelector(".badge").textContent].join("　·　");
          const face = document.createElement("div");
          face.className = "folio-face";
          face.append(img);
          print.replaceChildren(face, caption);
          carry(print, from, to, heroMs, 0, [thumb, target], peak);
        } else {
          carry(print, from, to, 670, 710 + 58 * index, [thumb, target]);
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
  for (const type of ["pointerdown", "keydown", "wheel"]) {
    document.addEventListener(type, () => { if (underlay) settle(); }, { capture: true, passive: true });
  }
  document.addEventListener("scroll", event => {
    if (event.target !== document && event.target.id !== "readingScreen") return;
    // A programmatic reset to the top can deliver a scroll event a frame later.
    if (underlay && !window.scrollY && !stage.scrollTop) return;
    if (underlay) settle();
    else clearTransfers();
  }, { capture: true, passive: true });
  return { begin, settle, slotOrigins, openArt, closeArt, clearArt };
})();
