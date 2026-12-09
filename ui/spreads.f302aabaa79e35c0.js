const SPREADS = {
  timeline: {
    label: "时间三牌", positions: ["过去", "现在", "未来"],
    title: "选择三张属于你的宿命之牌", resultTitle: "过去，现在，未来的命运回声",
    questions: [
      "回看最近的一次转折，我可以从中带走什么？",
      "这段关系里，我一直想说的那句话是什么？",
      "面对眼前的变化，我可以从哪一步开始？",
      "我曾经放下的哪个心愿，值得现在重新拾起？",
      "什么习惯曾经帮过我，如今却让我停在原地？",
      "我想走向的生活，和现在的选择有什么联系？",
      "最近的工作中，有哪个机会被我忽略了？",
      "下一次遇见相似的困境，我想怎样回应？"
    ]
  },
  daily: {
    label: "每日一牌", positions: ["今日指引"],
    title: "抽一张今日的指引之牌", resultTitle: "今日的指引",
    questions: [
      "今天我最想把精力留给哪件事？",
      "今天有什么小事值得我放慢脚步？",
      "今天我可以怎样让一个人感受到关心？",
      "此刻我需要给自己留出怎样的空间？",
      "今天我愿意尝试哪个小小的改变？",
      "今天有哪份善意值得我回应？",
      "如果今天只完成一件事，我想选什么？",
      "今天我可以放下哪个对自己的苛求？"
    ]
  },
  choice: {
    label: "两难抉择", positions: ["道路一", "道路二"],
    title: "选择两张看见不同的路", resultTitle: "两条路的启示",
    questions: [
      ["在熟悉的岗位继续深耕", "申请一个不同方向的岗位"],
      ["主动开启一次坦诚的对话", "留些时间整理自己的感受"],
      ["把这个想法独立做成小样", "找一位伙伴一起试做"],
      ["把周末留给独处和休息", "和很久没见的朋友相聚"],
      ["继续练习已经入门的技能", "试学一直好奇的新技能"],
      ["沿用熟悉的创作方法", "尝试一次陌生的创作方式"],
      ["今天先给出一个小方案", "多了解一天再提出建议"],
      ["把手头的计划做得更完整", "用现有版本征求反馈"]
    ]
  }
};

const questionBags = {};
function nextQuestionPrompt(mode, current) {
  const bag = questionBags[mode] ??= { remaining: [], last: null };
  const isCurrent = prompt => Array.isArray(prompt)
    ? prompt.every((value, i) => value === current[i]) : prompt === current;
  // A reader can type the last undrawn suggestion themselves, completing the round.
  if (bag.remaining.length === 1 && isCurrent(bag.remaining[0])) bag.remaining.length = 0;
  if (!bag.remaining.length) bag.remaining = [...SPREADS[mode].questions];
  const unseen = bag.remaining.filter(prompt => !isCurrent(prompt));
  const candidates = unseen.filter(prompt => prompt !== bag.last);
  const pool = candidates.length ? candidates : unseen;
  const picked = pool[Math.floor(Math.random() * pool.length)];
  bag.remaining.splice(bag.remaining.indexOf(picked), 1);
  bag.last = picked;
  return picked;
}

