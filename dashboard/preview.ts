// Optional static Pages demo. No credentials or backend are used.
export function previewRequest(path: string, method: string, body: any) {
  const active = sessionStorage.getItem("bl-active") === "1";
  if (path === "me")
    return active
      ? {
          email: "Guest",
          demo: true,
          demoOnly: true,
          projects: [{ id: "preview", name: "Fieldfolk demo", origin: "demo" }],
        }
      : { demoOnly: true };
  if (path === "demo") {
    sessionStorage.setItem("bl-active", "1");
    return;
  }
  if (path === "logout") {
    sessionStorage.removeItem("bl-active");
    sessionStorage.removeItem("bl-records");
    return;
  }
  if (!active) throw Error("Start a demo first");
  const rows = JSON.parse(sessionStorage.getItem("bl-records") || "[]");
  if (path === "projects/preview/reports") return rows;
  const item = rows.find((r: any) => "reports/" + r.id === path);
  if (!item) throw Error("No report found");
  if (method === "PATCH") {
    item.status = body.status;
    sessionStorage.setItem("bl-records", JSON.stringify(rows));
    return;
  }
  return item;
}
