const BASE = "/api";

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// api("/admin/products")                                       GET
// api(path, { method: "PATCH", body: {...} })                  JSON
// api(path, { method: "PUT", formData })                       file upload (sent as POST + _method)
export async function api(path, { method = "GET", body, formData } = {}) {
  const headers = { "X-Requested-With": "wsb-admin" };
  const opts = { credentials: "same-origin", headers };

  if (formData) {
    if (method !== "POST") {
      formData.append("_method", method);
      method = "POST";
    }
    opts.body = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  opts.method = method;

  let res;
  try {
    res = await fetch(BASE + path, opts);
  } catch {
    throw new ApiError("Cannot reach the server. Is the API running?", 0);
  }

  let json = null;
  try { json = await res.json(); } catch { /* empty or non-JSON body */ }

  if (res.status === 401 && !path.startsWith("/auth/")) {
    window.dispatchEvent(new Event("wsb:unauthorized"));
  }
  if (!res.ok || !json?.success) {
    throw new ApiError(json?.message || `Request failed (${res.status})`, res.status, json?.errors);
  }
  return json;
}