// Each entry pairs a traditional theme with one reflection a reader can act on.
const MAJOR_THEMES = {
  "maj-TheFool": ["出发", "给一个新想法留出一次小规模尝试。"],
  "maj-TheMagician": ["调动资源", "把手边的工具列出来，用现成的一件先开始。"],
  "maj-TheHighPriestess": ["倾听直觉", "留十分钟写下隐约感到、还没说出口的事。"],
  "maj-TheEmpress": ["滋养", "为一件已经萌芽的事补足时间或照料。"],
  "maj-TheEmperor": ["边界与秩序", "写清谁负责、何时完成以及哪些要求可以拒绝。"],
  "maj-TheHierophant": ["传承", "请一位做过类似事情的人讲讲经验。"],
  "maj-TheLovers": ["价值选择", "比较两个选项各自守住了哪项价值。"],
  "maj-TheChariot": ["方向与自制", "选定一个方向，把今天的力气用在同一步上。"],
  "maj-Strength": ["温和的力量", "在想要硬碰硬时，先尝试一次平静而坚定的表达。"],
  "maj-TheHermit": ["独处与求索", "暂时放下别人的意见，独自写下你的判断。"],
  "maj-WheelOfFortune": ["变化", "分清当前能调整的部分和暂时只能观察的部分。"],
  "maj-Justice": ["权衡", "把事实、推测和个人偏好分别写下来。"],
  "maj-TheHangedMan": ["换个角度", "从另一位当事人的位置重新描述这件事。"],
  "maj-Death": ["告别与更新", "给一件已经结束的事做收尾，腾出下一步的位置。"],
  "maj-Temperance": ["调和", "把一个过量的安排调低一点，给被忽略的事留出余地。"],
  "maj-TheDevil": ["依附与惯性", "找出一次出于惯性答应的事，试着换一种回应。"],
  "maj-TheTower": ["结构松动", "检查计划最依赖的假设，准备一个替代方案。"],
  "maj-TheStar": ["希望与复原", "给一件能恢复信心的小事留出时间。"],
  "maj-TheMoon": ["不确定", "列出尚未核实的消息，先确认其中一条。"],
  "maj-TheSun": ["坦诚与活力", "和一个可信的人分享已有进展，请他指出最清楚的部分。"],
  "maj-Judgement": ["回顾与回应", "回看一次旧决定，写下这次会调整的一个细节。"],
  "maj-TheWorld": ["完成与整合", "为已经走完的一段留下记录，再安排新起点。"]
};
const MINOR_THEMES = {
  wands: ["灵感", "选择方向", "远景", "阶段庆祝", "磨合", "获得认可", "守住立场", "迅速行动", "韧性", "负担", "探索", "热情", "自信", "带领"],
  cups: ["敞开心扉", "相互回应", "联结", "重新发现", "失落", "回忆", "愿望与想象", "离开", "满足", "归属", "好奇", "表达心意", "共情", "情绪平衡"],
  swords: ["清晰", "僵持", "伤痛", "休整", "冲突代价", "过渡", "策略", "自我限制", "忧虑", "终止", "求证", "直接沟通", "独立判断", "客观决断"],
  pentacles: ["实际机会", "分配精力", "协作", "持有", "寻求支持", "互助", "等待收获", "练习", "自足", "积累与传承", "务实学习", "稳定投入", "照料日常", "经营"]
};
const RANK_KEYS = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
const SUIT_REFLECTIONS = {
  wands: "选一件愿意亲手尝试的事，给这一步划定结束时间。",
  cups: "写下自己的真实感受，再想想你希望怎样表达它。",
  swords: "把观察到的事实与自己的解释分开写，挑一个疑点求证。",
  pentacles: "盘点可支配的时间、精力或预算，给这件事留出实际空间。"
};
function cardTheme(card) {
  if (MAJOR_THEMES[card.id]) return MAJOR_THEMES[card.id];
  const [suit, rank] = card.id.split("-");
  return [MINOR_THEMES[suit][RANK_KEYS.indexOf(rank)], SUIT_REFLECTIONS[suit]];
}
function localDateKey() {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-");
}
const DAILY_CARD_KEY = "fateRingDailyCard";
const DAILY_PAGE_NOTE = "今日牌暂存在这个标签页，关闭或刷新后无法回看。";
let pageDailyRecord = null;

