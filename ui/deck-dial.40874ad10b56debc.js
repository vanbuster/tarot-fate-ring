function describeCardSeat(index, current, spent) {
  const number = String(index + 1).padStart(2, "0");
  return "第 " + number + " 张牌，" + (spent ? "已抽取" : current ? "抽取此牌" : "转至中央");
}

// A fixed window onto the unbounded angle of the 3D ring.
const deckDial = (() => {
  const element = document.getElementById("deckDial");
  const track = element.querySelector(".dial-track");
  const radius = 8;
  const cells = Array.from({ length: 2 * radius + 1 }, (_, slot) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "dial-card";
    button.tabIndex = slot === radius ? 0 : -1;
    button.innerHTML = '<span class="dial-print" aria-hidden="true"></span><span class="dial-number" aria-hidden="true"></span>';
    track.append(button);
    return { button, number: button.lastElementChild };
  });
  let pitch = 0;
  let lastSector = -1;
  let lastDrawn = -1;
  let wheelTimer = 0;

  function render(position, sector, force) {
    if (!pitch || force) pitch = parseFloat(getComputedStyle(element).getPropertyValue("--dial-pitch"));
    track.style.setProperty("--dial-shift", ((Math.round(position) - position) * pitch).toFixed(2) + "px");
    if (!force && sector === lastSector && selected.length === lastDrawn) return;
    lastSector = sector;
    lastDrawn = selected.length;
    const count = ringElements.length;
    cells.forEach(({ button, number }, slot) => {
      const offset = slot - radius;
      const index = (sector + offset + count) % count;
      const printed = String(index + 1).padStart(2, "0");
      const spent = ringElements[index].el.classList.contains("selected");
      button.dataset.index = index;
      number.textContent = printed;
      button.classList.toggle("is-current", offset === 0);
      button.setAttribute("aria-current", String(offset === 0));
      button.setAttribute("aria-disabled", String(spent));
      button.setAttribute("aria-label", describeCardSeat(index, offset === 0, spent));
    });
  }

  function cancelWheel() {
    clearTimeout(wheelTimer);
    wheelTimer = 0;
  }
  element.addEventListener("wheel", event => {
    if (event.ctrlKey || isDragging || !ringCards.length || !currentQuestion ||
        !selectScreen.classList.contains("active") || selected.length >= activeSpread.positions.length) return;
    const units = event.deltaMode;
    const raw = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (!raw) return;
    event.preventDefault();
    const pixels = raw * (units === 1 ? pitch / 3 : units === 2 ? element.clientWidth : 1);
    if (wheelTimer) cancelWheel();
    else {
      stopRingMotion();
      cancelGestureHold();
    }
    velocity = 0;
    ringDirection = Math.sign(pixels);
    rotation -= pixels / pitch * 360 / ringCards.length;
    wheelTimer = window.setTimeout(() => {
      wheelTimer = 0;
      requestRingFrame();
    }, 100);
    requestRingFrame();
  }, { passive: false });

  return {
    element, render, cancelWheel,
    get pitch() { return pitch; },
    get wheeling() { return Boolean(wheelTimer); },
    focusCenter() { cells[radius].button.focus({ preventScroll: true }); },
    reset() { cancelWheel(); lastSector = -1; lastDrawn = -1; }
  };
})();
