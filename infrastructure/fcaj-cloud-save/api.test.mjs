import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { createSaveApi, MAX_SAVE_BYTES } from "./api.ts";

function fixture() {
  const rows = new Map();
  const claims = (sub) => ({ sub, scope: "scammaze-save/progress", token_use: "access" });
  const call = (method, sub, body, jwt) => api({
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    requestContext: { http: { method }, authorizer: { jwt: { claims: jwt ?? claims(sub) } } },
  });
  const api = createSaveApi({
    get: async (sub) => rows.get(sub),
    put: async (sub, slot, expected) => {
      if ((rows.get(sub)?.revision ?? null) !== expected) return false;
      rows.set(sub, slot);
      return true;
    },
    remove: async (sub, expected) => {
      if (rows.get(sub)?.revision !== expected) return false;
      return rows.delete(sub);
    },
    validate: (candidate) => candidate?.formatVersion === 3 && candidate.chapterId === "chapter-1" ? candidate : undefined,
    now: () => "2026-12-19T10:00:00.000Z", revision: randomUUID,
  });
  return { rows, call, api };
}
const save = { formatVersion: 3, chapterId: "chapter-1", progress: { checkpointId: "start" } };
const rev = (response) => JSON.parse(response.body).revision;

test("missing JWT, wrong token type, and missing scope cannot access saves", async () => {
  const { api, call } = fixture();
  assert.equal((await api({})).statusCode, 401);
  assert.equal((await call("GET", "A", undefined, { sub: "A", scope: "scammaze-save/progress", token_use: "id" })).statusCode, 401);
  assert.equal((await call("PUT", "A", { expectedRevision: null, save }, { sub: "A", scope: "unrelated", token_use: "access" })).statusCode, 401);
});
test("write on device 1, then read on device 2 with the same authenticated sub", async () => {
  const { call } = fixture();
  assert.equal((await call("GET", "A")).statusCode, 404);
  const written = await call("PUT", "A", { expectedRevision: null, save });
  const read = await call("GET", "A");
  assert.equal(written.statusCode, 200);
  assert.equal(read.statusCode, 200);
  assert.equal(read.headers["cache-control"], "no-store");
  assert.deepEqual(JSON.parse(read.body).save, save);
  assert.equal(rev(read), rev(written));
});
test("B cannot read, overwrite, or delete A's slot", async () => {
  const { call } = fixture();
  const r = rev(await call("PUT", "A", { expectedRevision: null, userId: "B", save }));
  assert.equal((await call("GET", "B", { userId: "A" })).statusCode, 404);
  assert.equal((await call("PUT", "B", { userId: "A", expectedRevision: r, save })).statusCode, 409);
  assert.equal((await call("DELETE", "B", { userId: "A", expectedRevision: r })).statusCode, 409);
  assert.deepEqual(JSON.parse((await call("GET", "A")).body).save, save);
});
test("only one of two racing writes from a single read revision wins", async () => {
  const { call } = fixture();
  const r = rev(await call("PUT", "A", { expectedRevision: null, save }));
  const writes = await Promise.all([1, 2].map((n) => call("PUT", "A", { expectedRevision: r, save: { ...save, n }})));
  assert.deepEqual(writes.map((x) => x.statusCode).sort(), [200, 409]);
});
test("delete and recreate cannot revive a stale revision", async () => {
  const { call } = fixture();
  const r = rev(await call("PUT", "A", { expectedRevision: null, save }));
  assert.equal((await call("DELETE", "A", { expectedRevision: r })).statusCode, 204);
  assert.equal((await call("GET", "A")).statusCode, 404);
  const r2 = rev(await call("PUT", "A", { expectedRevision: null, save }));
  assert.notEqual(r, r2);
  assert.equal((await call("DELETE", "A", { expectedRevision: r })).statusCode, 409);
});
test("bad shape, bad revision, and large UTF-8 payload never write", async () => {
  const { call, rows } = fixture();
  assert.equal((await call("PUT", "A", { expectedRevision: null, save: { formatVersion: 2 } })).statusCode, 400);
  assert.equal((await call("PUT", "A", { expectedRevision: "wrong", save })).statusCode, 400);
  assert.equal((await call("PUT", "A", { expectedRevision: null, save: { ...save, text: "ệ".repeat(MAX_SAVE_BYTES / 2) } })).statusCode, 413);
  assert.equal(rows.size, 0);
});
