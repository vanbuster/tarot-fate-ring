const CONFIG = {
  switchMs: 1280,
  cardCount: 28,
  radius: 580,
  tiltX: -17,
  dragSensitivity: 0.22,
  gestureSensitivity: 265,
  // Drag and gesture velocity use degrees per nominal 60 Hz frame.
  maxFlingSpeed: 12,
  holdMs: 1400
};

let activeSpread = SPREADS.timeline;
const questionDrafts = { timeline: "", daily: "" };
let readingSession = 0;
const staticEdition = /(^|\.)github\.io$/i.test(location.hostname) || location.protocol === "file:";
const spreadSelect = document.getElementById("spreadSelect");
const optionInputs = [document.getElementById("optionOne"), document.getElementById("optionTwo")];
const MAJOR = [
  ["maj-TheFool", "愚者", "The Fool"],
  ["maj-TheMagician", "魔术师", "The Magician"],
  ["maj-TheHighPriestess", "女祭司", "The High Priestess"],
  ["maj-TheEmpress", "皇后", "The Empress"],
  ["maj-TheEmperor", "皇帝", "The Emperor"],
  ["maj-TheHierophant", "教皇", "The Hierophant"],
  ["maj-TheLovers", "恋人", "The Lovers"],
  ["maj-TheChariot", "战车", "The Chariot"],
  ["maj-Strength", "力量", "Strength"],
  ["maj-TheHermit", "隐者", "The Hermit"],
  ["maj-WheelOfFortune", "命运之轮", "Wheel of Fortune"],
  ["maj-Justice", "正义", "Justice"],
  ["maj-TheHangedMan", "倒吊人", "The Hanged Man"],
  ["maj-Death", "死神", "Death"],
  ["maj-Temperance", "节制", "Temperance"],
  ["maj-TheDevil", "恶魔", "The Devil"],
  ["maj-TheTower", "高塔", "The Tower"],
  ["maj-TheStar", "星星", "The Star"],
  ["maj-TheMoon", "月亮", "The Moon"],
  ["maj-TheSun", "太阳", "The Sun"],
  ["maj-Judgement", "审判", "Judgement"],
  ["maj-TheWorld", "世界", "The World"]
];

const SUITS = [
  ["wands", "权杖", "Wands"],
  ["cups", "圣杯", "Cups"],
  ["swords", "宝剑", "Swords"],
  ["pentacles", "星币", "Pentacles"]
];
const RANKS = [
  ["Ace", "王牌"],
  ["Two", "二"],
  ["Three", "三"],
  ["Four", "四"],
  ["Five", "五"],
  ["Six", "六"],
  ["Seven", "七"],
  ["Eight", "八"],
  ["Nine", "九"],
  ["Ten", "十"],
  ["Page", "侍从"],
  ["Knight", "骑士"],
  ["Queen", "王后"],
  ["King", "国王"]
];

const TAROT_DECK = [
  ...MAJOR.map(([id, cn, en]) => ({ id, cn, en, arcana: "大阿卡纳" })),
  ...SUITS.flatMap(([suitId, suitCn, suitEn]) =>
    RANKS.map(([rankEn, rankCn]) => ({
      id: `${suitId}-${rankEn}`,
      cn: `${suitCn}${rankCn}`,
      en: `${rankEn} of ${suitEn}`,
      arcana: "小阿卡纳"
    }))
  )
];

const selectScreen = document.getElementById("selectScreen");
const readingScreen = document.getElementById("readingScreen");
const questionForm = document.getElementById("questionForm");
const questionInput = document.getElementById("questionInput");
const questionHint = document.getElementById("questionHint");
const startReadingBtn = document.getElementById("startReadingBtn");
const questionSummary = document.getElementById("questionSummary");
const readingQuestion = document.getElementById("readingQuestion");
const ringStage = document.getElementById("ringStage");
const ring = document.getElementById("ring");
const slots = document.getElementById("slots");
const readingCards = document.getElementById("readingCards");
const readingBlocks = document.getElementById("readingBlocks");
const summaryBlock = document.getElementById("summaryBlock");
const followUpList = document.getElementById("followUpList");
const followUpForm = document.getElementById("followUpForm");
const followUpInput = document.getElementById("followUpInput");
const recentQuestionOptions = document.getElementById("recentQuestionOptions");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");
const gestureToggle = document.getElementById("gestureToggle");
const gesturePanel = document.getElementById("gesturePanel");
const gestureVideo = document.getElementById("gestureVideo");
const gestureOverlay = document.getElementById("gestureOverlay");
const gestureOverlayCtx = gestureOverlay.getContext("2d");
const gestureStatus = document.getElementById("gestureStatus");
const fullscreenBtn = document.getElementById("fullscreenBtn");
const readingFullscreenBtn = document.getElementById("readingFullscreenBtn");
const regenerateBtn = document.getElementById("regenerateBtn");
const resetBtn = document.getElementById("resetBtn");

let ringCards = [];
let selected = [];
let currentQuestion = "";
let questionDomain = "通用";
let readingHistory = [];
let currentReading = null;
let dailyClaimPending = false;
let dailyNotice = "";
let dailyHomeDate = "";
let dailyMidnightTimer = 0;
let aiBusy = false;
const RECENT_QUESTIONS_KEY = "fateRingRecentQuestions";
let recentQuestions = loadRecentQuestions();
let rotation = 0;
let velocity = 0;
let coast = null;
let stepAngle = null;
let buttonTurn = null;
let ringDirection = 1;
const reducedRingMotion = matchMedia("(prefers-reduced-motion: reduce)");
let focusedIndex = 0;
let isDragging = false;
let lastX = 0;
let dragStartX = 0;
let dragStartY = 0;
let pointerDownAt = 0;
let lastDragAt = 0;
let rafId = 0;
let previousFrameTime = 0;
let ringElements = [];
let ringCamera = new DOMMatrix();
const focusHalo = document.createElement("span");
focusHalo.className = "energy-ring";
for (let n = 0; n < 4; n++) {
  const spark = document.createElement("span");
  spark.className = "spark";
  focusHalo.appendChild(spark);
}
let holdTimer = 0;
let holdingCard = null;
let dragMoved = false;
let gestureSession = null;
let handsLibrary = null;
let gestureActive = false;
let gestureLastX = null;
let gestureLastAt = 0;
let gestureHoldStart = 0;
let gestureSelectingEl = null;
let gestureSelectingIndex = null;
let gestureCooldownUntil = 0;
const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17]
];

function imagePath(card) {
  return `./assets/web/${card.id}.webp`;
}

function loadRecentQuestions() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_QUESTIONS_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter(item => typeof item === "string" && item.trim()).slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

function renderRecentQuestionOptions() {
  if (!recentQuestionOptions) return;
  recentQuestionOptions.innerHTML = recentQuestions
    .map(question => `<option value="${escapeHtml(question)}"></option>`)
    .join("");
  if (clearHistoryBtn) {
    clearHistoryBtn.disabled = !recentQuestions.length;
  }
}

function rememberRecentQuestion(question) {
  const clean = question.trim();
  if (!clean) return;
  recentQuestions = [clean, ...recentQuestions.filter(item => item !== clean)].slice(0, 8);
  try {
    localStorage.setItem(RECENT_QUESTIONS_KEY, JSON.stringify(recentQuestions));
  } catch {
    // Ignore storage failures; the app should still work without history.
  }
  renderRecentQuestionOptions();
}

function clearRecentQuestions() {
  recentQuestions = [];
  try {
    localStorage.removeItem(RECENT_QUESTIONS_KEY);
  } catch {
    // Ignore storage failures; clearing the in-memory list is still useful.
  }
  renderRecentQuestionOptions();
  followUpNotice("输入建议已清除。");
  followUpInput.focus({ preventScroll: true });
}

function shuffleDeck() {
  const deck = [...TAROT_DECK];
  const count = Math.min(CONFIG.cardCount, deck.length);
  // Deal the needed prefix of a Fisher–Yates shuffle without sorting all 78 cards.
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (deck.length - i));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(0, count).map(card => ({ ...card, reversed: Math.random() > .5 }));
}

function createRingFace(card) {
  const img = document.createElement("img");
  img.alt = "";
  img.decoding = "async";
  img.onerror = () => img.remove();
  img.src = `./assets/web/ring/${card.id}.webp`;
  return img;
}

