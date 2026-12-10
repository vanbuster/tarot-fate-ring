const drawControls = document.getElementById("drawControls");
const drawButton = document.getElementById("drawFocused");
const reducedControls = matchMedia("(prefers-reduced-motion: reduce)");

const ringHaptics = (() => {
  const button = document.getElementById("orbitHaptics");
  const supported = typeof navigator.vibrate === "function" &&
    (navigator.maxTouchPoints > 0 || matchMedia("(pointer: coarse)").matches);
  let enabled = false;
  let nextTick = 0;
  const preference = "fateRingHaptics.v1";
  if (supported) {
    try { enabled = localStorage.getItem(preference) === "on"; } catch {}
    button.hidden = false;
  }
  function render() {
    button.setAttribute("aria-pressed", String(enabled));
    const state = enabled ? (reducedControls.matches ? "暂停" : "开") : "关";
    button.textContent = "震动 · " + state;
    button.title = reducedControls.matches ? "减少动态效果已开启，震动暂停" : "切换牌桌震动";
  }
  function vibrate(pattern) {
    try { navigator.vibrate(pattern); } catch { enabled = false; button.hidden = true; }
  }
  function pulse(pattern) {
    if (!enabled || reducedControls.matches || document.hidden) return;
    nextTick = performance.now() + 110;
    vibrate(pattern);
  }
  function stop() { if (enabled) vibrate(0); }
  button.onclick = () => {
    if (!supported) return;
    stop();
    enabled = !enabled;
    try { localStorage.setItem(preference, enabled ? "on" : "off"); } catch {}
    pulse(12);
    render();
  };
  reducedControls.addEventListener("change", () => { stop(); render(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  window.addEventListener("pagehide", stop);
  render();
  return {
    tick() { if (performance.now() >= nextTick) pulse(6); },
    draw() { pulse(18); },
    land() { pulse([8, 28, 12]); }
  };
})();

function releaseControl(button) {
  if (!button || button.disabled || reducedControls.matches || !button.animate) return;
  button.getAnimations().find(animation => animation.id === "button-release")?.cancel();
  const nudge = Number(button.dataset.step || 0) * 2;
  button.animate([
    { scale: ".95", translate: "0 1px" },
    { scale: "1.025", translate: `${nudge}px 0`, offset: .55 },
    { scale: "1", translate: "0 0" }
  ], { id: "button-release", duration: 240, easing: "cubic-bezier(.2,.72,.3,1)" });
}
document.addEventListener("click", event => {
  releaseControl(event.target.closest("button:not(.tarot-card, .art-preview, .dial-card)"));
});

function drawFocusedCard() {
  if (!ringCards.length) return;
  const index = getRingSelectionIndex();
  const card = ring.children[index];
  if (buttonTurn?.drawOnArrival !== undefined) return;
  if (card && buttonTurn && card.inert) {
    buttonTurn.drawOnArrival = index;
    drawButton.textContent = "就位后抽取";
    return;
  }
  if (card && !card.classList.contains("selected") && selected.length < slots.childElementCount) {
    chooseCard(index, card);
  }
}

drawControls.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || !currentQuestion || selected.length >= slots.childElementCount) return;
  if (button === drawButton) drawFocusedCard();
  else focusAdjacentCard(Number(button.dataset.step), getRingSelectionIndex(), button);
});

document.addEventListener("keydown", event => {
  if (!currentQuestion || !selectScreen.classList.contains("active") ||
      document.querySelector("dialog[open]") ||
      selected.length >= slots.childElementCount || event.repeat ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.target.closest("input, textarea, select, [contenteditable=true]")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    drawControls.querySelector(`[data-step="${event.key === "ArrowLeft" ? -1 : 1}"]`).click();
  } else if ((event.key === "Enter" || event.key === " ") && !event.target.closest("button,a")) {
    event.preventDefault();
    drawButton.click();
  }
});
