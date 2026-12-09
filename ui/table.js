const CONFIG = {
  cardCount: 28,
  radius: 580,
  tiltX: -17,
  dragSensitivity: 0.22,
  gestureSensitivity: 265,
  inertia: 0.92,
  holdMs: 1400
};

let activeSpread = SPREADS.timeline;
const questionDrafts = { timeline: "", daily: "" };
let readingSession = 0;
let resultTimer = 0;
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
const deepseekModelInput = document.getElementById("deepseekModelInput");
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
const particleCanvas = document.getElementById("particleCanvas");

let ringCards = [];
let selected = [];
let currentQuestion = "";
let questionDomain = "通用";
let readingHistory = [];
let currentReading = null;
let aiBusy = false;
const RECENT_QUESTIONS_KEY = "fateRingRecentQuestions";
let recentQuestions = loadRecentQuestions();
let rotation = 0;
let velocity = 0;
let focusedIndex = 0;
let isDragging = false;
let lastX = 0;
let rafId = 0;
let previousFrameTime = 0;
let ringElements = [];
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
  if (followUpInput) {
    followUpInput.value = "";
    followUpInput.blur();
  }
}

function shuffleDeck() {
  return TAROT_DECK
    .map(card => ({ ...card, sort: Math.random(), reversed: Math.random() > 0.5 }))
    .sort((a, b) => a.sort - b.sort)
    .slice(0, CONFIG.cardCount);
}

function createImage(src, alt) {
  const img = document.createElement("img");
  img.alt = alt;
  img.decoding = "async";
  img.loading = "lazy";
  img.src = src;
  img.onerror = () => {
    img.style.display = "none";
  };
  return img;
}

