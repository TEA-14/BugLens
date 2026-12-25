# BugLens | Screenshot and annotation lab

Run `npm ci` on a new checkout, then `npm run lab` from this folder using Node.js 22 or later. The local server builds the widget and binds three ports to 127.0.0.1. Stop a foreground server with Ctrl+C. With the server already running, use `npm run build` after editing src and reload the page.

## Try it

| Site | Experiment |
| --- | --- |
| [Fieldfolk](http://127.0.0.1:4180/) | Add an item. Scroll back to the top, capture the page and draw a box around the updated bag count. |
| [Orbit](http://127.0.0.1:4181/) | Switch from 7 to 30 days. Capture the chart, select Text, type a note and click to place it. |
| [Forma](http://127.0.0.1:4182/) | Enter fictional details. Check that controls and the marked block are dark. Scroll to the bottom, capture again and look for the grey frame placeholder. |

Choose **Capture feedback**. Drag a box, arrow, pen stroke or opaque Hide rectangle. Use Undo or Ctrl+Z to go back one action. Clear removes all manual marks, including manual redactions. The initial masks remain. Inspect the preview before saving. Save PNG produces a flat image. Escape closes the editor and discards the current work.

## Add it to another local site you control

Keep the lab running and put this before the closing body tag on a local test page. Use synthetic data.

```html
<script defer src="http://127.0.0.1:4180/widget.js"></script>
```

For sensitive text outside form fields, mark its entire container with `data-buglens-private`. Use `data-buglens-ignore` only to remove something from the layout completely. A password that is also printed as normal page text needs its own private container.

```html
<div data-buglens-private>Internal customer notes</div>
```

To host the widget locally on your own origin, copy both public/widget.js and public/renderer.js into the same directory, then change the script URL. The script reads its own URL to locate the renderer. HTTPS pages and strict Content Security Policies can block localhost resources or the temporary frame. Use approved same-origin assets where necessary. Never weaken a production policy for the prototype.

## Follow the implementation

1. **[src/widget.js](src/widget.js)** mounts a single button. The Shadow DOM separates the editor's styles from the host page. The dialog enters the browser's top layer. No React runtime is needed. Open DevTools Network, reload, then click Capture to see the renderer load on demand.
2. **[src/capture.js](src/capture.js)** records the viewport size and scroll offset. The recursive copyTree function handles sensitive elements before copying their children. It substitutes rectangles for inputs, textareas, selects, editable content and private containers. A separate, off-screen iframe holds the copy with scripts disabled. After the styles settle, html2canvas draws the visible area into a bitmap. A finally block removes the iframe.
3. **[src/widget.js](src/widget.js)** converts the pointer location from the preview's CSS pixels to image pixels. For example, a 600 px preview of a 1200 px image maps a drag of 50 px to 100 image pixels. Pointer capture keeps a stroke active when it moves outside the picture.
4. **[src/draw.js](src/draw.js)** redraws the bitmap and the list of marks. Undo removes the last entry. All Hide rectangles are drawn last, so later strokes cannot cover them with a translucent layer. Manually hidden content still exists in the in-memory base image until the editor closes.
5. **[src/widget.js](src/widget.js)** calls canvas.toBlob and creates a temporary download link. The widget has no reporting endpoint and does not send the PNG anywhere. The original and annotation list are not embedded in the PNG.
6. **[server.mjs](server.mjs)** serves static files only. The demo sites share a lab switcher and use three separate origins. [build.mjs](build.mjs) bundles the widget with esbuild. Edit the source files instead of generated bundles.

## Test it

In a second PowerShell terminal with the server running, use installed Chrome and Edge.

```powershell
npm test -- chrome msedge
node tests/boundaries.mjs
node tests/example.mjs
```

For Playwright's Firefox and WebKit binaries, set the browser directory in the same terminal.

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "$PWD\.browsers"
npx playwright install firefox webkit
npm test -- firefox webkit
```

[Boundary checks](tests/boundaries.mjs) simulate a missing stylesheet, verify that a retry recovers, and check a 2× pixel ratio. [Example script](tests/example.mjs) saves the annotated screenshot and the editor preview in artifacts/.

[tests.mjs](tests.mjs) exercises each site at 1200×800 and 390×844. It checks actual downloaded PNGs, text placement, undo, numeric pixel colors, masked field centers, scroll preservation, iframe omission and unexpected network destinations on the fixtures. The phone viewport uses touch for capture and label placement and a mouse for drawing. Timings include the click and editor launch in a fresh browser context. The test suite is a smoke test, not a pixel-perfect comparison. Artifacts go to artifacts/ and stay out of version control.

## Limits and next step

This is a DOM reconstruction of the visible viewport. It can differ from a native screenshot. Canvas and video content, frames, and custom elements are represented by placeholders. Cross-origin images without CORS permission, CSS effects, fonts, sticky positioning and some dynamically injected styles can differ or disappear. Asset requests can repeat during capture. Counts include offscreen elements. The widget runs inside the host page and cannot protect against malicious host scripts. It cannot detect arbitrary personal information in text or pictures. Avoid live patient, payment, and account data.

A later reporting phase can use ASP.NET Core and SQL Server. A browser would submit only a reviewed, flattened image, a description, and approved metadata to an authenticated or rate-limited API. The API would write a SQL Server report record with a project ID, status, created time and private storage reference. Keep all database credentials on the server. No database, credentials, API or uploads are needed for this lab.