function renderSlot(role, index) {
  const card = selected[index];
  const slot = document.createElement("article");
  slot.className = `slot ${card ? "filled" : "empty"}`;
  slot.dataset.slot = String(index);
  const thumb = document.createElement("div");
  thumb.className = "slot-thumb";
  if (card) {
    const face = new Image();
    face.alt = card.cn;
    if (card.reversed) face.style.transform = "rotate(180deg)";
    thumb.appendChild(face);
    cardArt.bind(card, thumb);
  } else {
    thumb.setAttribute("aria-hidden", "true");
  }
  const meta = document.createElement("div");
  meta.innerHTML = card
    ? `
      <div class="slot-role">${role}</div>
      <div class="slot-name">${card.cn}<br>${card.en}</div>
      <span class="badge">${card.reversed ? "逆位" : "正位"}</span>
    `
    : `
      <div class="slot-role">${role}</div>
      <div class="slot-name">等待命运落位</div>
    `;
  slot.append(thumb, meta);
  return slot;
}

function updateDrawProgress() {
  const positions = activeSpread.positions;
  const complete = selected.length >= positions.length;
  editCurrentQuestion.disabled = complete || dailyClaimPending;
  for (const button of selectScreen.querySelectorAll(".draw-controls button")) button.disabled = complete || dailyClaimPending;
  document.getElementById("drawFocused").textContent = dailyClaimPending ? "正在确认今日牌…" : complete ? "展开解读…" : "抽取此牌";
  document.getElementById("drawProgress").textContent = !complete
    ? `${selected.length + 1} / ${positions.length}　·　${positions[selected.length]}` : "牌阵已就位";
}

function renderSlots() {
  updateDrawProgress();
  slots.replaceChildren(...activeSpread.positions.map(renderSlot));
}

let showMissingQuestion = false;
const coverDeckEntry = document.getElementById("coverDeckEntry");
coverDeckEntry.addEventListener("click", () => {
  if (startReadingBtn.disabled) updateQuestionGate(true);
  else questionForm.requestSubmit(startReadingBtn);
});
function updateQuestionGate(explainRequired = false) {
  const hasQuestion = currentQuestion.trim().length > 0;
  selectScreen.classList.toggle("question-started", hasQuestion);
  ringStage.classList.toggle("locked", !hasQuestion);
  questionForm.classList.toggle("hidden", hasQuestion);
  questionForm.inert = hasQuestion;
  questionSummary.classList.toggle("active", hasQuestion);
  if (!hasQuestion) document.getElementById("drawnCardNotice").textContent = "";
  document.getElementById("tableQuestionDomain").textContent = hasQuestion ? `问题 · ${questionDomain}` : "";
  const summaryText = document.getElementById("tableQuestionText");
  summaryText.textContent = currentQuestion;
  summaryText.title = currentQuestion;
  const valid = Boolean(spreadQuestion());
  startReadingBtn.disabled = !valid;
  coverDeckEntry.firstElementChild.textContent = valid ? (startReadingBtn.textContent === "回看今日牌" ? "点牌回看今日牌" : "点牌进入牌桌") :
    activeSpread === SPREADS.choice ? "填写两条道路再选牌" : "写下问题再选牌";
  if (explainRequired === true) showMissingQuestion = true;
  if (valid) showMissingQuestion = false;
  let message = questionHint.dataset.help;
  let invalidField;
  if (!valid && activeSpread === SPREADS.choice) {
    const missing = optionInputs.find(input => !input.value.trim());
    if (!missing) {
      invalidField = optionInputs[1];
      message = "两条道路相同，请改写其中一条。";
    } else if (showMissingQuestion) {
      invalidField = missing;
      message = missing === optionInputs[0] ? "请填写道路一。" : "请填写道路二。";
    }
  } else if (!valid && showMissingQuestion) {
    invalidField = questionInput;
    message = "请先写下这次抽牌的问题。";
  }
  for (const input of [questionInput, ...optionInputs]) {
    if (input === invalidField) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }
  if (message && questionHint.textContent !== message) questionHint.textContent = message;
  if (explainRequired === true) invalidField?.focus();
}

// Both forms use the same trimmed question and two-road validation.
function spreadQuestion(field = questionInput, roads = optionInputs) {
  if (activeSpread === SPREADS.daily) return field.value.trim() || "今天有什么值得我留意？";
  if (activeSpread === SPREADS.choice) {
    const [first, second] = roads.map(input => input.value.trim());
    return first && second && first !== second ? `${first}，还是${second}？` : "";
  }
  return field.value.trim();
}

const editCurrentQuestion = document.getElementById("editCurrentQuestion");
const questionEditor = document.getElementById("questionEditor");
const editForm = document.getElementById("editQuestionForm");
const editText = document.getElementById("editQuestionText");
const editRoads = Array.from(document.querySelectorAll("#editChoiceFields input"));

function validateQuestionEdit() {
  const valid = Boolean(spreadQuestion(editText, editRoads));
  document.getElementById("saveQuestionEdit").disabled = !valid;
  document.getElementById("questionEditStatus").textContent = valid ? ""
    : activeSpread === SPREADS.choice ? "请填写两条不同的道路。" : "请写下你的问题。";
}

editCurrentQuestion.addEventListener("click", () => {
  if (!currentQuestion || selected.length >= activeSpread.positions.length) return;
  cancelHold();
  cancelGestureHold();
  gestureLastX = null;
  stopRingMotion();
  velocity = 0;
  isDragging = false;
  const choice = activeSpread === SPREADS.choice;
  document.getElementById("editSingleField").hidden = choice;
  document.getElementById("editChoiceFields").hidden = !choice;
  editText.value = currentQuestion;
  editRoads.forEach((input, i) => { input.value = optionInputs[i].value; });
  document.getElementById("changeSpreadDetails").open = false;
  document.getElementById("changeSpreadNote").textContent = selected.length
    ? `已抽的 ${selected.length} 张牌会收回，填写的问题会保留。` : "填写的问题会保留。";
  validateQuestionEdit();
  openToolDialog(questionEditor);
  (choice ? editRoads[0] : editText).focus({ preventScroll: true });
});
editForm.addEventListener("input", validateQuestionEdit);
editForm.addEventListener("submit", event => {
  event.preventDefault();
  const question = spreadQuestion(editText, editRoads);
  if (!question || !questionEditor.open) return;
  if (activeSpread === SPREADS.choice) optionInputs.forEach((input, i) => { input.value = editRoads[i].value.trim(); });
  else questionInput.value = question;
  if (question !== currentQuestion) {
    currentQuestion = question;
    questionDomain = classifyQuestion(question);
    rememberRecentQuestion(question);
    updateQuestionGate();
  }
  closeToolDialog(questionEditor);
});
document.getElementById("cancelQuestionEdit").onclick = () => closeToolDialog(questionEditor);
let returningToSpreads = false;
document.getElementById("returnToSpreads").onclick = () => {
  returningToSpreads = true;
  if (activeSpread === SPREADS.choice) optionInputs.forEach((input, i) => { input.value = editRoads[i].value; });
  else questionInput.value = editText.value;
  closeToolDialog(questionEditor);
};
questionEditor.addEventListener("cancel", event => { event.preventDefault(); closeToolDialog(questionEditor); });
questionEditor.addEventListener("close", () => {
  if (questionEditor.open || !selectScreen.classList.contains("active")) return;
  if (returningToSpreads) {
    returningToSpreads = false;
    resetReading({ keepDrafts: true });
    return;
  }
  editCurrentQuestion.focus({ preventScroll: true });
  requestRingFrame();
});

const shuffleQuestion = document.getElementById("shuffleQuestion");
const questionAnnouncement = document.getElementById("questionAnnouncement");
shuffleQuestion.addEventListener("click", () => {
  if (questionInput.readOnly || currentQuestion) return;
  const choice = activeSpread === SPREADS.choice;
  const current = choice ? optionInputs.map(input => input.value.trim()) : questionInput.value.trim();
  const prompt = nextQuestionPrompt(spreadSelect.value, current);
  if (choice) optionInputs.forEach((input, i) => { input.value = prompt[i]; });
  else questionInput.value = prompt;
  updateQuestionGate();
  questionAnnouncement.textContent = spreadQuestion();
  if (!reducedRingMotion.matches) shuffleQuestion.firstElementChild.animate(
    [{ transform: "rotate(-160deg)" }, { transform: "rotate(0deg)" }],
    { duration: 380, easing: "cubic-bezier(.2,.75,.25,1)" }
  );
});

