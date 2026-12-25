import { previewRequest } from "./preview";
export type Project = {
  id: string;
  name: string;
  origin: string;
  repo?: string;
};
export type User = {
  email?: string;
  demo?: boolean;
  demoOnly?: boolean;
  projects?: Project[];
};
export type Row = {
  id: string;
  title: string;
  created: number;
  status: string;
  delivery: string;
  issueUrl?: string;
  path: string;
};
export type Detail = {
  id: string;
  description: string;
  device: string;
  errors: string;
};
export const preview = document.documentElement.hasAttribute("data-static");
export async function api<T = void>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  if (preview) return previewRequest(path, method, body) as T;
  const r = await fetch("api/" + path, {
    method,
    headers: { "X-BugLens": "1", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await r.json().catch(() => null);
  if (!r.ok) {
    if (r.status === 401 && path !== "login") location.replace("./");
    throw Error(
      result?.error ??
        (r.status === 429
          ? "Too many attempts. Wait a minute."
          : "Could not complete that request. Please retry."),
    );
  }
  return result;
}
