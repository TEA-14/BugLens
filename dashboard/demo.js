const local = document.documentElement.hasAttribute("data-static");
if (local) sessionStorage.setItem("bl-active", "1");
const user = local
  ? { demo: true, projects: [{ id: "preview" }] }
  : await fetch("api/me").then((r) => r.json());
if (!user.demo || !user.projects[0]) location.replace("./");
else {
  const tag = document.createElement("script");
  tag.src = "widget.js";
  tag.dataset.demo = "true";
  tag.dataset.projectId = user.projects[0].id;
  document.body.append(tag);
}