function configureSpread() {
  showMissingQuestion = false;
  const previous = selectScreen.dataset.spread;
  if (previous && previous !== "choice" && !questionInput.readOnly) questionDrafts[previous] = questionInput.value;
  activeSpread = SPREADS[spreadSelect.value];
  selectScreen.dataset.spread = spreadSelect.value;
  readingScreen.dataset.spread = spreadSelect.value;
  selectScreen.querySelector(".topbar h1").textContent = activeSpread.title;
  readingScreen.querySelector("h1").textContent = activeSpread.resultTitle;
  const choice = activeSpread === SPREADS.choice;
  const daily = activeSpread === SPREADS.daily;
  if (daily) {
    const today = localDateKey();
    if (dailyHomeDate !== today && previous === "daily" && questionInput.readOnly) questionDrafts.daily = "";
    dailyHomeDate = today;
  }
  const saved = daily ? readDailyCard(TAROT_DECK) : null;
  shuffleQuestion.hidden = Boolean(saved);
  questionAnnouncement.textContent = "";
  questionInput.readOnly = Boolean(saved);
  questionInput.value = saved ? saved.question || "今天有什么值得我留意？" : questionDrafts[spreadSelect.value] || "";
  document.getElementById("choiceInputs").hidden = !choice;
  document.getElementById("questionLabel").hidden = choice;
  questionInput.hidden = choice;
  document.getElementById("questionLabel").textContent = daily ? "今天的主题（选填）" : "你的问题";
  questionInput.placeholder = daily ? "今天有什么值得我留意？" : "例如：最近三个月的事业运怎么样";
  questionHint.dataset.help = choice ? "写下两条不同的路，每条路各抽一张牌。"
    : daily ? (saved?.pageOnly ? DAILY_PAGE_NOTE : "每天留一张牌，再来时可以回看。") : "写下问题，再依次抽取过去、现在和未来三张牌。";
  startReadingBtn.textContent = saved ? "回看今日牌" : "开始占卜";
  clearTimeout(dailyMidnightTimer);
  if (daily && !currentQuestion && !document.hidden) {
    const next = new Date();
    next.setHours(24, 0, 0, 0);
    dailyMidnightTimer = setTimeout(refreshDailyHome, Math.max(1, next.getTime() - Date.now() + 20));
  }
  renderSlots();
  updateQuestionGate();
}

function refreshDailyHome() {
  if (!currentQuestion && activeSpread === SPREADS.daily && selectScreen.classList.contains("active") && !document.hidden) configureSpread();
}

async function confirmDaily(card) {
  if (dailyClaimPending) return false;
  const session = readingSession;
  dailyClaimPending = true;
  updateDrawProgress();
  try {
    const record = await claimDailyCard(card, currentQuestion, TAROT_DECK);
    if (session !== readingSession || !currentQuestion) return false;
    dailyNotice = record.pageOnly ? DAILY_PAGE_NOTE : "";
    if (record.fresh) return true;
    // The other tab won the draw. Use its original question as well as its actual card.
    currentQuestion = record.question || "今天有什么值得我留意？";
    questionDomain = classifyQuestion(currentQuestion);
    rememberRecentQuestion(currentQuestion);
    selected = [record.card];
    dailyNotice = record.pageOnly ? DAILY_PAGE_NOTE : "今天已有一张牌，为你打开当时的问题与牌面。";
    stopRingMotion();
    updateQuestionGate();
    renderSlots();
    showReading({reveal: false});
    return false;
  } finally {
    dailyClaimPending = false;
    updateDrawProgress();
  }
}

async function beginQuestionReading(question, physicalCards = null) {
  const today = activeSpread === SPREADS.daily ? readDailyCard(TAROT_DECK) : null;
  clearTimeout(dailyMidnightTimer);
  dailyNotice = today?.pageOnly ? DAILY_PAGE_NOTE : "";
  currentQuestion = today ? (today.question || "今天有什么值得我留意？") : question.trim();
  rememberRecentQuestion(currentQuestion);
  questionDomain = classifyQuestion(currentQuestion);
  readingHistory = [];
  currentReading = null;
  selected = [];
  rotation = 0;
  velocity = 0;
  cancelGestureHold();
  updateQuestionGate();
  if (today) {
    selected = [today.card];
    restoreDailyJournal();
    showReading({ reveal: false });
    return;
  }
  renderSlots();
  if (physicalCards) {
    if (activeSpread === SPREADS.daily && !await confirmDaily(physicalCards[0])) return;
    selected = physicalCards;
    renderSlots();
    showReading({ fromSlots: true });
    return;
  }
  renderRing();
  drawButton.focus({ preventScroll: true });
}

function renderRing() {
  stopRingMotion();
  ringDirection = 1;
  const fragment = document.createDocumentFragment();
  ringElements = [];
  ringCards = shuffleDeck();
  ringCards.forEach((_, index) => {
    const el = document.createElement("button");
    el.type = "button";
    el.tabIndex = -1; // Keyboard controls are grouped below the ring.
    el.className = "tarot-card";
    el.dataset.index = String(index);
    el.setAttribute("aria-label", describeCardSeat(index, false, false));
    el.innerHTML = `
      <span class="tarot-face card-back" aria-hidden="true"></span>
      <span class="card-front" hidden aria-hidden="true"></span>
    `;
    ringElements.push({ el, front: el.querySelector(".card-front"), opacity: -1 });
    fragment.appendChild(el);
  });
  ring.replaceChildren(fragment);
  updateRing(true);
  orbitMotion.begin(ringElements);
}

function normalizeAngle(angle) {
  return ((angle % 360) + 360) % 360;
}

function shortestDelta(angle) {
  return ((((angle + 180) % 360) + 360) % 360) - 180;
}

function getNearestSelectableIndex(currentRotation = rotation) {
  const step = 360 / ringCards.length;
  const nearest = Math.round(normalizeAngle(-currentRotation) / step) % ringCards.length;
  if (!ringElements[nearest].el.classList.contains("selected")) return nearest;
  let nearestIndex = nearest;
  let nearestDistance = Infinity;
  ringElements.forEach(({ el }, index) => {
    if (el.classList.contains("selected")) return;
    const distance = Math.abs(shortestDelta(index * step + currentRotation));
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = index;
    }
  });
  return nearestIndex;
}

function getRingSelectionIndex() {
  return ringCards.length ? getNearestSelectableIndex(stepAngle ?? rotation) : -1;
}

// Project the printed plane once. Painting and hit testing then use the same
// surface even on WebKit, where nested spinning layers can paint out of place.
function cardProjection(angle, radius, light) {
  const pose = new DOMMatrix().rotateAxisAngleSelf(0, 1, 0, angle)
    .translateSelf(0, 0, radius + light * 52).scaleSelf(.82 + light * .32)
    .preMultiplySelf(ringCamera);
  const w = pose.m44;
  return `matrix3d(${pose.m11/w},${pose.m12/w},0,${pose.m14/w},${pose.m21/w},${pose.m22/w},0,${pose.m24/w},0,0,1,0,${pose.m41/w},${pose.m42/w},0,1)`;
}

function updateRing(force = false) {
  if (!ringCards.length) return;
  const count = ringCards.length;
  const step = 360 / count;
  const compact = window.innerWidth < 860;
  if (force) {
    const style = getComputedStyle(ringStage);
    const lens = parseFloat(style.perspectiveOrigin.split(" ")[1]) - parseFloat(style.height) / 2;
    const perspective = new DOMMatrix();
    perspective.m34 = -1 / parseFloat(style.perspective);
    ringCamera = new DOMMatrix().translateSelf(0, lens).multiplySelf(perspective)
      .translateSelf(0, (compact ? -42 : -138) - lens).rotateAxisAngleSelf(1, 0, 0, CONFIG.tiltX);
  }

  orbitMotion.move(rotation);
  // The halo stays with the seat at the front. Button intent is kept separately
  // so another press can retarget, or confirm, before the printed card arrives.
  const position = -rotation / step;
  const sector = ((Math.round(position) % count) + count) % count;
  deckDial.render(position, sector, force);
  if (force || sector !== focusedIndex) {
    const previous = ringElements[focusedIndex]?.el;
    if (previous) {
      previous.classList.remove("focused");
      previous.removeAttribute("aria-current");
      previous.setAttribute("aria-label", describeCardSeat(focusedIndex, false, previous.classList.contains("selected")));
    }
    if (!force) {
      orbitMotion.tick();
      ringHaptics.tick();
      orbitMotion.crossSeat(ringDirection);
    }
    focusedIndex = sector;
    const next = ringElements[sector];
    const nextCard = next.el;
    // Warm only the arriving print. The face stays out of the painted and accessibility trees until the draw.
    if (next.front) {
      next.front.appendChild(createRingFace(ringCards[sector]));
      next.front = null;
    }
    nextCard.classList.add("focused");
    nextCard.setAttribute("aria-current", "true");
    nextCard.setAttribute("aria-label", describeCardSeat(sector, true, nextCard.classList.contains("selected")));
    nextCard.appendChild(focusHalo);
  }

  const radius = compact ? 330 : CONFIG.radius;
  ringElements.forEach((entry, index) => {
    const bearing = shortestDelta(index * step + rotation);
    const angle = Math.abs(bearing);
    const rear = angle >= 78;
    if (entry.el.inert !== rear) {
      if (rear && document.activeElement === entry.el) drawButton.focus({ preventScroll: true });
      entry.el.inert = rear;
    }
    if (rear) return;
    entry.el.style.transform = cardProjection(bearing, radius, 1 - angle / 110);
    entry.el.style.zIndex = String(Math.round(78 - angle));
    const fade = Math.min(1, (78 - angle) / 26);
    const opacity = Math.round(100 * fade * fade * (3 - 2 * fade) * (1 - .74 * angle / 110));
    if (opacity !== entry.opacity) {
      entry.opacity = opacity;
      entry.el.style.setProperty("--face-opacity", String(opacity / 100));
    }
  });
}