function renderSlots() {
  slots.innerHTML = "";
  activeSpread.positions.forEach((role, index) => {
    const card = selected[index];
    const slot = document.createElement("article");
    slot.className = `slot ${card ? "filled" : "empty"}`;
    slot.dataset.slot = String(index);
    const thumb = document.createElement("div");
    thumb.className = "slot-thumb";
    if (card) {
      thumb.appendChild(createImage(imagePath(card), card.cn));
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
    slots.appendChild(slot);
  });
}

function updateQuestionGate() {
  const hasQuestion = currentQuestion.trim().length > 0;
  selectScreen.classList.toggle("question-started", hasQuestion);
  ringStage.classList.toggle("locked", !hasQuestion);
  questionForm.classList.toggle("hidden", hasQuestion);
  questionSummary.classList.toggle("active", hasQuestion);
  questionSummary.innerHTML = hasQuestion
    ? `<span class="question-label">问题 · ${escapeHtml(questionDomain)}</span>${escapeHtml(currentQuestion)}`
    : "";
  startReadingBtn.disabled = !spreadQuestion();
}

function spreadQuestion() {
  if (activeSpread === SPREADS.daily) return questionInput.value.trim() || "今天有什么值得我留意？";
  if (activeSpread === SPREADS.choice) {
    const [first, second] = optionInputs.map(input => input.value.trim());
    return first && second && first !== second ? `${first}，还是${second}？` : "";
  }
  return questionInput.value.trim();
}

function configureSpread() {
  const previous = selectScreen.dataset.spread;
  if (previous && previous !== "choice" && !questionInput.readOnly) questionDrafts[previous] = questionInput.value;
  activeSpread = SPREADS[spreadSelect.value];
  selectScreen.dataset.spread = spreadSelect.value;
  readingScreen.dataset.spread = spreadSelect.value;
  selectScreen.querySelector(".topbar h1").textContent = activeSpread.title;
  readingScreen.querySelector("h1").textContent = activeSpread.resultTitle;
  const choice = activeSpread === SPREADS.choice;
  const daily = activeSpread === SPREADS.daily;
  const saved = daily ? readDailyCard(TAROT_DECK) : null;
  questionInput.readOnly = Boolean(saved);
  questionInput.value = saved ? saved.question || "今天有什么值得我留意？" : questionDrafts[spreadSelect.value] || "";
  document.getElementById("choiceInputs").hidden = !choice;
  document.getElementById("questionLabel").hidden = choice;
  questionInput.hidden = choice;
  document.getElementById("questionLabel").textContent = daily ? "今天的主题（选填）" : "你的问题";
  questionInput.placeholder = daily ? "今天有什么值得我留意？" : "例如：最近三个月的事业运怎么样";
  questionHint.textContent = choice ? "写下两条不同的路，每条路各抽一张牌。"
    : daily ? "每天留一张牌，再来时可以回看。" : "写下问题，再依次抽取过去、现在和未来三张牌。";
  startReadingBtn.textContent = saved ? "回看今日牌" : "开始占卜";
  renderSlots();
  updateQuestionGate();
}

function beginQuestionReading(question) {
  currentQuestion = question.trim();
  rememberRecentQuestion(currentQuestion);
  questionDomain = classifyQuestion(currentQuestion);
  readingHistory = [];
  currentReading = null;
  selected = [];
  rotation = 0;
  velocity = 0;
  cancelGestureHold();
  updateQuestionGate();
  if (activeSpread === SPREADS.daily) {
    const today = readDailyCard(TAROT_DECK);
    if (today) {
      selected = [today.card];
      showReading();
      return;
    }
  }
  renderSlots();
  renderRing();
}

function renderRing() {
  stopRingMotion();
  const fragment = document.createDocumentFragment();
  ringElements = [];
  ringCards = shuffleDeck();
  ringCards.forEach((card, index) => {
    const el = document.createElement("button");
    el.type = "button";
    el.tabIndex = -1; // Keyboard controls are grouped below the ring.
    el.className = "tarot-card";
    el.dataset.index = String(index);
    el.setAttribute("aria-label", `${card.cn} ${card.en}`);
    el.innerHTML = `
      <span class="tarot-face card-back">
        <span class="card-fallback">THE<br>FATE<br>RING</span>
      </span>
      <span class="tarot-face card-front">
        <span class="card-fallback">${card.cn}<br>${card.en}</span>
      </span>
      <span class="energy-ring">
        <span class="spark"></span>
        <span class="spark"></span>
        <span class="spark"></span>
        <span class="spark"></span>
      </span>
    `;
    ringElements.push({ el, front: el.querySelector(".card-front"), imageLoaded: false, focus: -1 });
    el.addEventListener("pointerdown", event => beginHold(event, el, index));
    el.addEventListener("pointerup", cancelHold);
    el.addEventListener("pointerleave", cancelHold);
    el.addEventListener("pointercancel", cancelHold);
    fragment.appendChild(el);
  });
  ring.replaceChildren(fragment);
  updateRing(true);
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

function updateRing(force = false) {
  if (!ringCards.length) return;
  const step = 360 / ringCards.length;
  const previousFocus = focusedIndex;
  focusedIndex = getNearestSelectableIndex();
  if (force || previousFocus !== focusedIndex) {
    ringElements[previousFocus]?.el.classList.remove("focused");
    ringElements[focusedIndex].el.classList.add("focused");
  }
  const compact = window.innerWidth < 860;
  const radius = compact ? 330 : CONFIG.radius;
  ring.style.transform = `translateY(${compact ? -42 : -138}px) rotateX(${CONFIG.tiltX}deg) rotateY(${rotation}deg)`;
  ringElements.forEach((entry, index) => {
    const base = index * step;
    const angle = Math.abs(shortestDelta(base + rotation));
    // A card shows its illustrated face at the rear of the ring. Start decoding before it turns.
    if (!entry.imageLoaded && angle > 50) {
      const card = ringCards[index];
      entry.front.prepend(createImage(imagePath(card), card.cn));
      entry.imageLoaded = true;
    }
    const focus = 1 - Math.min(angle / 110, 1);
    if (entry.focus === focus && !force) return;
    entry.focus = focus;
    const scale = 0.82 + focus * 0.32;
    entry.el.style.transform = `rotateY(${base}deg) translateZ(${radius + focus * 52}px) scale(${scale})`;
    entry.el.style.opacity = (0.26 + focus * 0.74).toFixed(2);
  });
}

function stopRingMotion() {
  cancelAnimationFrame(rafId);
  rafId = 0;
  previousFrameTime = 0;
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
  const frames = previousFrameTime ? Math.min((now - previousFrameTime) / (1000 / 60), 3) : 1;
  previousFrameTime = now;
  let moving = false;
  if (!isDragging && !gestureSelectingEl) {
    if (Math.abs(velocity) > 0.02) {
      const decay = CONFIG.inertia ** frames;
      rotation += velocity * (1 - decay) / (1 - CONFIG.inertia);
      velocity *= decay;
      moving = true;
    } else {
      velocity = 0;
      const step = 360 / ringCards.length;
      const delta = shortestDelta(-getNearestSelectableIndex() * step - rotation);
      moving = Math.abs(delta) > 0.02;
      rotation += moving ? delta * (1 - 0.91 ** frames) : delta;
    }
  }
  updateRing();
  if (moving) requestRingFrame();
  else previousFrameTime = 0;
}

function focusAdjacentCard(direction) {
  if (!ringCards.length || !currentQuestion || !direction) return;
  stopRingMotion();
  cancelHold();
  cancelGestureHold();
  velocity = 0;
  const count = ringCards.length;
  for (let offset = 1; offset <= count; offset++) {
    const next = (focusedIndex + Math.sign(direction) * offset + count) % count;
    if (ringElements[next].el.classList.contains("selected")) continue;
    rotation += shortestDelta(-next * 360 / count - rotation);
    updateRing();
    return;
  }
}

ringStage.addEventListener("pointerdown", event => {
  if (!currentQuestion || !ringCards.length) return;
  isDragging = true;
  dragMoved = false;
  lastX = event.clientX;
  velocity = 0;
  const captureTarget = event.target.closest(".tarot-card") || ringStage;
  captureTarget.setPointerCapture(event.pointerId);
});

ringStage.addEventListener("pointermove", event => {
  if (!isDragging) return;
  const delta = event.clientX - lastX;
  if (Math.abs(delta) > 3) {
    dragMoved = true;
    cancelHold();
  }
  velocity = delta * CONFIG.dragSensitivity;
  rotation += velocity;
  lastX = event.clientX;
  requestRingFrame();
});

function finishDrag() {
  if (!isDragging) return;
  isDragging = false;
  cancelHold();
  requestRingFrame();
}

ringStage.addEventListener("pointerup", finishDrag);
ringStage.addEventListener("pointercancel", finishDrag);
ringStage.addEventListener("lostpointercapture", finishDrag);

function beginHold(event, el, index) {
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

function chooseCard(index, el) {
  if (!currentQuestion) {
    questionHint.textContent = "请先输入问题，再开始选牌。";
    questionInput.focus();
    return;
  }
  cancelHold();
  cancelGestureHold();
  const card = ringCards[index];
  if (!card || selected.length >= activeSpread.positions.length || selected.some(item => item.id === card.id)) return;
  selected.push(card);
  flyToSlot(card, el, selected.length - 1);
  el.classList.add("selected");
  updateRing();
  requestRingFrame();
  renderSlots();
  if (selected.length === activeSpread.positions.length) {
    if (activeSpread === SPREADS.daily) storeDailyCard(card, currentQuestion);
    resultTimer = window.setTimeout(showReading, 1050);
  }
}

function flyToSlot(card, sourceEl, slotIndex) {
  const source = sourceEl.getBoundingClientRect();
  const slotThumb = slots.querySelector(`[data-slot="${slotIndex}"] .slot-thumb`);
  const target = slotThumb.getBoundingClientRect();
  const flyer = document.createElement("div");
  flyer.className = "flying-card";
  flyer.appendChild(createImage(imagePath(card), card.cn));
  flyer.style.left = `${source.left}px`;
  flyer.style.top = `${source.top}px`;
  flyer.style.transform = `translate3d(0,0,0) scale(${source.width / 110}) rotate(${card.reversed ? 180 : 0}deg)`;
  document.body.appendChild(flyer);
  requestAnimationFrame(() => {
    const dx = target.left + target.width / 2 - (source.left + source.width / 2);
    const dy = target.top + target.height / 2 - (source.top + source.height / 2);
    flyer.style.opacity = "0.92";
    flyer.style.transform = `translate3d(${dx}px, ${dy}px, 120px) scale(${target.width / 110}) rotate(${card.reversed ? 180 : 0}deg)`;
  });
  window.setTimeout(() => flyer.remove(), 900);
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

function detectQuestionIntent(question) {
  if (/什么时候|几月|哪.*月|多久|时间|期限|今年|明年|下个月|这个月/.test(question)) return "时间判断";
  if (/还是|二选一|选哪个|哪一个|先天|后天|天生|努力|命定|人为/.test(question)) return "选择判断";
  if (/会不会|能不能|有没有|是否|结果|成不成|能成|会成功/.test(question)) return "结果判断";
  if (/怎么做|怎么办|建议|下一步|如何|行动/.test(question)) return "行动建议";
  if (/选|选择|A|B|哪个|哪一个|要不要|该不该/.test(question)) return "选择判断";
  if (/他怎么想|她怎么想|对方|想法|态度|喜欢我吗|在想什么/.test(question)) return "他人视角";
  if (/风险|注意|小心|阻碍|问题|坑/.test(question)) return "风险提醒";
  return "综合判断";
}

function extractTimeRange(question) {
  const months = ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"];
  const aliases = [
    ["1月", "一月"], ["2月", "二月"], ["3月", "三月"], ["4月", "四月"],
    ["5月", "五月"], ["6月", "六月"], ["7月", "七月"], ["8月", "八月"],
    ["9月", "九月"], ["10月", "十月"], ["11月", "十一月"], ["12月", "十二月"]
  ];
  const found = months.filter(month => question.includes(month));
  aliases.forEach(([alias, normalized]) => {
    if (question.includes(alias) && !found.includes(normalized)) found.push(normalized);
  });
  ["这个月", "下个月", "三个月内", "半年内", "今年", "明年"].forEach(label => {
    if (question.includes(label) && !found.includes(label)) found.push(label);
  });
  return found;
}

function extractChoiceOptions(question) {
  if (/先天|后天|天生|努力|命定|人为/.test(question)) {
    return ["先天条件/原始禀赋", "后天选择/行动塑造"];
  }
  const cleaned = question.replace(/[？?。！!]/g, "");
  const match = cleaned.match(/(.{1,18}?)(?:还是|或|或者)(.{1,18})/);
  if (!match) return [];
  return [match[1], match[2]]
    .map(part => part.replace(/^(我|我的|这件事|到底|是|要|该|应该)/g, "").trim())
    .filter(Boolean)
    .slice(0, 2);
}

function extractQuestionTarget(question) {
  if (/事业.*先天|先天.*事业|事业.*后天|后天.*事业/.test(question)) return "事业发展由先天还是后天决定";
  const targets = [
    ["找到工作", ["找到工作", "找工作", "拿到offer", "拿 offer", "入职", "面试通过", "录用"]],
    ["换工作", ["跳槽", "换工作", "换岗", "转行"]],
    ["关系进展", ["复合", "在一起", "确定关系", "关系发展", "感情发展"]],
    ["考试或申请结果", ["考试", "上岸", "申请", "录取", "论文", "毕业"]],
    ["财务改善", ["赚钱", "收入", "投资", "债务", "财务", "存钱"]],
    ["做出选择", ["选择", "要不要", "该不该", "哪个"]]
  ];
  const hit = targets.find(([, keywords]) => keywords.some(keyword => question.includes(keyword)));
  if (hit) return hit[0];
  return question.replace(/[？?。！!]/g, "").slice(0, 18) || "这件事";
}

function parseQuestion(question) {
  const domain = classifyQuestion(question);
  const intent = detectQuestionIntent(question);
  const timeRange = extractTimeRange(question);
  const options = activeSpread === SPREADS.choice ? optionInputs.map(input => input.value.trim()) : extractChoiceOptions(question);
  const target = extractQuestionTarget(question);
  return {
    original: question,
    domain,
    intent,
    timeRange,
    options,
    target,
    hasTimeRange: timeRange.length > 0
  };
}

function generateLocalReading(question, cards) {
  return interpretSpread(activeSpread, question, cards, parseQuestion(question), optionInputs.map(input => input.value.trim()));
}

function aiSettings() {
  return {
    model: deepseekModelInput.value || "deepseek-chat"
  };
}

function cardPayload(cards) {
  return cards.map((card, index) => ({
    position: activeSpread.positions[index],
    id: card.id,
    cn: card.cn,
    en: card.en,
    orientation: card.reversed ? "逆位" : "正位",
    arcana: card.arcana
  }));
}

function aiSystemPrompt() {
  return [
    "你是一位会说人话的中文塔罗解读师，也像一个温和但直接的咨询者。",
    "最高优先级：先回答用户原问题本身，再解释塔罗牌。不要先讲抽象牌义。",
    "每一段都必须围绕用户问题里的核心对象、时间、人物、结果或行动；不能只说机会、节奏、能量、状态。",
    "按给出的牌阵和每个位置解释，不能给单牌或双牌补出额外的牌。",
    "如果用户问时间，必须比较每个时间窗口，指出哪个窗口更强、哪个窗口更像调整期，但不能承诺绝对预言。",
    "如果用户问结果，必须给出倾向判断、影响变量、阻力和用户能改变的部分。",
    "如果用户问怎么做，必须给出 2-4 个具体动作，动作要能在一周内开始。",
    "每张牌的解释只服务于用户问题，不要背百科牌义，不要空泛安慰。",
    "语言自然、具体、像真人在认真回答；短句优先，别装神秘。",
    "输出必须是 JSON，不要 Markdown，不要代码块。"
  ].join("\n");
}

function buildReadingMessages(question, cards, parsed) {
  return [
    { role: "system", content: aiSystemPrompt() },
    {
      role: "user",
      content: JSON.stringify({
        task: `解读${activeSpread.label}牌阵`,
        positions: activeSpread.positions,
        strictRules: [
          "summarySections 的第一段必须直接回答 question，不能出现“不是在给你一个抽象标签”这类套话。",
          "single 的数量须与 cards 一致，顺序与 positions 一致。",
          "所有 body 必须出现 question 或 parsedQuestion.target 相关语义，不能只解释牌。",
          "如果无法确定，也要说“倾向是...”并给判断依据，不能回避用户问题。"
        ],
        outputShape: {
          domain: "问题领域",
          oneSentence: "一句话直接结论",
          single: [
            {
              role: "当前牌位名",
              title: "牌位 · 牌名",
              sections: [
                { title: "这张牌在说什么", body: "围绕用户问题解释" },
                { title: "放回你的问题里", body: "直接贴合用户问题" },
                { title: "它的提醒", body: "具体提醒" }
              ]
            }
          ],
          summarySections: [
            { title: "一句话结论", body: "先回答问题" },
            { title: "我先按你的问题来答", body: "具体判断，不绕" },
            { title: "为什么这样看", body: "结合牌位说明原因" },
            { title: "时间/趋势拆解", body: "如果问题里有时间，就逐段分析；没有时间则分析趋势" },
            { title: "你现在该怎么做", body: "可执行动作" },
            { title: "需要避免什么", body: "风险与误区" },
            { title: "可以追问的方向", body: "建议追问" }
          ]
        },
        question,
        parsedQuestion: parsed,
        cards: cardPayload(cards),
        spreadSummary: generateLocalReading(question, cards).summarySections
      })
    }
  ];
}

function buildFollowUpMessages(originalQuestion, cards, followUpQuestion, history, currentReading) {
  const parsed = parseQuestion(originalQuestion);
  const compactHistory = history.slice(-4).map(item => ({
    question: item.question,
    answer: item.answer.answerSections ? item.answer.answerSections : item.answer
  }));
  return [
    { role: "system", content: aiSystemPrompt() },
    {
      role: "user",
      content: JSON.stringify({
        task: "回答塔罗解读页追问",
        strictRules: [
          "第一段必须直接回答 followUpQuestion，不要重新泛讲整组牌。",
          "必须承接 originalQuestion 和 previousFollowUps，避免重复已经说过的话。",
          "如果追问是行动建议，给出能执行的步骤；如果追问是趋势/结果，给出倾向和判断依据。"
        ],
        outputShape: {
          intent: "追问意图",
          answerSections: [
            { title: "先回答你", body: "直接回答追问" },
            { title: "结合牌来看", body: "用牌解释原因" },
            { title: "具体动作", body: "下一步动作" },
            { title: "判断标准", body: "用户如何观察是否在变好" }
          ]
        },
        originalQuestion,
        parsedQuestion: parsed,
        cards: cardPayload(cards),
        previousReading: currentReading && currentReading.summarySections ? currentReading.summarySections : [],
        previousFollowUps: compactHistory,
        followUpQuestion
      })
    }
  ];
}

function withTimeout(promise, ms, controller) {
  let timeoutId;
  const timeout = new Promise((_, reject) => {
    timeoutId = window.setTimeout(() => {
      if (controller) controller.abort();
      reject(new Error("DeepSeek 响应超时，请稍后再试"));
    }, ms);
  });
  return Promise.race([promise, timeout]).finally(() => window.clearTimeout(timeoutId));
}

function friendlyApiError(error) {
  const message = error && error.message ? error.message : "DeepSeek 服务暂时不可用";
  if (/Failed to fetch|NetworkError|Load failed/.test(message)) return "网络连接失败，请确认页面服务在线后重试。";
  if (/超时|aborted|AbortError/i.test(message)) return "DeepSeek 响应超时，请稍后点击重新生成。";
  if (/401|API Key|未配置|unauthorized/i.test(message)) return "AI 服务未配置完成，请稍后再试。";
  if (/402|余额|quota|insufficient/i.test(message)) return "AI 服务额度可能不足，请稍后再试。";
  if (/429|rate/i.test(message)) return "请求太频繁了，请等一小会儿再试。";
  if (/5\d\d|503|502|500/.test(message)) return "AI 服务暂时不稳定，请稍后重新生成。";
  return message;
}

async function callDeepSeek(messages, options = {}) {
  const settings = aiSettings();
  const attempts = options.retry === false ? 1 : 2;
  let lastError = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    try {
      const response = await withTimeout(fetch("/api/deepseek", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          model: settings.model,
          messages,
          temperature: options.temperature ?? 0.46,
          max_tokens: options.maxTokens ?? 3000,
          response_format: { type: "json_object" }
        })
      }), options.timeoutMs || 25000, controller);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.error || `DeepSeek 请求失败：${response.status}`);
      }
      const content = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
      if (!content) throw new Error("DeepSeek 没有返回内容");
      return parseDeepSeekJson(content);
    } catch (error) {
      lastError = error;
      if (attempt === attempts - 1) break;
      await new Promise(resolve => window.setTimeout(resolve, 650));
    }
  }
  throw new Error(friendlyApiError(lastError));
}

