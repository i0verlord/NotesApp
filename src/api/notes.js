// Browser client for the Worker's /api/notes. Same shape as the old db.notes:
// list / create / update / delete.

export class RateLimitError extends Error {
  constructor(retryAfter) {
    super(`Rate limited, retry in ${retryAfter}s`);
    this.name = "RateLimitError";
    this.retryAfter = retryAfter;
  }
}

export class ApiError extends Error {
  constructor(status, code) {
    super(`API ${status}: ${code}`);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export const createNotesApi = (getToken) => {
  const request = async (method, path = "", body) => {
    const token = await getToken();
    const res = await fetch(`/api/notes${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });

    if (res.status === 429) {
      throw new RateLimitError(Number(res.headers.get("retry-after")) || 60);
    }
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new ApiError(res.status, data.error || "request_failed");
    }
    return res.status === 204 ? null : res.json();
  };

  return {
    list: () => request("GET"),
    create: (payload) => request("POST", "", payload),
    update: (id, payload) => request("PATCH", `/${encodeURIComponent(id)}`, payload),
    delete: (id) => request("DELETE", `/${encodeURIComponent(id)}`),
  };
};