function stopRingMotion() {
  deckDial.cancelWheel();
  finishButtonTurn();
  cancelAnimationFrame(rafId);
  rafId = 0;
  previousFrameTime = 0;
  stepAngle = null;
  coast = null;
}

function finishButtonTurn() {
  if (!buttonTurn) return;
  if (buttonTurn.drawOnArrival !== undefined) updateDrawProgress();
  const { trigger, direction, prints } = buttonTurn;
  buttonTurn = null;
  orbitMotion.switchProgress(1, direction);
  trigger?.classList.remove("switching");
  trigger?.style.removeProperty("--turn-progress");
  for (const print of prints) {
    print.classList.remove("switch-print");
    print.style.removeProperty("--switch-ink");
  }
}

function advanceButtonTurn(now) {
  const { from, delta, initialRate, started, direction, trigger, prints } = buttonTurn;
  const elapsed = Math.max(0, now - started);
  const p = Math.min(1, elapsed / CONFIG.switchMs);
  // Smoothstep moves the new target. The short tangent preserves the speed
  // of an interrupted turn without letting a two-revolution fling overshoot it.
  const rest = 1 - p;
  const tangent = initialRate * Math.exp(-elapsed / 70);
  rotation = from + delta * p * p * (3 - 2 * p) + tangent * elapsed * rest * rest;
  velocity = (delta * 6 * p * rest / CONFIG.switchMs +
    tangent * ((1 - elapsed / 70) * rest * rest - 2 * elapsed * rest / CONFIG.switchMs)) * (1000 / 60);
  if (p === 1) {
    rotation = stepAngle;
    velocity = 0;
    stepAngle = null;
    finishButtonTurn();
    return false;
  }
  orbitMotion.switchProgress(p, direction);
  trigger?.style.setProperty("--turn-progress", p.toFixed(4));
  prints.forEach((el, i) => el.style.setProperty("--switch-ink", (i ? p : 1-p).toFixed(4)));
  return true;
}

function startCoast() {
  coast = null;
  const speed = Math.abs(velocity) * 60;
  if (speed <= 8 || reducedRingMotion.matches || document.hidden) return;
  // Below a deliberate sweep, allow fine adjustment. The slow band is 60°
  // and a full flick is two revolutions; intermediate speeds blend smoothly.
  const blend = (low, high) => {
    const t = Math.max(0, Math.min(1, (speed - low) / (high - low)));
    return t * t * (3 - 2 * t);
  };
  const distance = 60 * blend(8, 46) + 660 * blend(62, 285);
  const cruise = Math.min(speed, 300);
  coast = {
    from: rotation, distance: Math.sign(velocity) * distance, speed: velocity,
    started: performance.now(), duration: 2000 * distance / cruise, taper: speed / cruise
  };
}

function advanceCoast(now) {
  const t = Math.max(0, Math.min(1, (now - coast.started) / coast.duration));
  // Integral of a half-cosine velocity profile. Match release velocity at
  // the start, reach exactly the requested angle at rest, at any refresh rate.
  // A very fast flick keeps its release speed but gives the two-turn coast
  // time to breathe by shedding more of that speed early on.
  const progress = 1 - (1 - t) ** coast.taper;
  const phase = Math.PI * progress;
  rotation = coast.from + coast.distance * (progress + Math.sin(phase) / Math.PI);
  velocity = coast.speed * (1 + Math.cos(phase)) / 2 * (1 - t) ** (coast.taper - 1);
  if (t === 1) coast = null;
}

function requestRingFrame() {
  if (ringCards.length && !rafId && !document.hidden && selectScreen.classList.contains("active")) {
    rafId = requestAnimationFrame(animate);
  }
}

function animate(now) {
  rafId = 0;
  if (document.hidden || !selectScreen.classList.contains("active")) {
    previousFrameTime = 0;
    return;
  }
  const frames = previousFrameTime ? Math.min((now - previousFrameTime) / (1000 / 60), 4) : 1;
  previousFrameTime = now;
  const drawOnArrival = buttonTurn?.drawOnArrival;
  let moving = false;
  if (!isDragging && !gestureSelectingEl && !deckDial.wheeling) {
    if (reducedRingMotion.matches) {
      finishButtonTurn();
      rotation += shortestDelta(-getNearestSelectableIndex(stepAngle ?? rotation) * 360 / ringCards.length - rotation);
      stepAngle = null;
      coast = null;
      velocity = 0;
    } else if (buttonTurn) {
      moving = advanceButtonTurn(now);
    } else if (coast) {
      advanceCoast(now);
      moving = true;
    } else {
      if (stepAngle === null) {
        const seat = -getNearestSelectableIndex() * 360 / ringCards.length;
        stepAngle = rotation + shortestDelta(seat - rotation);
      }
      // A critically damped spring keeps both position and speed on a retarget.
      const delta = stepAngle - rotation;
      const damping = 0.18;
      const decay = Math.exp(-damping * frames);
      const correction = (velocity - damping * delta) * frames;
      rotation = stepAngle - (delta - correction) * decay;
      velocity = (velocity - damping * correction) * decay;
      moving = Math.abs(stepAngle - rotation) + Math.abs(velocity) > 0.015;
      if (!moving) {
        rotation = stepAngle;
        stepAngle = null;
        velocity = 0;
      }
    }
  }
  updateRing();
  if (drawOnArrival !== undefined && !buttonTurn && focusedIndex === drawOnArrival) {
    chooseCard(drawOnArrival, ringElements[drawOnArrival].el);
  }
  if (moving) requestRingFrame();
  else previousFrameTime = 0;
}

function turnToCard(index, trigger = null) {
  deckDial.cancelWheel();
  cancelHold();
  cancelGestureHold();
  finishButtonTurn();
  coast = null;
  const from = stepAngle ?? rotation;
  const turn = shortestDelta(-index * 360 / ringCards.length - from);
  if (turn) ringDirection = -Math.sign(turn);
  stepAngle = from + turn;
  if (reducedRingMotion.matches) {
    rotation = stepAngle;
    velocity = 0;
    stopRingMotion();
  } else {
    const prints = index === focusedIndex ? [] : [ringElements[focusedIndex].el, ringElements[index].el];
    buttonTurn = { from: rotation, delta: stepAngle - rotation, initialRate: velocity * .06,
      started: performance.now(), direction: ringDirection, trigger, prints };
    prints.forEach((el, i) => {
      el.style.setProperty("--switch-ink", String(1-i));
      el.classList.add("switch-print");
    });
    trigger?.style.setProperty("--turn-progress", "0");
    trigger?.classList.add("switching");
    orbitMotion.switchProgress(0, ringDirection);
  }
  updateRing();
  if (stepAngle !== null) requestRingFrame();
}

function focusAdjacentCard(direction, fromIndex = getRingSelectionIndex(), trigger = null) {
  if (!ringCards.length || !currentQuestion || !direction) return;
  const count = ringCards.length;
  for (let offset = 1; offset <= count; offset++) {
    const next = (fromIndex + Math.sign(direction) * offset + count) % count;
    if (ringElements[next].el.classList.contains("selected")) continue;
    turnToCard(next, trigger);
    return;
  }
}

function tapCard(card) {
  if (!card || card.classList.contains("selected") || selected.length >= activeSpread.positions.length) return;
  const index = Number(card.dataset.index);
  if (index === focusedIndex) chooseCard(index, card);
  else turnToCard(index);
}

