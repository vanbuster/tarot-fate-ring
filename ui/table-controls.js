const drawControls = document.getElementById("drawControls");
const drawButton = document.getElementById("drawFocused");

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
      selected.length >= slots.childElementCount || event.repeat ||
      event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
      event.target.closest("input, textarea, select, [contenteditable=true]")) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    focusAdjacentCard(event.key === "ArrowLeft" ? -1 : 1);
  } else if ((event.key === "Enter" || event.key === " ") && !event.target.closest("button,a")) {
    event.preventDefault();
    drawFocusedCard();
  }
});
