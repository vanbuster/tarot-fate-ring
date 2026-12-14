// A native close retains its fading top layer on engines with discrete overlay
// transitions. Elsewhere, keep the sheet modal until the short exit completes.
function closeToolDialog(dialog) {
  if (CSS.supports("overlay", "auto") || reducedControls.matches || !dialog.animate) {
    dialog.close();
    return;
  }
  if (dialog.classList.contains("sheet-closing")) return;
  const { opacity, transform } = getComputedStyle(dialog);
  dialog.classList.add("sheet-closing");
  dialog.inert = true;
  const exit = dialog.animate([{ opacity, transform }, { opacity: 0, transform: "translateY(12px) scale(.975)" }],
    { id: "sheet-exit", duration: 150, easing: "ease-in" });
  exit.onfinish = () => { dialog.close(); dialog.inert = false; dialog.classList.remove("sheet-closing"); };
}
function openToolDialog(dialog) {
  if (dialog.classList.contains("sheet-closing")) {
    dialog.getAnimations().find(animation => animation.id === "sheet-exit")?.cancel();
    dialog.inert = false;
    dialog.classList.remove("sheet-closing");
    if (!dialog.contains(document.activeElement)) dialog.querySelector("button")?.focus({preventScroll: true});
  }
  if (!dialog.open) dialog.showModal();
}