// Both surfaces drive the same angle, release velocity and detent animation.
function bindCardSurface(surface, selector, isDial = false) {
  let pointerId = null;
  let tappedIndex = null;
  let pressedIndex = null;
  let sensitivity = CONFIG.dragSensitivity;

  surface.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0 || isDragging || !currentQuestion ||
        !ringCards.length || selected.length >= activeSpread.positions.length) return;
    stopRingMotion();
    cancelGestureHold();
    updateRing();
    isDragging = true;
    dragMoved = false;
    dragStartX = lastX = event.clientX;
    dragStartY = event.clientY;
    pointerDownAt = performance.now();
    lastDragAt = event.timeStamp;
    velocity = 0;
    pointerId = event.pointerId;
    tappedIndex = null;
    const card = event.target.closest(selector);
    pressedIndex = card ? Number(card.dataset.index) : null;
    if (isDial) sensitivity = 360 / (ringCards.length * deckDial.pitch);
    else if (card) beginHold(card, pressedIndex);
    // Keep the drag alive if the pressed card travels behind the visible arc.
    (isDial && card ? card : surface).setPointerCapture(pointerId);
  });

  surface.addEventListener("pointermove", event => {
    if (!isDragging || event.pointerId !== pointerId) return;
    const delta = event.clientX - lastX;
    if (!dragMoved && Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) > 4) {
      dragMoved = true;
      cancelHold();
    }
    const turn = delta * sensitivity;
    const dt = Math.max(1, event.timeStamp - lastDragAt);
    const rate = Math.max(-CONFIG.maxFlingSpeed, Math.min(CONFIG.maxFlingSpeed, turn * (1000 / 60) / dt));
    if (turn && Math.sign(turn) !== Math.sign(velocity)) velocity = 0;
    velocity += (rate - velocity) * (1 - Math.exp(-dt / 32));
    if (turn) ringDirection = -Math.sign(turn);
    rotation += turn;
    lastDragAt = event.timeStamp;
    lastX = event.clientX;
    requestRingFrame();
  });

  function release(event) {
    if (event.pointerId !== pointerId) return;
    pointerId = null;
    if (!isDragging) return;
    isDragging = false;
    cancelHold();
    const released = event.type === "pointerup";
    if (released && !dragMoved && (isDial || performance.now() - pointerDownAt <= 220)) tappedIndex = pressedIndex;
    const rest = Math.max(0, event.timeStamp - lastDragAt - 24);
    velocity *= released && dragMoved ? Math.max(0, 1 - rest / 80) : 0;
    startCoast();
    requestRingFrame();
  }
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) surface.addEventListener(type, release);
  surface.addEventListener("click", event => {
    const card = event.target.closest(selector);
    const index = card && event.detail === 0 ? Number(card.dataset.index) : tappedIndex;
    tappedIndex = null;
    if (index === null || (isDial && !card) || (!isDial && ringElements[index]?.el.inert)) return;
    tapCard(ringElements[index]?.el);
    if (isDial && surface.contains(document.activeElement)) deckDial.focusCenter();
  });
}
bindCardSurface(ringStage, ".tarot-card");
bindCardSurface(deckDial.element, ".dial-card", true);

function beginHold(el, index) {
  if (!currentQuestion) {
    questionHint.textContent = "请先输入问题，再开始选牌。";
    questionInput.focus();
    return;
  }
  if (index !== focusedIndex || selected.length >= activeSpread.positions.length || el.classList.contains("selected")) return;
  holdingCard = el;
  el.classList.add("holding");
  holdTimer = window.setTimeout(() => {
    if (!dragMoved && holdingCard === el) {
      chooseCard(index, el);
    }
  }, CONFIG.holdMs);
}

function cancelHold() {
  window.clearTimeout(holdTimer);
  if (holdingCard) holdingCard.classList.remove("holding");
  holdingCard = null;
}

async function chooseCard(index, el) {
  if (!currentQuestion) {
    questionHint.textContent = "请先输入问题，再开始选牌。";
    questionInput.focus();
    return;
  }
  cancelHold();
  cancelGestureHold();
  const card = ringCards[index];
  if (!card || selected.length >= activeSpread.positions.length || selected.some(item => item.id === card.id)) return;
  isDragging = false;
  if (activeSpread === SPREADS.daily && !await confirmDaily(card)) return;
  selected.push(card);
  updateDrawProgress();
  orbitMotion.draw();
  ringHaptics.draw();
  const direction = ringDirection;
  const source = el.getBoundingClientRect();
  el.classList.add("selected");
  el.setAttribute("aria-disabled", "true");
  el.setAttribute("aria-label", describeCardSeat(index, false, true));
  document.getElementById("drawnCardNotice").textContent =
    `${activeSpread.positions[selected.length - 1]}抽到${card.cn}，${card.reversed ? "逆位" : "正位"}。`;
  const complete = selected.length === activeSpread.positions.length;
  if (complete) {
    stopRingMotion();
    velocity = 0;
  } else focusAdjacentCard(direction, index, drawButton);
  const slotIndex = selected.length - 1;
  slots.children[slotIndex].replaceWith(renderSlot(activeSpread.positions[slotIndex], slotIndex));
  const thumb = slots.children[slotIndex].querySelector(".slot-thumb");
  if (complete) {
    const drawn = { el, from: source, direction, previous: drawMotion.inFlightOrigins() };
    drawMotion.settle();
    showReading({ fromSlots: true, drawn });
  } else {
    drawMotion.fly(card, el, source, thumb, direction);
  }
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[char]));
}