function dailyCardFrom(record, deck, pageOnly = false) {
  if (!record || record.date !== localDateKey() || typeof record.reversed !== "boolean") return null;
  const card = deck.find(item => item.id === record.id);
  return card ? {card: {...card, reversed: record.reversed},
    question: typeof record.question === "string" ? record.question.slice(0,160) : "", pageOnly} : null;
}
function storedDailyCard(deck) {
  const raw = localStorage.getItem(DAILY_CARD_KEY);
  let record;
  try { record = JSON.parse(raw); } catch { return null; }
  return dailyCardFrom(record, deck);
}
function readDailyCard(deck) {
  try {
    const stored = storedDailyCard(deck);
    if (stored) return stored;
  } catch { /* Reads may be denied by the browser. */ }
  return dailyCardFrom(pageDailyRecord, deck, true);
}
// Older browsers can serialize confirmations in a same-origin read/write transaction.
// This store contains no questions or cards. The original localStorage record remains authoritative.
function claimInDailyTransaction(claim) {
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open("fateRingDailyCoordination", 1);
    let db, transaction, result, settled = false;
    const timer = setTimeout(() => finish(true), 1400);
    function finish(failed = false) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (failed && transaction && !result) {
        try { transaction.abort(); } catch { /* An aborted or finished transaction is already released. */ }
      }
      db?.close();
      if (result) resolve(result);
      else reject();
    }
    opening.onblocked = opening.onerror = () => finish(true);
    opening.onupgradeneeded = () => {
      if (settled) opening.transaction.abort();
      else opening.result.createObjectStore("draw");
    };
    opening.onsuccess = () => {
      db = opening.result;
      if (settled) { db.close(); return; }
      try {
        transaction = db.transaction("draw", "readwrite");
        transaction.objectStore("draw").get("daily").onsuccess = () => {
          if (!settled) result = claim();
        };
        transaction.oncomplete = () => finish();
        transaction.onabort = () => finish(true);
      } catch { finish(true); }
    };
  });
}
async function claimDailyCard(card, question, deck) {
  function claim() {
    const temporary = dailyCardFrom(pageDailyRecord, deck, true);
    try {
      const existing = storedDailyCard(deck) || temporary;
      if (existing) return {...existing, fresh: false};
      localStorage.setItem(DAILY_CARD_KEY, JSON.stringify({date: localDateKey(), id: card.id, reversed: card.reversed, question}));
      // Lockless browsers may observe a competing write here. Keep its complete reading.
      const saved = storedDailyCard(deck);
      if (saved) {
        pageDailyRecord = null;
        const fresh = saved.card.id === card.id && saved.card.reversed === card.reversed && saved.question === question;
        return {...saved, fresh};
      }
    } catch { /* Keep the reading in this page when the browser blocks reads or writes. */ }
    if (temporary) return {...temporary, fresh: false};
    pageDailyRecord = {date: localDateKey(), id: card.id, reversed: card.reversed, question};
    return {card, question, pageOnly: true, fresh: true};
  }
  try {
    if (navigator.locks?.request) return await navigator.locks.request(DAILY_CARD_KEY, claim);
  } catch { /* Try the transaction fallback when origin-wide locks are unavailable. */ }
  try { return await claimInDailyTransaction(claim); }
  catch { return claim(); } // Persistence may still work when both coordination APIs are denied.
}
function interpretSpread(spread, question, cards, parsed, options) {
  const single = cards.map((card, index) => {
    const role = spread.positions[index];
    const [theme, action] = cardTheme(card);
    const meaning = card.reversed
      ? `逆位的${card.cn}把「${theme}」放在需要回看的一面。哪里用力过多，或者一直没给它足够的空间？`
      : `正位的${card.cn}把「${theme}」放在眼前。留意现实中已经出现的一个例子。`;
    const roleQuestion = spread === SPREADS.choice
      ? `如果选择「${options[index]}」，「${theme}」会体现在你需要付出的什么代价，或可以获得的什么支持上？`
      : spread === SPREADS.daily
        ? `回到「${question}」，今天的哪件小事最容易让你留意到这个主题？`
        : [
          `回想「${question}」的起点，哪一段经历带有「${theme}」的影子？`,
          `看眼前的处境，「${theme}」提醒你先处理哪一件事？`,
          `沿着目前的方向继续走，什么信号会让你想起「${theme}」？`
        ][index];
    return { role, title: `${role} · ${card.cn}`, sections: [
      { title: theme, body: meaning }, { title: "放回你的问题里", body: roleQuestion }, { title: "可以试试", body: action }
    ] };
  });
  const themes = cards.map(card => cardTheme(card)[0]);
  const summary = spread === SPREADS.choice
    ? `把「${options[0]}」的${themes[0]}与「${options[1]}」的${themes[1]}放在一起看。分别写下你最看重的收获和最难接受的代价，先验证其中一项。`
    : spread === SPREADS.daily
      ? `今天带走「${themes[0]}」。睡前记下一次它出现的时刻，以及你当时怎么回应。`
      : `这次牌阵依次呈现「${themes[0]}」「${themes[1]}」和「${themes[2]}」。从过去找一个具体例子，用现在这张牌挑一个小动作，再留意未来位置提示的变化。`;
  return { domain: parsed.domain, parsed, single, summarySections: [{ title: spread.label, body: summary }], source: "本地牌义" };
}
