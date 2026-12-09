const drawControls = document.getElementById("drawControls");
const drawButton = document.getElementById("drawFocused");
const reducedControls = matchMedia("(prefers-reduced-motion: reduce)");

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
  releaseControl(event.target.closest("button:not(.tarot-card, .art-preview)"));
});

function drawFocusedCard() {
  const card = ring.children[focusedIndex];
  if (card && !card.classList.contains("selected") && selected.length < slots.childElementCount) {
    chooseCard(focusedIndex, card);
  }
}

drawControls.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || !currentQuestion || selected.length >= slots.childElementCount) return;
  if (button === drawButton) drawFocusedCard();
  else focusAdjacentCard(Number(button.dataset.step));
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
