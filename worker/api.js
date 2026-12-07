// /api/notes handler. Pure apart from its inputs (request, env, authenticate),
// so tests can run it with a stub auth, stub limiters and an in-memory D1.

const FIELDS = ["body", "colors", "position"];
const MAX_FIELD_LENGTH = 20_000;
const RETRY_AFTER_SECONDS = 60; // both limiters use a 60 s window
export const MAX_NOTES = 10; // free plan; keep in sync with FREE_NOTE_LIMIT in src/api/notes.js

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });

const error = (status, code) => json({ error: code }, status);

const rateLimited = () =>
  json({ error: "rate_limited" }, 429, { "retry-after": String(RETRY_AFTER_SECONDS) });

// Keep the field names the UI already uses ($id comes from the Appwrite days).
const toNote = (row) => ({
  $id: row.id,
  body: row.body,
  colors: row.colors,
  position: row.position,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

// Only body/colors/position, each a string of bounded length. Anything else
// (user_id, id, timestamps) is ignored.
const pickFields = (input) => {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const fields = {};
  for (const key of FIELDS) {
    if (!(key in input)) continue;
    const value = input[key];
    if (typeof value !== "string" || value.length > MAX_FIELD_LENGTH) return null;
    fields[key] = value;
  }
  return fields;
};

const readJson = async (request) => {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
};

export async function handleApi(request, env, { authenticate }) {
  const url = new URL(request.url);
  const match = url.pathname.match(/^\/api\/notes(?:\/([^/]+))?\/?$/);
  if (!match) return error(404, "not_found");

  const userId = await authenticate(request, env);
  if (!userId) return error(401, "unauthorized");

  const { success } = await env.API_LIMITER.limit({ key: userId });
  if (!success) return rateLimited();

  let id = null;
  if (match[1]) {
    try {
      id = decodeURIComponent(match[1]);
    } catch {
      return error(404, "not_found"); // malformed %-escape: no note has that id
    }
  }
  const method = request.method;

  if (!id && method === "GET") {
    const { results } = await env.DB.prepare(
      "SELECT * FROM notes WHERE user_id = ? ORDER BY created_at",
    )
      .bind(userId)
      .all();
    return json(results.map(toNote));
  }

  if (!id && method === "POST") {
    const created = await env.CREATE_LIMITER.limit({ key: userId });
    if (!created.success) return rateLimited();

    const fields = pickFields(await readJson(request));
    if (!fields || !fields.colors || !fields.position) return error(400, "invalid_note");

    // Count and insert in one statement, so parallel creates can't pass the cap.
    const now = Date.now();
    const row = await env.DB.prepare(
      `INSERT INTO notes (id, user_id, body, colors, position, created_at, updated_at)
       SELECT ?, ?, ?, ?, ?, ?, ?
       WHERE (SELECT COUNT(*) FROM notes WHERE user_id = ?) < ?
       RETURNING *`,
    )
      .bind(
        crypto.randomUUID(), userId, fields.body ?? '""', fields.colors, fields.position, now, now,
        userId, MAX_NOTES,
      )
      .first();
    if (!row) return json({ error: "note_limit", limit: MAX_NOTES }, 403);
    return json(toNote(row), 201);
  }

  if (id && method === "PATCH") {
    const fields = pickFields(await readJson(request));
    if (!fields || Object.keys(fields).length === 0) return error(400, "invalid_note");

    const keys = Object.keys(fields); // from FIELDS only, safe to interpolate
    const row = await env.DB.prepare(
      `UPDATE notes SET ${keys.map((k) => `${k} = ?`).join(", ")}, updated_at = ?
       WHERE id = ? AND user_id = ? RETURNING *`,
    )
      .bind(...keys.map((k) => fields[k]), Date.now(), id, userId)
      .first();
    return row ? json(toNote(row)) : error(404, "not_found");
  }

  if (id && method === "DELETE") {
    const { meta } = await env.DB.prepare("DELETE FROM notes WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .run();
    return meta.changes > 0 ? new Response(null, { status: 204 }) : error(404, "not_found");
  }

  return error(405, "method_not_allowed");
}