function parseDeepSeekJson(content) {
  try {
    return JSON.parse(content);
  } catch {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("DeepSeek 返回内容不是可解析的 JSON");
    return JSON.parse(jsonMatch[0]);
  }
}

function normalizeAiReading(aiReading, localReading) {
  const allText = [
    aiReading.oneSentence || "",
    ...(Array.isArray(aiReading.summarySections) ? aiReading.summarySections.map(section => `${section.title || ""}${section.body || ""}`) : []),
    ...(Array.isArray(aiReading.single) ? aiReading.single.flatMap(item => (item.sections || []).map(section => `${section.title || ""}${section.body || ""}`)) : [])
  ].join("");
  if (allText.length < 120) {
    throw new Error("DeepSeek 回答内容过短，请重新抽牌或稍后再试");
  }
  const single = Array.isArray(aiReading.single) && aiReading.single.length === localReading.single.length
    ? aiReading.single.map((item, index) => ({
      role: localReading.single[index].role,
      title: item.title || localReading.single[index].title,
      sections: Array.isArray(item.sections) && item.sections.length
        ? item.sections.slice(0, 4).map(section => ({
          title: section.title || "解读",
          body: section.body || ""
        }))
        : localReading.single[index].sections
    }))
    : localReading.single;
  const summarySections = Array.isArray(aiReading.summarySections) && aiReading.summarySections.length
    ? aiReading.summarySections.slice(0, 8).map(section => ({
      title: section.title || "解读",
      body: section.body || ""
    }))
    : localReading.summarySections;
  return {
    ...localReading,
    domain: aiReading.domain || localReading.domain,
    single,
    summarySections,
    source: "DeepSeek AI"
  };
}