function classifyQuestion(question) {
  const categories = [
    ["感情", ["喜欢", "复合", "关系", "伴侣", "爱情", "暧昧", "他", "她"]],
    ["事业", ["事业", "工作", "职业", "跳槽", "面试", "项目", "老板", "同事"]],
    ["学业", ["学业", "考试", "学习", "申请", "论文", "学校"]],
    ["财务", ["钱", "收入", "投资", "消费", "债务", "财务"]],
    ["人际", ["人际", "朋友", "家人", "沟通", "冲突", "关系"]],
    ["自我成长", ["方向", "状态", "焦虑", "选择", "成长", "内心"]]
  ];
  const normalized = question.trim().toLowerCase();
  const scored = categories
    .map(([domain, keywords]) => ({
      domain,
      score: keywords.reduce((total, keyword) => total + (normalized.includes(keyword.toLowerCase()) ? 1 : 0), 0)
    }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored[0] ? scored[0].domain : "通用";
}

function spreadOptions() {
  return activeSpread === SPREADS.choice ? optionInputs.map(input => input.value.trim()) : [];
}

function generateLocalReading(question, cards) {
  return interpretSpread(activeSpread, question, cards, {domain: classifyQuestion(question)}, spreadOptions());
}

function aiContext(question, cards) {
  return {
    question,
    spread: activeSpread.label,
    options: spreadOptions(),
    cards: cards.map((card, index) => ({
      position: activeSpread.positions[index], cn: card.cn, en: card.en,
      orientation: card.reversed ? "逆位" : "正位", theme: cardTheme(card)[0]
    }))
  };
}

function aiSections(sections) {
  if (!Array.isArray(sections)) return [];
  return sections.filter(section => section && typeof section.body === "string" && section.body.trim())
    .slice(0, 5).map(section => ({
      title: typeof section.title === "string" ? section.title : "解读",
      body: section.body.trim()
    }));
}

async function generateReading(question, cards) {
  const localReading = generateLocalReading(question, cards);
  if (readingAI.mode() === "offline") return localReading;
  try {
    const section = {title: "小标题", body: "与原问题、这张牌的象征有关的具体解读"};
    const answer = await readingAI.request(aiContext(question, cards), {
      single: [{sections: [section]}], summarySections: [section],
      followUps: ["一个贴合本次解读、适合继续追问的问题"]
    });
    if (!Array.isArray(answer?.single) || answer.single.length !== cards.length) {
      throw new Error("AI 返回的牌位数量不完整，可重新生成。");
    }
    const single = localReading.single.map((item, index) => {
      const sections = aiSections(answer.single[index]?.sections);
      if (!sections.length) throw new Error("AI 返回的牌义不完整，可重新生成。");
      return {...item, sections};
    });
    const summarySections = aiSections(answer.summarySections);
    return {
      ...localReading, single,
      summarySections: summarySections.length ? summarySections :
        single.map(item => ({title: item.title, body: item.sections[0].body})),
      followUps: Array.isArray(answer.followUps)
        ? answer.followUps.filter(q => typeof q === "string" && q.trim()).slice(0, 3).map(q => q.trim().slice(0, 100)) : [],
      source: "DeepSeek AI"
    };
  } catch (error) {
    return {...localReading, aiError: error.message};
  }
}

function classifyFollowUp(question) {
  if (/怎么做|怎么办|建议|下一步|行动/.test(question)) return "行动建议";
  if (/会不会|结果|能不能|是否|未来|发展/.test(question)) return "趋势判断";
  if (/他怎么想|她怎么想|对方|想法|态度/.test(question)) return "他人视角";
  if (/风险|注意|小心|问题|阻碍/.test(question)) return "风险提醒";
  return "综合补充";
}

function answerFollowUp(originalQuestion, cards, followUpQuestion, history) {
  const intent = classifyFollowUp(followUpQuestion);
  const options = optionInputs.map(input => input.value.trim());
  const namedIndex = cards.findIndex((card, index) =>
    followUpQuestion.includes(card.cn) || followUpQuestion.includes(activeSpread.positions[index]) ||
    (activeSpread === SPREADS.choice && options[index] && followUpQuestion.includes(options[index])));
  const index = namedIndex < 0 ? history.length % cards.length : namedIndex;
  const card = cards[index];
  const [theme, action] = cardTheme(card);
  const prompts = {
    "行动建议": action,
    "风险提醒": `检查和「${theme}」有关的一条假设。如果判断错了，哪个步骤最容易先发现？`,
    "趋势判断": `记下未来一周能观察到的一项变化。看到什么，会让你重新评价「${theme}」的影响？`,
    "他人视角": `把「${theme}」变成一句可以直接问对方的问题，给对方留下说出自己看法的空间。`,
    "综合补充": `围绕「${followUpQuestion}」，写下一件与「${theme}」有关的实际经历，再看它怎样影响你的判断。`
  };
  return {
    intent, source: "本地牌义",
    answerSections: [
      { title: `${activeSpread.positions[index]} · ${card.cn}（${card.reversed ? "逆位" : "正位"}）`, body: prompts[intent] },
      { title: "回看原问题", body: `回到「${originalQuestion}」，这次观察让你多知道了什么？` }
    ]
  };
}

async function generateFollowUpAnswer(question, cards, followUpQuestion, history) {
  const fallback = answerFollowUp(question, cards, followUpQuestion, history);
  if (readingAI.mode() === "offline") return fallback;
  try {
    const answer = await readingAI.request({
      ...aiContext(question, cards), followUpQuestion,
      previousReading: currentReading?.summarySections,
      previousFollowUps: history.slice(-4).map(turn => ({
        question: turn.question, answer: turn.answer.answerSections
      }))
    }, {answerSections: [{title: "直接回答", body: "结合本次追问、牌位和此前对话提出具体建议"}]});
    const answerSections = aiSections(answer?.answerSections);
    if (!answerSections.length) throw new Error("AI 返回的追问内容不完整。");
    return {...fallback, answerSections, source: "DeepSeek AI"};
  } catch (error) {
    return {...fallback, aiError: error.message};
  }
}

function renderAnswerSections(sections) {
  return sections.map(section => `
    <div class="answer-section">
      <strong>${escapeHtml(section.title)}</strong>
      <p>${escapeHtml(section.body)}</p>
    </div>
  `).join("");
}

function followUpAnswerHtml(answer) {
  return `<div class="followup-speaker">${escapeHtml(answer.source || "命运之轮")}</div>
    ${answer.aiError ? `<p>${escapeHtml(answer.aiError)}</p>` : ""}
    ${renderAnswerSections(answer.answerSections)}`;
}

function followUpNotice(text, showJump = false) {
  document.getElementById("followUpStatus").textContent = text;
  document.getElementById("jumpToAnswer").hidden = !showJump;
}

function showLatestAnswer(focus = false) {
  const answer = followUpList.lastElementChild;
  if (!answer) return;
  // Align the beginning of a long answer within its own scrollable panel.
  followUpList.scrollTop += answer.getBoundingClientRect().top - followUpList.getBoundingClientRect().top;
  if (focus) {
    answer.tabIndex = -1;
    answer.focus({ preventScroll: true });
  }
}
document.getElementById("jumpToAnswer").addEventListener("click", () => {
  showLatestAnswer(true);
  followUpNotice("");
});

function renderFollowUpHistory() {
  followUpList.tabIndex = readingHistory.length ? 0 : -1;
  if (!readingHistory.length) {
    followUpList.innerHTML = `<div class="followup-empty">你可以继续追问，例如“我下一步该怎么做？”或“这件事最大的风险是什么？”</div>`;
    return;
  }
  followUpList.innerHTML = readingHistory.map(item => `
    <article class="followup-message user">
      <div class="followup-speaker">你的追问</div>
      <p>${escapeHtml(item.question)}</p>
    </article>
    <article class="followup-message">${followUpAnswerHtml(item.answer)}</article>
  `).join("");
  followUpList.scrollTop = followUpList.scrollHeight;
}

function renderReadingQuestion() {
  readingQuestion.classList.add("active");
  const label = "原始问题 · " + (currentReading?.domain || "生成中");
  const source = currentReading?.source || (readingAI.mode() === "offline" ? "本地牌义" : "DeepSeek");
  const error = currentReading?.aiError;
  const badges = `<span class="ai-badge${error ? " warning" : ""}">${escapeHtml(source)}</span>` +
    (error ? `<span class="ai-badge warning">${escapeHtml(error)}</span>` : "") +
    (dailyNotice ? `<span class="ai-badge" data-daily-status>${escapeHtml(dailyNotice)}</span>` : "");
  const letters = Array.from(currentQuestion);
  if (letters.length <= 80) {
    readingQuestion.innerHTML = `<span class="question-label">${escapeHtml(label)}</span>${escapeHtml(currentQuestion)}${badges}`;
    return;
  }
  // Keep the native summary node and its open/focus state while an AI response arrives.
  if (!readingQuestion.querySelector(".reading-question-details")) {
    readingQuestion.innerHTML = `<div><span class="question-label"></span><span class="question-badges"></span></div>
      <details class="reading-question-details"><summary><span class="question-excerpt"></span>
      <span class="question-expand">展开原题</span><span class="question-collapse">收起原题</span></summary>
      <p></p></details>`;
  }
  readingQuestion.querySelector(".question-label").textContent = label;
  readingQuestion.querySelector(".question-badges").innerHTML = badges;
  readingQuestion.querySelector(".question-excerpt").textContent = letters.slice(0, 23).join("") + "…";
  readingQuestion.querySelector(".reading-question-details p").textContent = currentQuestion;
}

readingScreen.addEventListener("click", event => {
  const link = event.target.closest(".reading-nav");
  if (!link) return;
  const target = document.getElementById(link.getAttribute("aria-controls"));
  if (!target) return;
  const focus = target.querySelector(".reading-art-link") || target;
  focus.focus({ preventScroll: true });
  target.scrollIntoView({ block: "center", behavior: "instant" });
});

function renderSelectedReadingCards() {
  readingCards.replaceChildren();
  readingBlocks.replaceChildren();
  selected.forEach((card, index) => {
    const role = activeSpread.positions[index];
    const cardEl = document.createElement("article");
    cardEl.className = "reading-card";
    cardEl.style.setProperty("--reveal-order", index);
    cardEl.innerHTML = `
      <button type="button" class="art-preview" id="reading-art-${index}" data-card-index="${index}" aria-label="查看原画：${card.cn}">
        <img alt="${card.cn}" style="transform:${card.reversed ? "rotate(180deg)" : "none"}">
        <span>查看原画</span>
      </button>
      <button type="button" class="reading-nav reading-detail-link" aria-controls="reading-detail-${index}"
              title="查看${role}的牌义" disabled>
        <span class="reading-role">${role}</span>
        <span class="reading-name">${card.cn}</span>
        <span class="reading-en">${card.en}</span>
        <span class="badge">${card.reversed ? "逆位" : "正位"}</span>
      </button>
    `;
    cardArt.bind(card, cardEl.querySelector(".art-preview"));
    readingCards.appendChild(cardEl);
  });
}

function updateReadingActions() {
  const ready = Boolean(currentReading) && !aiBusy;
  const submit = followUpForm.querySelector("[type=submit]");
  submit.disabled = !ready || !followUpInput.value.trim();
  submit.textContent = aiBusy ? "正在解读…" : "追问";
  document.getElementById("saveJournal").disabled = !ready;
}

function renderReadingLoading() {
  currentReading = null;
  updateReadingActions();
  renderReadingQuestion();
  readingBlocks.setAttribute("aria-busy", "true");
  summaryBlock.innerHTML = `
    <h2>整体解读</h2>
    <div class="answer-section">
      <strong>正在生成</strong>
      <p>正在整理你的问题与牌阵…</p>
    </div>
  `;
  regenerateBtn.classList.remove("visible");
  regenerateBtn.disabled = true;
}

function renderReadingResult() {
  renderReadingQuestion();
  regenerateBtn.classList.toggle("visible", Boolean(currentReading && currentReading.aiError));
  regenerateBtn.disabled = false;
  currentReading.single.forEach((reading, index) => {
    let block = readingBlocks.children[index];
    if (!block) {
      block = document.createElement("article");
      block.className = "reading-block";
      const title = escapeHtml(reading.title);
      block.innerHTML = `<h2 id="reading-detail-${index}" aria-label="${title}">
        <button type="button" class="reading-nav reading-art-link" aria-controls="reading-art-${index}"
                aria-label="${title}，回到原画" title="回到这张牌的原画">${title}</button></h2><div class="reading-copy"></div>`;
      readingBlocks.appendChild(block);
      readingCards.children[index].querySelector(".reading-detail-link").disabled = false;
    }
    // A new interpretation updates the text while the card, heading and focus remain in place.
    block.querySelector(".reading-copy").innerHTML = renderAnswerSections(reading.sections);
  });
  readingBlocks.removeAttribute("aria-busy");
  summaryBlock.innerHTML = `
    <h2>整体解读</h2>
    ${renderAnswerSections(currentReading.summarySections)}
  `;
  renderFollowUpHistory();
}

async function loadCurrentReading() {
  followUpNotice("");
  document.getElementById("aiPrompts").replaceChildren();
  renderReadingLoading();
  const session = readingSession;
  const result = await generateReading(currentQuestion, selected);
  if (session !== readingSession) return;
  currentReading = result;
  updateReadingActions();
  renderReadingResult();
  for (const question of result.followUps || []) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = question;
    button.addEventListener("click", () => {
      followUpInput.value = question;
      updateReadingActions();
      followUpInput.focus();
    });
    document.getElementById("aiPrompts").append(button);
  }
}

async function showReading({ reveal = true, fromSlots = false, drawn = null } = {}) {
  deckDial.cancelWheel();
  const origins = revealMotion.slotOrigins(slots, fromSlots, drawn);
  orbitMotion.stop();
  stopGestureMode();
  selectScreen.inert = true;
  readingScreen.inert = false;
  selectScreen.classList.remove("active");
  readingScreen.classList.add("active");
  window.scrollTo(0, 0);
  readingScreen.scrollTop = 0;
  renderSelectedReadingCards();
  const reading = loadCurrentReading();
  if (reveal) revealMotion.begin(readingScreen, origins, selectScreen);
  readingScreen.querySelector("h1").focus({ preventScroll: true });
  await reading;
}

function resetReading({ keepDrafts = false } = {}) {
  revealMotion.settle();
  orbitMotion.stop();
  readingSession += 1;
  readingAI.cancel();
  drawMotion.settle();
  cancelHold();
  aiBusy = false;
  followUpNotice("");
  stopGestureMode();
  if (!keepDrafts) {
    questionInput.value = "";
    optionInputs.forEach(input => { input.value = ""; });
  }
  selected = [];
  currentQuestion = "";
  questionDomain = "通用";
  readingHistory = [];
  currentReading = null;
  rotation = 0;
  velocity = 0;
  cancelGestureHold();
  selectScreen.inert = false;
  readingScreen.inert = true;
  selectScreen.classList.add("active");
  readingScreen.classList.remove("active");
  followUpInput.value = "";
  configureSpread();
  readingQuestion.classList.remove("active");
  readingQuestion.innerHTML = "";
  followUpList.innerHTML = "";
  regenerateBtn.classList.remove("visible");
  regenerateBtn.disabled = false;
  updateQuestionGate();
  renderSlots();
  stopRingMotion();
  deckDial.reset();
  isDragging = false;
  ring.replaceChildren();
  ringElements = [];
  ringCards = [];
  focusedIndex = 0;
  window.scrollTo(0, 0);
  spreadSelect.focus({ preventScroll: true });
}

const fullscreenStatus = document.getElementById("fullscreenStatus");
let fullscreenNoticeTimer;
function syncFullscreenButtons() {
  const entered = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
  for (const button of [fullscreenBtn, readingFullscreenBtn]) {
    button.hidden = !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled);
    button.title = entered ? "退出全屏" : "进入全屏";
    button.setAttribute("aria-label", button.title);
    button.setAttribute("aria-pressed", String(entered));
  }
}
async function toggleFullscreen() {
  clearTimeout(fullscreenNoticeTimer);
  fullscreenStatus.textContent = "";
  try {
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      const root = document.documentElement;
      await (root.requestFullscreen || root.webkitRequestFullscreen).call(root);
    }
  } catch {
    fullscreenStatus.textContent = "浏览器未允许切换全屏，仍可继续使用牌桌。";
    fullscreenNoticeTimer = setTimeout(() => { fullscreenStatus.textContent = ""; }, 4800);
  }
  syncFullscreenButtons();
}
document.addEventListener("fullscreenchange", syncFullscreenButtons);
document.addEventListener("webkitfullscreenchange", syncFullscreenButtons);
syncFullscreenButtons();

