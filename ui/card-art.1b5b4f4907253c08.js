// The slot, flight, result and gallery share decoded editions of the selected print.
const cardArt = (() => {
  const editions = new WeakMap();

  function decode(src) {
    const image = new Image();
    image.decoding = "async";
    image.src = src;
    return image.decode().then(() => image);
  }

  function edition(card) {
    if (editions.has(card)) return editions.get(card);
    const seat = ringCards.indexOf(card);
    const ringImage = ringElements[seat]?.el.querySelector(".card-front img");
    const ready = ringImage?.complete && ringImage.naturalWidth ? ringImage : null;
    const state = { image: ready, quality: ready ? "preview" : "pending", listeners: new Set(), done: false };
    editions.set(card, state);
    let previewStarted = Boolean(ready);
    let previewFailed = false;
    let fullFailed = false;

    function show(image, quality, done) {
      if (state.done) return;
      Object.assign(state, {image, quality, done});
      for (const listener of state.listeners) listener(state);
      if (done) state.listeners.clear();
    }
    function preview() {
      if (previewStarted || state.done) return;
      previewStarted = true;
      // A ring request may already be in flight. Follow that same print.
      const fromRing = ringImage?.src && (!ringImage.complete || ringImage.naturalWidth);
      if (fromRing) ringImage.loading = "eager";
      const loadPreview = () => decode(`./assets/web/ring/${card.id}.webp`);
      const image = fromRing ? ringImage.decode().then(() => ringImage, loadPreview) : loadPreview();
      image.then(
        image => show(image, "preview", fullFailed),
        () => {
          previewFailed = true;
          if (fullFailed) show(null, "missing", true);
        }
      );
    }
    // A fast full print needs no extra mobile rendition. A slow print can
    // follow the lighter one without blocking the selection or result page.
    const timer = ready ? 0 : setTimeout(preview, 110);
    decode(imagePath(card)).then(
      image => { clearTimeout(timer); show(image, "full", true); },
      () => {
        clearTimeout(timer);
        fullFailed = true;
        if (state.image) show(state.image, "preview", true);
        else if (previewFailed) show(null, "missing", true);
        else preview();
      }
    );
    return state;
  }

  function bind(card, surface, image = surface.querySelector("img")) {
    const state = edition(card);
    const orientation = card.reversed ? "逆位" : "正位";
    function paint({ image: decoded, quality }) {
      surface.dataset.artQuality = quality;
      surface.dataset.printLabel = card.cn + "\n" + orientation;
      surface.dataset.printStatus = quality === "missing" ? "图像暂缺" : "牌面载入中";
      if (image) {
        image.style.visibility = decoded ? "" : "hidden";
        if (decoded && image.src !== decoded.src) image.src = decoded.src;
      } else if (decoded) {
        surface.style.backgroundImage = `url("${decoded.src}")`;
        surface.style.transform = card.reversed ? "rotate(180deg)" : "";
      }
    }
    paint(state);
    if (!state.done) state.listeners.add(paint);
  }
  return { bind };
})();