function normalizeAiFollowUp(aiAnswer, localAnswer) {
  if (!Array.isArray(aiAnswer.answerSections) || !aiAnswer.answerSections.length) {
    throw new Error("DeepSeek 追问回答格式不完整");
  }
  return {
    intent: aiAnswer.intent || localAnswer.intent,
    answerSections: aiAnswer.answerSections.slice(0, 5).map(section => ({
      title: section.title || "解读",
      body: section.body || ""
    })),
    source: "DeepSeek AI"
  };
}

async function generateReading(question, cards) {
  const localReading = generateLocalReading(question, cards);
  if (staticEdition) return localReading;
  try {
    const aiReading = await callDeepSeek(buildReadingMessages(question, cards, localReading.parsed));
    return normalizeAiReading(aiReading, localReading);
  } catch (error) {
    return { ...localReading, aiError: friendlyApiError(error) };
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

async function generateFollowUpAnswer(originalQuestion, cards, followUpQuestion, history) {
  const localAnswer = answerFollowUp(originalQuestion, cards, followUpQuestion, history);
  if (staticEdition) return localAnswer;
  try {
    const aiAnswer = await callDeepSeek(buildFollowUpMessages(originalQuestion, cards, followUpQuestion, history, currentReading));
    return normalizeAiFollowUp(aiAnswer, localAnswer);
  } catch {
    return localAnswer;
  }
}

async function checkApiAvailability() {
  try {
    const controller = new AbortController();
    const response = await withTimeout(fetch("/api/deepseek", {
      method: "GET",
      signal: controller.signal
    }), 6000, controller);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "AI 服务未连接");
    if (data.configured === false) throw new Error("AI 服务未配置完成");
    return true;
  } catch (error) {
    if (!currentQuestion) {
      questionHint.textContent = friendlyApiError(error);
    }
    return false;
  }
}

function checkRuntimeEnvironment() {
  const isLocal = ["localhost", "127.0.0.1", ""].includes(location.hostname);
  const isSecure = location.protocol === "https:" || isLocal;
  if (location.protocol === "file:") {
    questionHint.textContent = "请使用网页链接打开 Fate Ring，直接打开 HTML 文件时 AI 和摄像头可能不可用。";
    return;
  }
  if (!isSecure) {
    questionHint.textContent = "当前不是 HTTPS 页面，浏览器可能会阻止摄像头手势识别。";
  }
  if (!staticEdition) checkApiAvailability();
}

function renderAnswerSections(sections) {
  return sections.map(section => `
    <div class="answer-section">
      <strong>${escapeHtml(section.title)}</strong>
      <p>${escapeHtml(section.body)}</p>
    </div>
  `).join("");
}

function renderFollowUpHistory() {
  if (!readingHistory.length) {
    followUpList.innerHTML = `<div class="followup-empty">你可以继续追问，例如“我下一步该怎么做？”或“这件事最大的风险是什么？”</div>`;
    return;
  }
  followUpList.innerHTML = readingHistory.map(item => `
    <article class="followup-message user">
      <div class="followup-speaker">你的追问</div>
      <p>${escapeHtml(item.question)}</p>
    </article>
    <article class="followup-message">
      <div class="followup-speaker">${escapeHtml(item.answer.source || "命运之轮")}</div>
      ${renderAnswerSections(item.answer.answerSections)}
    </article>
  `).join("");
  followUpList.scrollTop = followUpList.scrollHeight;
}

function renderReadingQuestion() {
  readingQuestion.classList.add("active");
  if (!currentReading) {
    readingQuestion.innerHTML = `<span class="question-label">原始问题 · 生成中</span>${escapeHtml(currentQuestion)}<span class="ai-badge">${staticEdition ? "本地牌义" : "DeepSeek"}</span>`;
    return;
  }
  readingQuestion.innerHTML = `<span class="question-label">原始问题 · ${escapeHtml(currentReading.domain)}</span>${escapeHtml(currentQuestion)}<span class="ai-badge${currentReading.aiError ? " warning" : ""}">${escapeHtml(currentReading.source || "DeepSeek AI")}</span>${currentReading.aiError ? `<span class="ai-badge warning">可重新生成</span>` : ""}`;
}

function renderSelectedReadingCards() {
  readingCards.innerHTML = "";
  selected.forEach((card, index) => {
    const role = activeSpread.positions[index];
    const cardEl = document.createElement("article");
    cardEl.className = "reading-card";
    cardEl.innerHTML = `
      <img src="${imagePath(card)}" alt="${card.cn}" style="transform:${card.reversed ? "rotate(180deg)" : "none"}">
      <div>
        <div class="reading-role">${role}</div>
        <div class="reading-name">${card.cn}</div>
        <div class="reading-en">${card.en}</div>
        <span class="badge">${card.reversed ? "逆位" : "正位"}</span>
      </div>
    `;
    readingCards.appendChild(cardEl);
  });
}

function renderReadingLoading() {
  currentReading = null;
  renderReadingQuestion();
  readingBlocks.innerHTML = "";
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
  readingBlocks.innerHTML = "";
  selected.forEach((card, index) => {
    const reading = currentReading.single[index];
    const block = document.createElement("article");
    block.className = "reading-block";
    block.innerHTML = `
      <h2>${escapeHtml(reading.title)}</h2>
      ${renderAnswerSections(reading.sections)}
    `;
    readingBlocks.appendChild(block);
  });
  summaryBlock.innerHTML = `
    <h2>整体解读</h2>
    ${renderAnswerSections(currentReading.summarySections)}
  `;
  renderFollowUpHistory();
}

async function loadCurrentReading() {
  renderReadingLoading();
  const session = readingSession;
  const result = await generateReading(currentQuestion, selected);
  if (session !== readingSession) return;
  currentReading = result;
  renderReadingResult();
}

async function showReading() {
  stopGestureMode();
  selectScreen.classList.remove("active");
  readingScreen.classList.add("active");
  renderSelectedReadingCards();
  await loadCurrentReading();
}

function resetReading() {
  readingSession += 1;
  window.clearTimeout(resultTimer);
  aiBusy = false;
  followUpForm.querySelector("[type=submit]").disabled = false;
  optionInputs.forEach(input => { input.value = ""; });
  selected = [];
  currentQuestion = "";
  questionDomain = "通用";
  readingHistory = [];
  currentReading = null;
  rotation = 0;
  velocity = 0;
  cancelGestureHold();
  selectScreen.classList.add("active");
  readingScreen.classList.remove("active");
  questionInput.value = "";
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
  ring.replaceChildren();
  ringElements = [];
  ringCards = [];
  focusedIndex = 0;
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    await document.documentElement.requestFullscreen();
  } else {
    await document.exitFullscreen();
  }
}

