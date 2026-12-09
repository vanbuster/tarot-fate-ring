const revealMotion = (() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let stage = null;
  let settleTimer = 0;
  let gallery = null;
  let returningPrint = null;

  function settle() {
    clearTimeout(settleTimer);
    stage?.classList.remove("is-revealing");
    stage = null;
  }
  function begin(screen) {
    settle();
    if (reduced.matches || document.hidden) return;
    stage = screen;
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
    returningPrint?.remove();
    returningPrint = null;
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
    print.classList.add("art-return");
    print.setAttribute("aria-hidden", "true");
    Object.assign(print.style, {
      left: from.left + "px", top: from.top + "px",
      width: from.width + "px", height: from.height + "px"
    });
    document.body.appendChild(print);
    returningPrint = print;
    const dx = to.left - from.left, dy = to.top - from.top;
    const flight = print.animate([{ transform: "none" }, {
      transform: `translate(${dx}px, ${dy}px) scale(${to.width/from.width}, ${to.height/from.height})`
    }], { duration: 180, easing: "cubic-bezier(.3,.16,.28,1)", fill: "both" });
    flight.onfinish = flight.oncancel = () => {
      print.remove();
      if (returningPrint === print) returningPrint = null;
    };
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
    returningPrint?.remove();
    returningPrint = null;
    if (!gallery) return;
    gallery.animation?.cancel();
    gallery.animation = null;
    gallery.dialog.classList.remove("art-entering");
  }
  reduced.addEventListener("change", event => { if (event.matches) finishMotion(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) finishMotion(); });
  window.addEventListener("resize", finishMotion);
  return { begin, settle, openArt, closeArt, clearArt };
})();
