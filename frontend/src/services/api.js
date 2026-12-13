const API_BASE = import.meta.env.VITE_API_BASE || "";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const payload = await response.json();
      if (payload?.detail) {
        detail = typeof payload.detail === "string"
          ? payload.detail
          : JSON.stringify(payload.detail);
      }
    } catch {
      // Ignore JSON parse errors on non-JSON error responses
    }
    const err = new Error(detail);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export function fetchHealth() {
  return request("/health");
}

export function analyzeBrief({ project_name, category, message }) {
  return request("/api/analyze", {
    method: "POST",
    body: JSON.stringify({
      project_name,
      category: category || null,
      message,
    }),
  });
}

export function listAnalyses() {
  return request("/api/analyses");
}

export function getAnalysis(id) {
  return request(`/api/analyses/${encodeURIComponent(id)}`);
}

export function deleteAnalysis(id) {
  return request(`/api/analyses/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