function drawParticlePlaceholder() {
  if (!particleCanvas.offsetWidth) return;
  const ctx = particleCanvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  particleCanvas.width = window.innerWidth * dpr;
  particleCanvas.height = window.innerHeight * dpr;
  particleCanvas.style.width = `${window.innerWidth}px`;
  particleCanvas.style.height = `${window.innerHeight}px`;
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  for (let i = 0; i < 86; i += 1) {
    const x = Math.random() * window.innerWidth;
    const y = Math.random() * window.innerHeight;
    const r = Math.random() * 1.7 + 0.4;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i % 3 === 0 ? "rgba(212,175,55,.52)" : "rgba(202,175,255,.22)";
    ctx.fill();
  }
}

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
  if (!gestureActive) return;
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

  if (gestureLastX !== null) {
    const dx = palmX - gestureLastX;
    const dt = Math.max(now - gestureLastAt, 16);
    if (Math.abs(dx) > 0.004 && !closedPose) {
      const delta = -dx * CONFIG.gestureSensitivity;
      rotation += delta;
      velocity = (delta * 16) / dt;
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
  if (document.hidden && gestureSession) stopGestureMode();
});
spreadSelect.addEventListener("change", configureSpread);
questionForm.addEventListener("input", updateQuestionGate);
questionForm.addEventListener("submit", event => {
  event.preventDefault();
  const question = spreadQuestion();
  if (question && !currentQuestion) beginQuestionReading(question);
});

followUpForm.addEventListener("submit", async event => {
  event.preventDefault();
  const followUpQuestion = followUpInput.value.trim();
  if (!followUpQuestion || !currentQuestion || !selected.length || aiBusy) return;
  rememberRecentQuestion(followUpQuestion);
  aiBusy = true;
  const session = readingSession;
  const submitBtn = followUpForm.querySelector("[type=submit]");
  submitBtn.disabled = true;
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
  submitBtn.disabled = false;
  renderFollowUpHistory();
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
  drawParticlePlaceholder();
  clearGestureOverlay();
});

configureSpread();
renderRecentQuestionOptions();
renderFollowUpHistory();
drawParticlePlaceholder();
clearGestureOverlay();
checkRuntimeEnvironment();
