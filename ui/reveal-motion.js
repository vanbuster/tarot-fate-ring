const revealMotion = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let stage = null;
  let settleTimer = 0;
  let gallery = null;
  const transfers = new Set();

  function clearTransfers() { transfers.forEach(finish => finish()); }

  // Both the slot handoff and the gallery return move a real print in viewport space.
  function carry(print, from, to, duration, delay = 0, concealed = []) {
    print.classList.add("art-return");
    print.setAttribute("aria-hidden", "true");
    Object.assign(print.style, {
      left: from.left + "px", top: from.top + "px",
      width: from.width + "px", height: from.height + "px"
    });
    document.body.appendChild(print);
    concealed.forEach(el => el.classList.add("print-in-transit"));
    const pose = `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width},${to.height / from.height})`;
    const flight = print.animate([{ transform: "none" }, { transform: pose }],
      { duration, delay, easing: "cubic-bezier(.24,.72,.2,1)", fill: "both" });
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
    stage?.classList.remove("is-revealing", "from-slots");
    stage = null;
  }
  function begin(screen, origins) {
    settle();
    if (reduced.matches || document.hidden) return;
    stage = screen;
    const previews = screen.querySelectorAll(".art-preview");
    // Measure before applying the result styles, which also animate the labels.
    origins.forEach(({ thumb, from }, index) => {
      const target = previews[index];
      if (!target) return;
      const to = target.querySelector("img").getBoundingClientRect();
      if (!from.width || !to.width || from.bottom <= 0 || from.top >= innerHeight ||
          to.bottom <= 0 || to.top >= innerHeight) return;
      screen.classList.add("from-slots");
      carry(thumb.cloneNode(true), from, to, 460, index * 36, [thumb, target]);
    });
    stage.classList.add("is-revealing");
    settleTimer = setTimeout(settle, 1200);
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
    clearTransfers();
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
  document.addEventListener("scroll", event => {
    if (event.target === document || event.target.id === "readingScreen") clearTransfers();
  }, { capture: true, passive: true });
  return { begin, settle, slotOrigins, openArt, closeArt, clearArt };
})();