function setGestureStatus(text, tracking = false) {
  if (gestureStatus.textContent !== text) gestureStatus.textContent = text;
  gesturePanel.classList.toggle("tracking", tracking);
}

let overlayWidth = 0;
let overlayHeight = 0;
const overlayObserver = new ResizeObserver(([entry]) => {
  overlayWidth = entry.contentRect.width;
  overlayHeight = entry.contentRect.height;
  if (!overlayWidth || !overlayHeight) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  gestureOverlay.width = Math.round(overlayWidth * dpr);
  gestureOverlay.height = Math.round(overlayHeight * dpr);
  gestureOverlayCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
});
overlayObserver.observe(gestureOverlay);

function clearGestureOverlay() {
  gestureOverlayCtx.clearRect(0, 0, overlayWidth, overlayHeight);
}

function drawGestureLandmarks(hand, highlighted = false) {
  const width = overlayWidth;
  const height = overlayHeight;
  gestureOverlayCtx.clearRect(0, 0, width, height);
  const lineColor = highlighted ? "rgba(255, 255, 255, 0.94)" : "rgba(255, 255, 255, 0.68)";
  const pointColor = highlighted ? "rgba(255, 255, 255, 0.96)" : "rgba(255, 255, 255, 0.82)";

  gestureOverlayCtx.lineWidth = highlighted ? 1.9 : 1.25;
  gestureOverlayCtx.lineCap = "round";
  gestureOverlayCtx.lineJoin = "round";
  gestureOverlayCtx.strokeStyle = lineColor;
  gestureOverlayCtx.shadowColor = "rgba(255, 255, 255, 0.24)";
  gestureOverlayCtx.shadowBlur = highlighted ? 8 : 4;

  HAND_CONNECTIONS.forEach(([from, to]) => {
    const a = hand[from];
    const b = hand[to];
    gestureOverlayCtx.beginPath();
    gestureOverlayCtx.moveTo(a.x * width, a.y * height);
    gestureOverlayCtx.lineTo(b.x * width, b.y * height);
    gestureOverlayCtx.stroke();
  });

  hand.forEach((point, index) => {
    const isTip = [4, 8, 12, 16, 20].includes(index);
    const radius = highlighted || isTip ? 2.7 : 2.15;
    gestureOverlayCtx.beginPath();
    gestureOverlayCtx.fillStyle = pointColor;
    gestureOverlayCtx.arc(point.x * width, point.y * height, radius, 0, Math.PI * 2);
    gestureOverlayCtx.fill();
  });

  gestureOverlayCtx.shadowBlur = 0;
}

function landmarkDistance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function isFingerCurled(tip, pip) {
  return tip.y > pip.y + 0.012;
}

function getFocusedCardEl() {
  return ring.children[focusedIndex] || null;
}

function cancelGestureHold() {
  if (gestureSelectingEl) gestureSelectingEl.classList.remove("holding");
  gestureSelectingEl = null;
  gestureSelectingIndex = null;
  gestureHoldStart = 0;
}

function handleGestureSelect(now) {
  if (!currentQuestion) {
    setGestureStatus("请先输入问题", false);
    cancelGestureHold();
    return;
  }
  if (now < gestureCooldownUntil || selected.length >= activeSpread.positions.length) return;
  if (stepAngle !== null || coast) {
    stopRingMotion();
    updateRing();
  }
  const el = getFocusedCardEl();
  if (!el || el.classList.contains("selected")) return;
  if (gestureSelectingEl !== el) {
    cancelGestureHold();
    gestureSelectingEl = el;
    gestureSelectingIndex = focusedIndex;
    gestureHoldStart = now;
    velocity = 0;
    el.classList.add("holding");
  }
  if (now - gestureHoldStart >= CONFIG.holdMs) {
    chooseCard(gestureSelectingIndex, el);
    gestureCooldownUntil = now + 900;
  }
}

