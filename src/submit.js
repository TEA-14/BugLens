// Capture error categories and line numbers only when the site enables diagnostics.
export function reporting(root, script, canvas, dialog) {
  const project = script.dataset.projectId;
  if (!project) return () => {};
  const base = new URL(script.src).origin;
  const demo = script.hasAttribute("data-demo") && base === location.origin;
  const errors = [];
  if (script.dataset.diagnostics === "true") {
    window.addEventListener("error", (e) => {
      if (!e.error) return;
      const kind = [
        "TypeError",
        "SyntaxError",
        "ReferenceError",
        "RangeError",
      ].includes(e.error.name)
        ? e.error.name
        : "Error";
      errors.push(kind + " at line " + Number(e.lineno));
      if (errors.length > 5) errors.shift();
    });
  }
  const $ = (s) => root.querySelector(s);
  const next = document.createElement("button");
  next.id = "report";
  next.textContent = "Report bug";
  $("footer").append(next);
  const form = document.createElement("form");
  form.id = "submit";
  form.hidden = true;
  form.innerHTML =
    '<h2>Report a bug</h2><label>Title<input name="title" required maxlength="120" placeholder="What went wrong?"></label><label>Description<textarea name="description" maxlength="2000" rows="3" placeholder="Steps to reproduce…"></textarea></label><small></small><label id="diagnostics"><input type="checkbox" name="share"> Include recent error types and line numbers</label><p role="alert"></p><div><button type="button">Back</button><button type="submit">Send report</button></div>';
  dialog.append(form);
  const submit = form.querySelector("[type=submit]");
  const back = form.querySelector("[type=button]");
  let id;
  const platform = () => {
    const ua = navigator.userAgent;
    const browser = /Edg\//.test(ua)
      ? "Edge"
      : /Firefox/.test(ua)
        ? "Firefox"
        : /Chrome/.test(ua)
          ? "Chrome"
          : /Safari/.test(ua)
            ? "Safari"
            : "Other";
    const os = /Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Mac/.test(ua)
            ? "macOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Other";
    return browser + " · " + os + " · " + innerWidth + " × " + innerHeight;
  };
  let device, path;
  const toggle = (enabled) => {
    form.hidden = !enabled;
    dialog.classList.toggle("review", enabled);
  };
  next.onclick = () => {
    if (next.disabled) return;
    id ??= crypto.randomUUID();
    path = location.pathname.slice(0, 512);
    device = platform();
    form.querySelector("small").textContent =
      "Sends the image, " +
      path +
      " and " +
      device +
      ". Check for private information.";
    $("#diagnostics").hidden = !errors.length;
    toggle(true);
    form.elements.namedItem("title").focus();
  };
  back.onclick = () => toggle(false);
  dialog.addEventListener("close", () => {
    form.reset();
    toggle(false);
    id = null;
    form.querySelector("p").textContent = "";
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (submit.disabled) return;
    const data = new FormData(form);
    const title = String(data.get("title")).trim();
    const message = form.querySelector("p");
    if (!title) {
      message.textContent = "Add a title.";
      return;
    }
    const payload = {
      id,
      title,
      description: data.get("description"),
      path,
      device,
      errors: data.get("share") ? errors.join("\n") : "",
      image: canvas.toDataURL().split(",")[1],
    };
    if (payload.image.length > 5592408) {
      message.textContent = "Image exceeds 4 MB. Try a smaller window.";
      return;
    }
    submit.disabled = back.disabled = true;
    try {
      if (
        demo &&
        project === "preview" &&
        document.documentElement.hasAttribute("data-static")
      ) {
        const rows = JSON.parse(sessionStorage.getItem("bl-records") || "[]");
        if (rows.length >= 10)
          throw Error("Demo is full. End this demo to reset.");
        try {
          sessionStorage.setItem(
            "bl-records",
            JSON.stringify([
              {
                ...payload,
                created: Date.now(),
                delivery: "None",
                status: "Open",
              },
              ...rows.filter((r) => r.id !== id),
            ]),
          );
        } catch {
          throw Error("Browser storage is full. End this demo to reset.");
        }
        location.assign("./#inbox");
        return;
      }
      const response = await fetch(
        base + "/api/collect/" + encodeURIComponent(project),
        {
          method: "POST",
          credentials: demo ? "same-origin" : "omit",
          headers: {
            "Content-Type": "application/json",
            ...(demo ? { "X-BugLens": "1" } : {}),
          },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(20000),
        },
      );
      if (!response.ok)
        throw new Error(
          {
            403: "This site is not allowed.",
            409: "Report limit reached.",
            429: "Too many reports. Retry shortly.",
          }[response.status] ||
            "Could not save. Check the project and try again.",
        );
      dialog.close();
      if (demo) location.assign("./#inbox");
      else {
        $("#error").textContent = "Report sent. Thank you!";
        $("#error").hidden = false;
        setTimeout(() => ($("#error").hidden = true), 4000);
      }
    } catch (err) {
      message.textContent = err.message;
    } finally {
      submit.disabled = back.disabled = false;
    }
  };
  return (busy) => {
    next.disabled = busy;
  };
}
