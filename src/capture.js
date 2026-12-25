// Keep sensitive inputs out of both the render tree and the exported pixels.
const privateNodes =
  "input,select,textarea,[contenteditable],[data-private],[data-buglens-private]";
const unsupported = "iframe,object,embed,video,canvas,svg foreignObject";
const skip =
  'script,noscript,template,base,meta,link:not([rel="stylesheet"]),[data-buglens-ignore]';
function copyTree(node, doc, stats) {
  if (node.nodeType === 3) return doc.createTextNode(node.data);
  if (node.nodeType !== 1 || node.matches(skip)) return null;
  const hidden = node.matches(privateNodes);
  if (
    hidden ||
    node.matches(unsupported) ||
    node.shadowRoot ||
    node.localName.includes("-")
  ) {
    const rect = node.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const box = doc.createElement("div");
    const css = getComputedStyle(node);
    Object.assign(box.style, {
      display: css.display === "inline" ? "inline-block" : css.display,
      width: rect.width + "px",
      height: rect.height + "px",
      maxWidth: "100%",
      boxSizing: "border-box",
      margin: css.margin,
      position: css.position,
      top: css.top,
      left: css.left,
      borderRadius: "5px",
      background: hidden ? "#182132" : "#cdd4de",
    });
    if (hidden) stats.masked++;
    else stats.omitted++;
    return box;
  }
  const el = doc.importNode(node, false);
  for (const attr of Array.from(el.attributes)) {
    if (/^on/i.test(attr.name) || ["nonce", "autofocus"].includes(attr.name))
      el.removeAttribute(attr.name);
  }
  if (node.localName === "img") {
    el.loading = "eager";
    el.removeAttribute("srcset");
    el.src = node.currentSrc || node.src;
    stats.images.push(el);
  }
  if (node.scrollTop || node.scrollLeft)
    stats.scrolls.push([el, node.scrollLeft, node.scrollTop]);
  for (const child of node.childNodes) {
    const copy = copyTree(child, doc, stats);
    if (copy) el.append(copy);
  }
  return el;
}

export async function capture(base) {
  const { default: render } = await import(new URL("renderer.js", base).href);
  const width = innerWidth,
    height = innerHeight,
    x = scrollX,
    y = scrollY;
  const stats = { masked: 0, omitted: 0, images: [], scrolls: [] };
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.setAttribute("aria-hidden", "true");
  frame.setAttribute("data-buglens-ignore", "");
  frame.style.cssText =
    "position:fixed!important;left:-99999px!important;top:0!important;border:none!important;width:" +
    width +
    "px!important;height:" +
    height +
    "px!important;pointer-events:none!important;";
  document.body.append(frame);
  try {
    const doc = frame.contentDocument;
    const clean = copyTree(document.documentElement, doc, stats);
    const root = clean.querySelector("head");
    const baseTag = doc.createElement("base");
    baseTag.href = document.baseURI;
    root.prepend(baseTag);
    const css = doc.createElement("style");
    css.textContent =
      "*{animation:none!important;transition:none!important;scroll-behavior:auto!important}";
    root.append(css);
    const styles = Array.from(
      root.querySelectorAll("link"),
      (link) =>
        new Promise((resolve, reject) => {
          link.onload = resolve;
          link.onerror = () => reject(new Error("Page stylesheet unavailable"));
        }),
    );
    doc.replaceChild(clean, doc.documentElement);
    await Promise.race([
      Promise.all(styles),
      new Promise((_, reject) =>
        setTimeout(() => reject(Error("Styles timed out")), 6000),
      ),
    ]);
    await Promise.race([
      Promise.allSettled([
        doc.fonts.ready,
        ...stats.images.map((im) => im.decode()),
      ]),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]);
    for (const [el, left, top] of stats.scrolls) el.scrollTo(left, top);
    frame.contentWindow.scrollTo(x, y);
    const bitmap = await render(clean, {
      width,
      height,
      x,
      y,
      scrollX: x,
      scrollY: y,
      windowWidth: width,
      windowHeight: height,
      scale: Math.min(
        2,
        devicePixelRatio,
        Math.sqrt(8000000 / (width * height)),
      ),
      logging: false,
      useCORS: true,
      allowTaint: false,
      imageTimeout: 4500,
      backgroundColor: "#fff",
    });
    // Redirected images can taint even an initially same-origin canvas.
    // Fail before opening an editor that cannot export the result.
    bitmap.getContext("2d").getImageData(0, 0, 1, 1);
    return {
      bitmap,
      masked: stats.masked,
      omitted: stats.omitted,
      width,
      height,
    };
  } finally {
    frame.remove();
  }
}