function onGestureResults(results) {
  if (!gestureActive || questionEditor.open) return;
  const hand = results.multiHandLandmarks && results.multiHandLandmarks[0];
  const now = performance.now();
  if (!hand) {
    gestureLastX = null;
    cancelGestureHold();
    clearGestureOverlay();
    setGestureStatus("未检测到手", false);
    return;
  }

  const palmX = (hand[0].x + hand[5].x + hand[9].x + hand[13].x + hand[17].x) / 5;
  const pinch = landmarkDistance(hand[4], hand[8]) < 0.065;
  const curledCount = [
    isFingerCurled(hand[8], hand[6]),
    isFingerCurled(hand[12], hand[10]),
    isFingerCurled(hand[16], hand[14]),
    isFingerCurled(hand[20], hand[18])
  ].filter(Boolean).length;
  const closedPose = pinch || curledCount >= 3;
  drawGestureLandmarks(hand, closedPose);

  if (gestureLastX !== null && !isDragging && !deckDial.wheeling) {
    const dx = palmX - gestureLastX;
    const dt = Math.max(now - gestureLastAt, 16);
    if (Math.abs(dx) > 0.004 && !closedPose) {
      finishButtonTurn();
      stepAngle = null;
      const delta = -dx * CONFIG.gestureSensitivity;
      rotation += delta;
      ringDirection = -Math.sign(delta);
      velocity = Math.max(-CONFIG.maxFlingSpeed, Math.min(CONFIG.maxFlingSpeed, (delta * (1000 / 60)) / dt));
      startCoast();
      requestRingFrame();
      cancelGestureHold();
      setGestureStatus("滑动中", true);
    } else if (closedPose) {
      velocity = 0;
      setGestureStatus(currentQuestion ? "保持手势选牌" : "请先输入问题", Boolean(currentQuestion));
      handleGestureSelect(now);
    } else {
      cancelGestureHold();
      setGestureStatus("手势就绪", true);
    }
  } else {
    setGestureStatus("手势就绪", true);
  }

  gestureLastX = palmX;
  gestureLastAt = now;
}

const handsAssetRoot = new URL("./vendor/hands/", document.baseURI);

function loadHandsLibrary() {
  if (window.Hands) return Promise.resolve(window.Hands);
  if (!handsLibrary) {
    handsLibrary = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = new URL("hands.js", handsAssetRoot).href;
      script.onload = () => {
        if (window.Hands) resolve(window.Hands);
        else reject(new Error("Hand tracking library unavailable"));
      };
      script.onerror = () => {
        script.remove();
        reject(new Error("Hand tracking library unavailable"));
      };
      document.head.appendChild(script);
    }).catch(error => {
      handsLibrary = null;
      throw error;
    });
  }
  return handsLibrary;
}

function stopGestureMode(message = "") {
  const session = gestureSession;
  gestureSession = null;
  gestureActive = false;
  gestureLastX = null;
  gestureCooldownUntil = 0;
  cancelGestureHold();
  if (session) {
    window.clearTimeout(session.timer);
    session.stream?.getTracks().forEach(track => track.stop());
    gestureVideo.pause();
    gestureVideo.srcObject = null;
    if (session.model) {
      // Let an in-flight WASM call finish before releasing its WebGL context.
      Promise.resolve(session.pending).catch(() => {}).then(() => session.model.close()).catch(() => {});
    }
    clearGestureOverlay();
  }
  gestureToggle.setAttribute("aria-pressed", "false");
  gestureToggle.textContent = "开启手势";
  gesturePanel.hidden = !message;
  gestureVideo.hidden = Boolean(message);
  gestureOverlay.hidden = Boolean(message);
  setGestureStatus(message || "手势已关闭");
}

async function processGestureFrame(session) {
  if (gestureSession !== session) return;
  try {
    if (gestureVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        gestureVideo.currentTime !== session.lastFrameTime) {
      session.lastFrameTime = gestureVideo.currentTime;
      session.pending = session.model.send({ image: gestureVideo });
      await session.pending;
    }
    if (gestureSession === session) {
      // Limit inference to at most 15 Hz; normal pointer input remains responsive.
      session.timer = window.setTimeout(() => processGestureFrame(session), 67);
    }
  } catch {
    if (gestureSession === session) stopGestureMode("识别中断，可重新开启");
  }
}

async function startGestureMode() {
  if (gestureSession) return;
  if (!navigator.mediaDevices?.getUserMedia) {
    stopGestureMode("浏览器无法使用摄像头");
    return;
  }
  const session = { stream: null, model: null, pending: null, timer: 0, lastFrameTime: -1 };
  gestureSession = session;
  gestureToggle.setAttribute("aria-pressed", "true");
  gestureToggle.textContent = "关闭手势";
  gestureVideo.hidden = false;
  gestureOverlay.hidden = false;
  gesturePanel.hidden = false;
  setGestureStatus("等待摄像头权限");
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: "user", width: { ideal: 360 }, height: { ideal: 270 }, frameRate: { ideal: 15, max: 20 } }
    });
    if (gestureSession !== session) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    session.stream = stream;
    stream.getVideoTracks()[0].addEventListener("ended", () => {
      if (gestureSession === session) stopGestureMode("摄像头已断开");
    }, { once: true });
    gestureVideo.srcObject = stream;
    await gestureVideo.play();
    if (gestureSession !== session) return;
    setGestureStatus("加载手势识别…");
    const Hands = await loadHandsLibrary();
    if (gestureSession !== session) return;
    session.model = new Hands({ locateFile: file => new URL(file, handsAssetRoot).href });
    session.model.setOptions({
      maxNumHands: 1,
      modelComplexity: 0,
      minDetectionConfidence: 0.68,
      minTrackingConfidence: 0.62
    });
    session.model.onResults(results => {
      if (gestureSession === session) onGestureResults(results);
    });
    gestureActive = true;
    processGestureFrame(session);
  } catch (error) {
    if (gestureSession === session) {
      const message = error.name === "NotAllowedError" ? "未获相机权限，可继续点选"
        : session.stream ? "手势加载失败，可重试" : "摄像头不可用，可继续点选";
      stopGestureMode(message);
    }
  }
}

gestureToggle.addEventListener("click", () => {
  if (gestureSession) stopGestureMode();
  else startGestureMode();
});
window.addEventListener("pagehide", () => stopGestureMode());
document.addEventListener("visibilitychange", () => {
  if (document.hidden && ringCards.length && (buttonTurn || coast || rafId)) {
    rotation += shortestDelta(-getRingSelectionIndex() * 360 / ringCards.length - rotation);
    stopRingMotion();
    velocity = 0;
    updateRing();
  }
  if (document.hidden && gestureSession) stopGestureMode();
});
window.addEventListener("storage", event => {
  if (event.key === DAILY_CARD_KEY || event.key === null) refreshDailyHome();
});
window.addEventListener("pageshow", refreshDailyHome);
window.addEventListener("focus", refreshDailyHome);
document.addEventListener("visibilitychange", refreshDailyHome);
spreadSelect.addEventListener("change", configureSpread);
questionForm.addEventListener("input", updateQuestionGate);
questionForm.addEventListener("submit", event => {
  event.preventDefault();
  const question = spreadQuestion();
  if (question && !currentQuestion) beginQuestionReading(question);
});

followUpInput.addEventListener("input", () => {
  followUpNotice("");
  updateReadingActions();
});
followUpForm.addEventListener("submit", async event => {
  event.preventDefault();
  const followUpQuestion = followUpInput.value.trim();
  if (!followUpQuestion || !currentReading || !selected.length || aiBusy) return;
  rememberRecentQuestion(followUpQuestion);
  aiBusy = true;
  const session = readingSession;
  updateReadingActions();
  followUpNotice("正在整理这次追问…");
  const pendingItem = {
    question: followUpQuestion,
    answer: {
      answerSections: [
        { title: "正在生成", body: "正在整理这次追问…" }
      ]
    }
  };
  readingHistory.push(pendingItem);
  followUpInput.value = "";
  renderFollowUpHistory();
  const answer = await generateFollowUpAnswer(currentQuestion, selected, followUpQuestion, readingHistory.slice(0, -1));
  if (session !== readingSession) return;
  pendingItem.answer = answer;
  aiBusy = false;
  updateReadingActions();
  // Leave earlier answers and the reader's position intact if they scrolled
  // back or selected text while the model was responding.
  const following = followUpList.scrollHeight - followUpList.clientHeight - followUpList.scrollTop < 5;
  followUpList.lastElementChild.innerHTML = followUpAnswerHtml(answer);
  if (following) showLatestAnswer();
  followUpNotice(following ? "最新回答已显示在追问上方。" : "已收到一条新回答。", !following);
});

clearHistoryBtn.addEventListener("click", clearRecentQuestions);
fullscreenBtn.addEventListener("click", toggleFullscreen);
readingFullscreenBtn.addEventListener("click", toggleFullscreen);
regenerateBtn.addEventListener("click", () => {
  if (!currentQuestion || selected.length !== activeSpread.positions.length || aiBusy) return;
  loadCurrentReading();
});
resetBtn.addEventListener("click", resetReading);
window.addEventListener("resize", () => {
  updateRing(true);
  clearGestureOverlay();
});

configureSpread();
renderRecentQuestionOptions();
renderFollowUpHistory();
clearGestureOverlay();

