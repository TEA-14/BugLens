import { capture } from "./capture.js";
import { paint } from "./draw.js";
import css from "./widget.css";
import { reporting } from "./submit.js";
const script = document.currentScript;
const base = script.src;
if (!document.querySelector("[data-buglens-widget]")) mount();
function mount() {
  const host = document.createElement("div");
  host.setAttribute("data-buglens-widget", "");
  host.setAttribute("data-buglens-ignore", "");
  const root = host.attachShadow({ mode: "open" });
  const paths = {
    Text: "M4 7V4H20V7 M12 4V20 M8 20H16",
    Box: "M3 4H21V20H3Z",
    Arrow: "M4 20L20 4M7 4H20V17",
    Pen: "M4 15L16 3L21 8L9 20L3 21Z M13 6L18 11",
    Hide: "M3 6H21V18H3ZM4 9H20M4 11H20M4 13H20M4 15H20",
    Undo: "M9 5L3 11L9 17M3 11H14Q21 11 21 19",
    Close: "M6 6L18 18M18 6L6 18",
    Download: "M12 3V16M6 10L12 16L18 10M4 17V21H20V17",
    Capture:
      "M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15 M8 12A4 4 0 1 0 16 12A4 4 0 1 0 8 12",
  };
  const icon = (name) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
    paths[name] +
    '"/></svg>';
  const tools = ["Box", "Arrow", "Pen", "Text", "Hide"];
  const colors = { Coral: "#ff493b", Blue: "#3568ff", Yellow: "#ffc329" };
  root.innerHTML = `<style>${css}</style>
    <button id="capture">${icon("Capture")}<span>Capture feedback</span></button>
    <div id="error" role="alert" hidden></div>
    <dialog aria-label="Screenshot editor">
      <header><b>BugLens</b><span id="meta"></span><button id="close" aria-label="Close editor">${icon("Close")}</button></header>
      <nav aria-label="Drawing tools">
      ${tools.map((t) => '<button data-tool="' + t + '">' + icon(t) + t + "</button>").join("")}
      <i></i>${Object.entries(colors)
        .map(
          ([name, col]) =>
            '<button data-color="' +
            col +
            '" aria-label="' +
            name +
            '" style="--ink:' +
            col +
            '"></button>',
        )
        .join("")}
      <i></i><button id="undo">${icon("Undo")}Undo</button><button id="clear">Clear</button></nav>
      <div id="caption" hidden><input id="label" maxlength="90" aria-label="Label text" placeholder="Type a note, then tap the image to place it"></div><main><canvas aria-label="Drag on the screenshot to annotate it"></canvas></main>
      <footer><span id="note" role="status"></span><button id="save">${icon("Download")}Save PNG</button></footer>
    </dialog>`;
  document.body.append(host);
  const $ = (s) => root.querySelector(s);
  const dialog = $("dialog"),
    canvas = $("canvas"),
    trigger = $("#capture");
  const updateReport = reporting(root, script, canvas, dialog);
  let baseImage,
    marks = [],
    draft,
    tool = "Box",
    color = colors.Coral;
  function refresh() {
    for (const b of root.querySelectorAll("[data-tool],[data-color]")) {
      b.setAttribute(
        "aria-pressed",
        String(b.dataset.tool === tool || b.dataset.color === color),
      );
    }
    $("#undo").disabled = $("#clear").disabled = !marks.length;
    $("#save").disabled = !!draft;
    updateReport(!!draft);
    $("#caption").hidden = tool !== "Text";
    if (baseImage) paint(canvas, baseImage, draft ? [...marks, draft] : marks);
  }
  trigger.onclick = async () => {
    if (trigger.disabled || dialog.open) return;
    trigger.disabled = true;
    $("#error").hidden = true;
    trigger.querySelector("span").textContent = "Capturing…";
    try {
      const { bitmap, width, height, masked, omitted } = await capture(base);
      baseImage = bitmap;
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      $("#meta").textContent =
        width +
        " × " +
        height +
        "  /  " +
        masked +
        " masked  /  " +
        omitted +
        " omitted";
      $("#note").textContent =
        "Drag to mark the image. Use Hide for private details. Check before saving.";
      refresh();
      dialog.showModal();
    } catch (e) {
      console.warn("BugLens capture failed", e.name);
      $("#error").textContent =
        "Capture failed. Check page styles and script permissions, then try again.";
      $("#error").hidden = false;
      setTimeout(() => ($("#error").hidden = true), 6500);
    } finally {
      trigger.disabled = false;
      trigger.querySelector("span").textContent = "Capture feedback";
    }
  };
  $("#close").onclick = () => dialog.close();
  dialog.onclose = () => {
    $("#label").value = "";
    baseImage = null;
    draft = null;
    marks = [];
    canvas.width = canvas.height = 1;
    tool = "Box";
    color = colors.Coral;
    trigger.focus({ preventScroll: true });
  };
  for (const el of root.querySelectorAll("[data-tool],[data-color]"))
    el.onclick = () => {
      if (el.dataset.tool) tool = el.dataset.tool;
      else color = el.dataset.color;
      refresh();
      if (el.dataset.tool === "Text") $("#label").focus();
    };
  $("#undo").onclick = () => {
    marks.pop();
    refresh();
  };
  $("#clear").onclick = () => {
    marks = [];
    refresh();
  };
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * canvas.width) / r.width,
      ((e.clientY - r.top) * canvas.height) / r.height,
    ];
  }
  canvas.onpointerdown = (e) => {
    if (dialog.classList.contains("review") || e.button !== 0 || draft) return;
    if (tool === "Text") {
      const text = $("#label").value.trim();
      if (!text) {
        $("#label").focus();
        return;
      }
      marks.push({ tool, text, color, points: [point(e)] });
      $("#label").value = "";
      refresh();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    draft = { tool, color, points: [point(e)], pointer: e.pointerId };
    refresh();
  };
  let pending = false;
  function requestPaint() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      refresh();
    });
  }
  canvas.onpointermove = (e) => {
    if (draft?.pointer !== e.pointerId) return;
    if (draft.tool !== "Pen") draft.points.length = 1;
    draft.points.push(point(e));
    requestPaint();
  };
  canvas.onpointerup = (e) => {
    if (draft?.pointer !== e.pointerId) return;
    draft.points.push(point(e));
    marks.push(draft);
    draft = null;
    refresh();
  };
  canvas.onpointercancel = (e) => {
    if (draft?.pointer === e.pointerId) {
      draft = null;
      refresh();
    }
  };
  dialog.onkeydown = (e) => {
    if (e.target === $("#label") || dialog.classList.contains("review")) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      $("#undo").click();
    }
  };
  $("#save").onclick = () => {
    canvas.toBlob((blob) => {
      if (!blob) {
        $("#note").textContent = "Could not export this image.";
        return;
      }
      const a = document.createElement("a");
      a.download = "buglens-" + Date.now() + ".png";
      a.href = URL.createObjectURL(blob);
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }, "image/png");
  };
}
