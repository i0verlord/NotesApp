// @vitest-environment node
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, it, expect, beforeEach } from "vitest";
import { handleApi, MAX_NOTES } from "./api.js";

// Vite 5 doesn't know node:sqlite yet, so load it outside the module graph.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite");

// Minimal D1 stand-in over real SQLite, loaded with the real migration.
const createD1 = () => {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0001_notes.sql", import.meta.url), "utf8"));
  return {
    prepare(sql) {
      const stmt = db.prepare(sql);
      let args = [];
      const bound = {
        bind: (...a) => ((args = a), bound),
        all: async () => ({ results: stmt.all(...args) }),
        first: async () => stmt.get(...args) ?? null,
        run: async () => ({ meta: { changes: stmt.run(...args).changes } }),
      };
      return bound;
    },
  };
};

const limiter = (allowed = Infinity) => {
  let used = 0;
  return { limit: async () => ({ success: ++used <= allowed }) };
};

let env;
beforeEach(() => {
  env = { DB: createD1(), API_LIMITER: limiter(), CREATE_LIMITER: limiter() };
});

// The test's "token" is just the user id; null means no valid session.
const call = (method, path, { user = "user_a", body } = {}) =>
  handleApi(
    new Request(`http://localhost/api/notes${path}`, {
      method,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    env,
    { authenticate: async () => user },
  );

const newNote = {
  body: JSON.stringify("hello"),
  colors: JSON.stringify({ id: "color-yellow" }),
  position: JSON.stringify({ x: 10, y: 20 }),
};

describe("/api/notes", () => {
  it("returns 401 without a valid session", async () => {
    const res = await call("GET", "", { user: null });
    expect(res.status).toBe(401);
  });

  it("creates, lists, updates and deletes a note", async () => {
    const created = await call("POST", "", { body: newNote });
    expect(created.status).toBe(201);
    const note = await created.json();
    expect(note).toMatchObject({ ...newNote, $id: expect.any(String) });

    const list = await (await call("GET", "")).json();
    expect(list.map((n) => n.$id)).toEqual([note.$id]);

    const moved = JSON.stringify({ x: 99, y: 1 });
    const updated = await call("PATCH", `/${note.$id}`, { body: { position: moved } });
    expect(updated.status).toBe(200);
    expect((await updated.json()).position).toBe(moved);

    expect((await call("DELETE", `/${note.$id}`)).status).toBe(204);
    expect(await (await call("GET", "")).json()).toEqual([]);
  });

  it("keeps each user's notes private", async () => {
    const note = await (await call("POST", "", { body: newNote })).json();

    expect(await (await call("GET", "", { user: "user_b" })).json()).toEqual([]);
    const patch = await call("PATCH", `/${note.$id}`, { user: "user_b", body: { body: '"hacked"' } });
    expect(patch.status).toBe(404);
    expect((await call("DELETE", `/${note.$id}`, { user: "user_b" })).status).toBe(404);

    const mine = await (await call("GET", "")).json();
    expect(mine[0].body).toBe(newNote.body);
  });

  it("ignores user_id and other unknown fields from the client", async () => {
    const note = await (
      await call("POST", "", { body: { ...newNote, user_id: "user_b", id: "chosen" } })
    ).json();
    expect(note.$id).not.toBe("chosen");
    expect(await (await call("GET", "", { user: "user_b" })).json()).toEqual([]);
  });

  it("rejects malformed notes", async () => {
    expect((await call("POST", "", { body: { body: '"no colours"' } })).status).toBe(400);
    expect((await call("POST", "", { body: { ...newNote, body: 42 } })).status).toBe(400);
    expect((await call("POST", "", { body: { ...newNote, body: "x".repeat(20_001) } })).status).toBe(400);
  });

  it(`caps each user at ${MAX_NOTES} notes`, async () => {
    for (let i = 0; i < MAX_NOTES; i++) {
      expect((await call("POST", "", { body: newNote })).status).toBe(201);
    }
    const over = await call("POST", "", { body: newNote });
    expect(over.status).toBe(403);
    expect(await over.json()).toEqual({ error: "note_limit", limit: MAX_NOTES });

    // the cap is per user, and deleting frees a slot
    expect((await call("POST", "", { user: "user_b", body: newNote })).status).toBe(201);
    const [first] = await (await call("GET", "")).json();
    await call("DELETE", `/${first.$id}`);
    expect((await call("POST", "", { body: newNote })).status).toBe(201);
  });

  it("returns 404, not 500, for a malformed note id", async () => {
    expect((await call("DELETE", "/%E0%A4%A")).status).toBe(404);
  });

  it("returns 429 with Retry-After when the per-user limit is hit", async () => {
    env.API_LIMITER = limiter(2);
    expect((await call("GET", "")).status).toBe(200);
    expect((await call("GET", "")).status).toBe(200);
    const res = await call("GET", "");
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
  });

  it("limits note creation separately", async () => {
    env.CREATE_LIMITER = limiter(1);
    expect((await call("POST", "", { body: newNote })).status).toBe(201);
    expect((await call("POST", "", { body: newNote })).status).toBe(429);
    expect((await call("GET", "")).status).toBe(200); // reads still allowed
  });
});
