const site = document.querySelector("#site");
const tab = location.port === "4183" ? 0 : Number(location.port) - 4180;
document.querySelectorAll("nav a")[tab].className = "active";
if (tab === 0) {
  site.innerHTML = `<main><div class="shop"><div class="brand">◭ &nbsp; Fieldfolk</div><div class="row"><a href="#kit">Equipment</a><a href="#kit">Camp kitchen</a><a href="#kit">Accessories</a></div><button id="bag">Bag (0)</button></div>
  <section class="hero"><div class="copy"><div class="eyebrow">The trail collection</div><h1>Make room<br>for the wild.</h1><p>Field-tested essentials for slow mornings and long weekends outdoors.</p><a class="cta" href="#kit">Shop the collection &nbsp; ↗</a></div><img alt="A tent beside an alpine lake at sunset" src="/trail.svg"></section>
  <h2 id="kit">Camp favourites</h2><div class="cards">${["Summit daypack", "Trail flask", "Ridge shelter"].map((name, i) => '<div class="product"><img alt="' + name + '" src="/gear' + i + '.svg"><div class="row">' + name + " · $" + [76, 24, 185][i] + "<button>Add to bag</button></div></div>").join("")}</div><p id="cart"></p></main>`;
  let n = 0;
  const bag = document.querySelector("#bag");
  document.querySelectorAll(".product button").forEach(
    (b) =>
      (b.onclick = () => {
        bag.textContent = "Bag (" + ++n + ")";
        document.querySelector("#cart").textContent =
          n + " items in your demo bag.";
      }),
  );
  bag.onclick = () => document.querySelector("#kit").scrollIntoView();
} else if (tab === 1) {
  document.body.className = "analytics";
  site.innerHTML = `<main><div class="eyebrow">Orbit &nbsp; / &nbsp; Analytics</div><div class="row"><h1>Traffic overview</h1><button>Last 7 days ▾</button></div><div class="cards"></div><div class="graph"><b>Unique visitors</b><svg viewBox="0 0 1000 220" role="img" aria-label="Traffic graph"></svg><div class="row" id="days"></div></div><h3>Top pages</h3>${["/products", "/pricing", "/blog", "/docs", "/about"].map((name, i) => '<div class="row event">' + name + "<small>" + Math.round(6872 / (i + 1)) + " views</small></div>").join("")}</main>`;
  let month = false;
  function show() {
    site.querySelector("button").textContent = month
      ? "Last 30 days ▾"
      : "Last 7 days ▾";
    site.querySelector(".cards").innerHTML = [
      "Visitors",
      "Page views",
      "Signups",
    ]
      .map(
        (m, i) =>
          "<article>" +
          m +
          '<strong class="metric">' +
          (month
            ? ["98,637", "253,201", "4,560"]
            : ["24,892", "68,572", "1,240"])[i] +
          "</strong><small>↗ " +
          [18, 12, 9][i] +
          "% vs prior period</small></article>",
      )
      .join("");
    const data = Array.from(
      { length: 50 },
      (_, i) =>
        i * 20.4 +
        "," +
        Math.round(
          155 -
            i * 2 +
            27 * Math.cos(i / (month ? 1.5 : 2.6)) +
            15 * Math.sin(i * 3.46),
        ),
    );
    site.querySelector("svg").innerHTML =
      '<path d="M0 40H1000M0 90H1000M0 140H1000M0 190H1000" stroke="#354158"/><polygon points="0,220 ' +
      data.join(" ") +
      ' 1000,220" fill="#22464e"/><polyline fill="none" stroke="#65e5c1" stroke-width="4" points="' +
      data.join(" ") +
      '"/>';
    site.querySelector("#days").innerHTML = (
      month
        ? ["1", "6", "11", "16", "21", "26", "30"]
        : ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    )
      .map((x) => "<span>" + x + "</span>")
      .join("");
  }
  site.querySelector("button").onclick = () => {
    month = !month;
    show();
  };
  show();
} else {
  document.body.className = "account";
  site.innerHTML = `<main><div class="eyebrow">Forma &nbsp; / &nbsp; Privacy test</div><h1>Account settings</h1><p>Try a capture. Form values and private blocks should turn dark. Embedded content should turn grey. Use fictional details only.</p>
  <section><h3>Personal information</h3><label>Full name<input value="Alex Example"></label><label>Email address<input type="email" value="alex@example.test"></label><label>Password<input type="password" autocomplete="off" value="fake-test-value"></label></section>
  <section><h3>Private block</h3><div data-private>Demo customer code · EXAMPLE-42</div><label>Note<textarea>Demo note only</textarea></label></section>
  <section><h3>Embedded content</h3><iframe src="http://127.0.0.1:4181/embed.html" title="External demo"></iframe></section></main>`;
}