const restoreDailyJournal = (() => {
  const dialog = document.querySelector("#readingToolsDialog");
  const content = document.querySelector("#readingToolsContent");
  const storageKey = "fateRingJournal.v1";
  let journalDeck = null;
  let journalId = "";

  function open(title, markup) {
    const heading = document.querySelector("#readingToolsTitle");
    const wasOpen = dialog.open;
    heading.textContent = title;
    content.innerHTML = markup;
    openToolDialog(dialog);
    dialog.scrollTop = 0;
    if (wasOpen) heading.focus({ preventScroll: true });
  }
  function close() {
    if (dialog.classList.contains("art-open")) revealMotion.closeArt(dialog);
    else closeToolDialog(dialog);
  }
  document.querySelector("#closeReadingTools").onclick = close;
  dialog.addEventListener("cancel", event => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("close", () => { if (!dialog.open) revealMotion.clearArt(dialog); });

  document.querySelector("#physicalDeck").onclick = () => {
    const question = spreadQuestion();
    if (!question) {
      updateQuestionGate(true);
      return;
    }
    if (activeSpread === SPREADS.daily && readDailyCard(TAROT_DECK)) {
      beginQuestionReading(question);
      return;
    }
    const cards = TAROT_DECK.map(c => `<option value="${c.id}">${c.cn} · ${c.en}</option>`).join("");
    open("录入实体牌", `<form id="physicalForm">
      ${activeSpread.positions.map(role => `<fieldset><legend>${escapeHtml(role)}</legend>
        <label>牌名<select name="card" required><option value="">选择牌面</option>${cards}</select></label>
        <label>方向<select name="orientation"><option>正位</option><option>逆位</option></select></label>
      </fieldset>`).join("")}
      <p role="status" class="tool-status"></p><button class="tool-primary">解读这副牌</button></form>`);
    content.querySelector("form").onsubmit = event => {
      event.preventDefault();
      const form = new FormData(event.target);
      const ids = form.getAll("card");
      if (new Set(ids).size !== ids.length) {
        content.querySelector("[role=status]").textContent = "同一副实体牌中，每张牌只能使用一次。";
        return;
      }
      const orientations = form.getAll("orientation");
      const picked = ids.map((id, index) => ({...TAROT_DECK.find(c => c.id === id), reversed: orientations[index] === "逆位"}));
      const submittedForm = event.target;
      submittedForm.querySelector(".tool-primary").disabled = true;
      // WebKit can keep the closing sheet modal for its exit animation.
      dialog.addEventListener("close", () => {
        if (!dialog.open && content.contains(submittedForm)) beginQuestionReading(question, picked);
      }, { once: true });
      closeToolDialog(dialog);
    };
  };

  readingCards.addEventListener("click", event => {
    const button = event.target.closest(".art-preview");
    if (!button) return;
    const card = selected[Number(button.dataset.cardIndex)];
    const [theme, reflection] = cardTheme(card);
    const thumb = button.querySelector("img");
    const aspect = thumb.naturalWidth && thumb.naturalHeight ? thumb.naturalWidth / thumb.naturalHeight : 0.60;
    const rotation = card.reversed ? 180 : 0;
    open(card.cn, `<figure class="art-plate">
      <div class="art-film" style="--plate-aspect:${aspect}">
        <span class="art-underprint" aria-hidden="true"></span>
        <img src="./back/${card.id}.jpg" alt="${card.cn}原画" style="opacity:0;transform:rotate(${rotation}deg)">
      </div>
      <figcaption><strong>${card.en} · ${card.reversed ? "逆位" : "正位"} · ${theme}</strong>
        <p>${reflection}</p></figcaption></figure>`);
    const caption = content.querySelector("figcaption");
    const underprint = content.querySelector(".art-underprint");
    cardArt.bind(card, underprint, null);
    const scan = content.querySelector(".art-film img");
    scan.addEventListener("load", () => {
      scan.style.opacity = "";
      scan.parentElement.style.setProperty("--plate-aspect", scan.naturalWidth / scan.naturalHeight);
    }, { once: true });
    scan.addEventListener("error", () => {
      scan.hidden = true;
      const status = document.createElement("small");
      status.setAttribute("role", "status");
      status.textContent = "高清原画暂时无法加载。";
      caption.append(status);
    }, { once: true });
    revealMotion.openArt(dialog, button);
  });

  function entries() {
    const list = JSON.parse(localStorage.getItem(storageKey) || "[]");
    if (!Array.isArray(list)) throw new Error("Invalid journal");
    return list;
  }
  function cardLabels() {
    return selected.map((card, i) => `${activeSpread.positions[i]} · ${card.cn}（${card.reversed ? "逆位" : "正位"}）`);
  }
  function dailyEntry() {
    const card = cardLabels()[0];
    const today = new Date().toDateString();
    const matches = entries().filter(item => new Date(item.date).toDateString() === today &&
      item.spread === SPREADS.daily.label && item.question === currentQuestion && item.cards?.[0] === card);
    // Earlier versions could save an empty duplicate when reopening. Keep the annotated copy.
    return matches.find(item => item.note || item.followUps?.length || (item.source === "本地牌义" && item.sections?.length > 2)) || matches[0];
  }
  function followUpSections(history) {
    return history.map(item => ({title: item.question, body: item.answer.answerSections.map(s => s.body).join("\n")}));
  }
  function mergeDailyHistory(saved, incoming) {
    const unmatched = saved.map(turn => JSON.stringify([turn.question, turn.answer.answerSections]));
    const additions = incoming.filter(turn => {
      const index = unmatched.indexOf(JSON.stringify([turn.question, turn.answer.answerSections]));
      if (index === -1) return true;
      unmatched.splice(index, 1);
      return false;
    });
    return [...saved, ...additions];
  }
  function createEntry() {
    // Switching models refreshes the answer, but this is still the same draw.
    if (journalDeck !== selected) {
      journalId = activeSpread === SPREADS.daily ? (dailyEntry()?.id || `daily-${localDateKey()}-${selected[0].id}`) : crypto.randomUUID();
      journalDeck = selected;
    }
    const previous = entries().find(item => item.id === journalId);
    const daily = activeSpread === SPREADS.daily;
    const history = readingHistory.map(({question, answer}) => ({
      question, answer: {source: answer.source, answerSections: answer.answerSections}
    }));
    const base = [...currentReading.single.map(card => ({title:card.title, body:card.sections.map(s => s.body).join("\n")})),
      ...currentReading.summarySections];
    // Legacy AI journals cannot reliably distinguish model-written summary headings from user questions.
    const legacyAI = daily && previous && (previous.legacyAI || (!previous.followUps && previous.source !== "本地牌义"));
    const keepReading = legacyAI || (daily && previous?.source === "DeepSeek AI" && currentReading.source === "本地牌义");
    return {
      id: journalId, date: previous?.date || new Date().toISOString(), spread: activeSpread.label,
      question: currentQuestion, source: keepReading ? previous.source : currentReading.source, note: previous?.note || "",
      cards: cardLabels(),
      sections: keepReading ? previous.sections : daily ? base : [...base, ...followUpSections(history)],
      ...(daily && {followUps: history}), ...(legacyAI && {legacyAI: true})
    };
  }
  function editEntry(entry, fromList = false) {
    open(entry.spread, `<h3>${escapeHtml(entry.question)}</h3>
      <p class="journal-cards">${entry.cards.map(escapeHtml).join(" / ")}</p>
      <small>${escapeHtml(entry.source)} · ${new Date(entry.date).toLocaleDateString()}</small>
      ${[...entry.sections, ...followUpSections(entry.followUps || [])].map(s => `<details><summary>${escapeHtml(s.title)}</summary><p>${escapeHtml(s.body)}</p></details>`).join("")}
      <label class="note-field">我的观察<textarea maxlength="2000" placeholder="记下一件后来发生的事，或这次想试的行动"></textarea></label>
      <div class="journal-actions"><button type="button" class="tool-primary" id="commitJournal">保存到此浏览器</button>
      ${fromList ? '<button type="button" id="backToJournal">返回列表</button>' : ""}</div><p class="tool-status" role="status"></p>`);
    const note = content.querySelector("textarea");
    note.value = entry.note;
    if (fromList) {
      const back = content.querySelector("#backToJournal");
      note.addEventListener("input", () => {
        back.textContent = note.value === entry.note ? "返回列表" : "放弃修改并返回";
      });
      back.onclick = () => showJournal(entry.id);
    }
    content.querySelector("#commitJournal").onclick = async event => {
      const submit = event.currentTarget;
      submit.disabled = true;
      const save = () => {
        const list = entries();
        const idx = list.findIndex(item => item.id === entry.id);
        const latest = list[idx];
        const saved = {...entry, note: latest && note.value === entry.note ? latest.note : note.value.trim()};
        if (latest?.followUps && entry.followUps) saved.followUps = mergeDailyHistory(latest.followUps, entry.followUps);
        if (idx === -1) list.unshift(saved);
        else list[idx] = saved;
        localStorage.setItem(storageKey, JSON.stringify(list));
      };
      try {
        if (navigator.locks) await navigator.locks.request(storageKey, save);
        else save();
        if (dialog.open && content.contains(note)) showJournal(entry.id, true);
      } catch {
        submit.disabled = false;
        if (content.contains(note)) content.querySelector("[role=status]").textContent = "此浏览器无法写入手记，请保留你的笔记。";
      }
    };
  }
  function showJournal(focusId, justSaved = false) {
    try {
      const list = entries();
      open("牌局手记", list.length ? (justSaved ? '<p class="tool-status" role="status">已保存到此浏览器。</p>' : "") + list.map((e,i) => `<button class="journal-entry" data-entry="${i}">
        <strong>${escapeHtml(e.question)}</strong><small>${escapeHtml(e.spread)} · ${new Date(e.date).toLocaleDateString()}</small></button>`).join("")
        : "<p>还没有手记。抽牌后点「记下这次牌局」，可以保存解读和自己的观察。</p>");
      content.querySelectorAll("[data-entry]").forEach(button => {
        const entry = list[Number(button.dataset.entry)];
        button.onclick = () => editEntry(entry, true);
        if (entry.id === focusId) button.focus();
      });
    } catch { open("牌局手记", "<p>暂时无法读取此浏览器的手记。</p>"); }
  }
  document.querySelector("#openJournal").onclick = () => showJournal();
  document.querySelector("#saveJournal").onclick = () => {
    if (!currentReading || aiBusy) {
      open("牌局手记", "<p>解读完成后可以保存这次牌局。</p>");
      return;
    }
    try { editEntry(createEntry()); }
    catch { open("牌局手记", "<p>此浏览器暂时无法使用本地手记。</p>"); }
  };
  return () => {
    try {
      const entry = dailyEntry();
      if (!entry) return;
      journalId = entry.id;
      journalDeck = selected;
      if (Array.isArray(entry.followUps)) readingHistory = entry.followUps;
      else if (entry.source === "本地牌义" && entry.sections?.[1]?.title === SPREADS.daily.label) {
        readingHistory = entry.sections.slice(2).map(section => ({
          question: section.title, answer: {source: entry.source, answerSections: [{title: "手记中的回答", body: section.body}]}
        }));
      }
    } catch { /* A blocked journal cannot prevent the daily card from reopening. */ }
  };
})();
