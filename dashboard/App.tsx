import { useState, useEffect, type FormEvent } from "react";
import { createRoot } from "react-dom/client";
import {
  api,
  preview,
  type User,
  type Project,
  type Row,
  type Detail,
} from "./api";

const states = ["Open", "In progress", "Resolved"];
const Brand = () => (
  <a className="brand" href="./">
    <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
      <rect width="34" height="34" rx="10" fill="#5c43db" />
      <path
        d="M8 14V8H14M20 8H26V14M26 20V26H20M14 26H8V20"
        stroke="white"
        strokeWidth="2.4"
      />
      <circle cx="17" cy="17" r="3.5" fill="white" />
    </svg>
    BugLens
  </a>
);
const data = (form: HTMLFormElement) => Object.fromEntries(new FormData(form));
function App() {
  const [user, setUser] = useState<User>({});
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState("");
  const [selected, select] = useState("");
  async function load() {
    const u = await api<User>("me");
    setUser(u);
    setReady(true);
  }
  useEffect(() => {
    load().catch((e) => setError(e.message));
  }, []);
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function sign(action: string, body?: unknown) {
    run(async () => {
      await api(action, "POST", body);
      if (action === "demo") {
        location.assign("demo.html");
        return;
      }
      setMode("");
      select("");
      await load();
    });
  }
  const p = user.projects?.find((x) => x.id === selected) ?? user.projects?.[0];
  return (
    <>
      <header>
        <Brand />
        {user.email ? (
          <div className="flex">
            <span className="muted">
              {user.demo ? "Demo workspace" : user.email}
            </span>
            <button disabled={busy} onClick={() => sign("logout")}>
              {user.demo ? "End demo" : "Sign out"}
            </button>
          </div>
        ) : ready && !user.demoOnly ? (
          <div className="flex">
            <button onClick={() => setMode("login")}>Sign in</button>
            <button className="primary" onClick={() => setMode("register")}>
              Create account
            </button>
          </div>
        ) : null}
      </header>
      {error && (
        <div role="alert" className="alert">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
      {!ready ? (
        <p>Opening BugLens…</p>
      ) : !user.email ? (
        mode ? (
          <form
            className="card narrow"
            onSubmit={(e) => {
              e.preventDefault();
              sign(mode, data(e.currentTarget));
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode("");
                setError("");
              }}
            >
              ← Back
            </button>
            <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <label>
              Email
              <input type="email" name="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                type="password"
                name="password"
                minLength={10}
                maxLength={128}
                placeholder="10 characters or more"
                autoComplete={
                  mode === "login" ? "current-password" : "new-password"
                }
                required
              />
            </label>
            <button className="primary" disabled={busy}>
              {mode === "login" ? "Sign in" : "Create account"}
            </button>
          </form>
        ) : (
          <main className="hero">
            <div>
              <span className="eyebrow">
                <i /> Visual bug reporting
              </span>
              <h1>
                Show where
                <br />
                it <em>breaks.</em>
              </h1>
              <p>
                Mark up a screenshot on your website and send it straight to
                your developer’s inbox.
              </p>
              <button
                className="primary big"
                disabled={busy}
                onClick={() => sign("demo")}
              >
                Try the demo &nbsp; ↗
              </button>
              <small>
                No signup ·{" "}
                {preview
                  ? "Saved in this tab only"
                  : "Temporary inbox · 2 hours"}
              </small>
            </div>
            <figure>
              <div className="bar">
                <span>● ● ●</span> fieldfolk.example
              </div>
              <img
                src="preview.png"
                alt="Screenshot annotated with an arrow and a note pointing to the shopping bag"
              />
              <figcaption>
                <b>01</b> Capture <b>02</b> Annotate <b>03</b> Report
              </figcaption>
            </figure>
          </main>
        )
      ) : (
        <main className="dashboard">
          <div className="split">
            <div className="flex">
              <select
                aria-label="Project"
                value={p?.id ?? ""}
                onChange={(e) => {
                  select(e.target.value);
                  setMode("");
                }}
              >
                {user.projects?.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              {!user.demo && (
                <button onClick={() => setMode("new")}>+ Project</button>
              )}
            </div>
            {user.demo ? (
              <a className="primary" href="demo.html">
                Capture on sample site ↗
              </a>
            ) : (
              p && (
                <button
                  onClick={() => setMode(mode === "settings" ? "" : "settings")}
                >
                  {mode === "settings" ? "← Back to inbox" : "Setup & GitHub"}
                </button>
              )
            )}
          </div>
          {user.demo && (
            <p className="hint">
              {preview
                ? "This demo stores reports in this browser tab."
                : "Demo reports expire in two hours."}{" "}
              Use fictional information. Ending the demo clears its reports.
            </p>
          )}
          {!p || mode === "new" ? (
            <form
              className="card narrow"
              onSubmit={(e) => {
                e.preventDefault();
                const input = data(e.currentTarget);
                run(async () => {
                  const x = await api<{ id: string }>(
                    "projects",
                    "POST",
                    input,
                  );
                  select(x.id);
                  setMode("settings");
                  await load();
                });
              }}
            >
              <h2>Add a website</h2>
              <label>
                Project name
                <input
                  name="name"
                  required
                  maxLength={60}
                  placeholder="Fieldfolk"
                />
              </label>
              <label>
                Website origin
                <input
                  type="url"
                  name="origin"
                  required
                  placeholder="https://shop.example.com"
                />
              </label>
              <p>Include the port for local development.</p>
              <button className="primary" disabled={busy}>
                Create project
              </button>{" "}
              {p && (
                <button type="button" onClick={() => setMode("")}>
                  Cancel
                </button>
              )}
            </form>
          ) : mode === "settings" ? (
            <Settings
              key={p.id}
              p={p}
              busy={busy}
              run={run}
              refresh={load}
              removed={() => {
                setMode("");
                select("");
              }}
            />
          ) : (
            <Inbox key={p.id} p={p} onError={setError} />
          )}
        </main>
      )}
    </>
  );
}

type Run = (fn: () => Promise<void>) => void;
function Settings({
  p,
  busy,
  run,
  refresh,
  removed,
}: {
  p: Project;
  busy: boolean;
  run: Run;
  refresh: () => Promise<void>;
  removed: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [diagnostics, setDiagnostics] = useState(false);
  const snippet =
    '<script defer src="' +
    location.origin +
    '/widget.js" data-project-id="' +
    p.id +
    '"' +
    (diagnostics ? ' data-diagnostics="true"' : "") +
    "></script>";
  function connect(body: unknown) {
    run(async () => {
      await api("projects/" + p.id + "/github", "PUT", body);
      await refresh();
    });
  }
  return (
    <section className="settings">
      <article className="card">
        <h2>Install the widget</h2>
        <p>
          Paste this script before the closing body tag on <b>{p.origin}</b>.
        </p>
        <label className="flex">
          <input
            type="checkbox"
            checked={diagnostics}
            onChange={(e) => {
              setDiagnostics(e.target.checked);
              setCopied(false);
            }}
          />
          Offer error type and line number sharing
        </label>
        <pre>{snippet}</pre>
        <button
          className="primary"
          onClick={() =>
            run(async () => {
              await navigator.clipboard.writeText(snippet);
              setCopied(true);
            })
          }
        >
          {copied ? "Copied" : "Copy script"}
        </button>
        <p>
          Mark private sections with <code>data-buglens-private</code>. The
          public project ID allows submissions only.
        </p>
      </article>
      <article className="card">
        <h2>GitHub issues</h2>
        {p.repo ? (
          <>
            <p>
              Connected to <b>{p.repo}</b>
            </p>
            <button
              disabled={busy}
              onClick={() => connect({ repo: "", token: "" })}
            >
              Disconnect
            </button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              connect(data(e.currentTarget));
            }}
          >
            <p>
              Use a fine-grained token restricted to one repository with Issues
              read and write permission. Only connect over HTTPS or localhost.
            </p>
            <label>
              Repository
              <input name="repo" required placeholder="owner/repository" />
            </label>
            <label>
              Token
              <input type="password" name="token" required autoComplete="off" />
            </label>
            <button disabled={busy}>Connect repository</button>
          </form>
        )}
      </article>
      <button
        className="danger"
        disabled={busy}
        onClick={() => {
          if (
            confirm(
              "Delete " + p.name + " and all its screenshots and reports?",
            )
          )
            run(async () => {
              await api("projects/" + p.id, "DELETE");
              removed();
              await refresh();
            });
        }}
      >
        Delete project
      </button>
    </section>
  );
}

function Inbox({ p, onError }: { p: Project; onError: (msg: string) => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [filter, setFilter] = useState("All");
  const [term, setTerm] = useState("");
  const [id, setId] = useState("");
  const [detail, setDetail] = useState<Detail & { image?: string }>();
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const list = rows.filter(
    (x) =>
      (filter === "All" || x.status === filter) &&
      (x.title + " " + x.path).toLowerCase().includes(term.toLowerCase()),
  );
  const current = list.find((x) => x.id === id) ?? list[0];
  const active = current?.id;
  const pending = rows.some((x) => ["Queued", "Sending"].includes(x.delivery));
  async function refresh() {
    const next = await api<Row[]>("projects/" + p.id + "/reports");
    setRows(next);
    setLoaded(true);
  }
  useEffect(() => {
    const update = () => refresh().catch((e) => onError(e.message));
    update();
    window.addEventListener("focus", update);
    return () => window.removeEventListener("focus", update);
  }, []);
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(
      () => refresh().catch((e) => onError(e.message)),
      3000,
    );
    return () => clearInterval(timer);
  }, [pending]);
  useEffect(() => {
    if (!active) return;
    let ignore = false;
    api<Detail>("reports/" + active)
      .then((d) => {
        if (!ignore) setDetail(d);
      })
      .catch((e) => onError(e.message));
    return () => {
      ignore = true;
    };
  }, [active]);
  async function change(status?: string) {
    setBusy(true);
    try {
      if (status) await api("reports/" + active, "PATCH", { status });
      else await api("reports/" + active + "/github", "POST");
      await refresh();
    } catch (e) {
      onError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="split">
        <h2>
          Report inbox <small>{rows.length}</small>
        </h2>
        <button onClick={() => refresh().catch((e) => onError(e.message))}>
          ↻ Refresh
        </button>
      </div>
      <div className="split filters">
        <div className="flex">
          {["All", ...states].map((s) => (
            <button
              key={s}
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
            >
              {s}
            </button>
          ))}
        </div>
        <input
          type="search"
          placeholder="Search title or path"
          aria-label="Search reports"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
        />
      </div>
      {!current ? (
        <div className="card empty">
          <h3>
            {!loaded
              ? "Loading reports…"
              : rows.length
                ? "No matches"
                : "Your inbox is ready"}
          </h3>
          <p>
            {rows.length
              ? "Adjust your filters."
              : "Submit a report from the widget to see it here."}
          </p>
        </div>
      ) : (
        <div className="columns">
          <aside>
            {list.map((x) => (
              <button
                key={x.id}
                aria-pressed={x.id === active}
                onClick={() => setId(x.id)}
              >
                <small>
                  {x.status} · {new Date(x.created).toLocaleDateString()}
                </small>
                <b>{x.title}</b>
                <span>{x.path}</span>
              </button>
            ))}
          </aside>
          <article className="card report">
            <div className="split">
              <h3>{current.title}</h3>
              <select
                aria-label="Report status"
                disabled={busy}
                value={current.status}
                onChange={(e) => change(e.target.value)}
              >
                {states.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
            {detail?.id === active && (
              <>
                <p>{detail.description}</p>
                <p className="hint">
                  {current.path} · {detail.device}
                </p>
                <a
                  href={
                    preview
                      ? "data:image/png;base64," + detail.image
                      : "api/reports/" + active + "/image"
                  }
                  download={"buglens-" + active + ".png"}
                >
                  <img
                    src={
                      preview
                        ? "data:image/png;base64," + detail.image
                        : "api/reports/" + active + "/image"
                    }
                    alt="Annotated report — click to download"
                  />
                </a>
                {detail.errors && <pre>{detail.errors}</pre>}
                {current.issueUrl ? (
                  <a target="_blank" rel="noreferrer" href={current.issueUrl}>
                    View GitHub issue ↗
                  </a>
                ) : (
                  p.repo && (
                    <button
                      disabled={
                        busy || !["None", "Failed"].includes(current.delivery)
                      }
                      onClick={() => {
                        if (
                          confirm(
                            "Send the title, description, page path and device to " +
                              p.repo +
                              "? Anyone with repository access can read them. The screenshot stays private.",
                          )
                        )
                          change();
                      }}
                    >
                      {(
                        {
                          None: "Create GitHub issue",
                          Failed: "Delivery failed · Retry",
                          Check: "Check repository before resending",
                        } as Record<string, string>
                      )[current.delivery] ?? current.delivery}
                    </button>
                  )
                )}
              </>
            )}
          </article>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
