// Dependency-injected HTTP contract; tests don't need AWS credentials.
export const MAX_SAVE_BYTES = 50 * 1024;
export type Slot = { revision: string; updatedAt: string; save: unknown };
export type Event = {
  body?: string; isBase64Encoded?: boolean;
  requestContext?: { http?: { method?: string }, authorizer?: { jwt?: { claims?: Record<string, unknown> } } };
};
type Dependencies = {
  get: (sub: string) => Promise<Slot | undefined>;
  put: (sub: string, slot: Slot, expected: string | null) => Promise<boolean>;
  remove: (sub: string, expected: string) => Promise<boolean>;
  validate: (raw: unknown) => unknown | undefined;
  revision: () => string;
  now: () => string;
};
const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const isRevision = (x: unknown): x is string =>
  typeof x === "string" && /^[a-f\d-]{36}$/i.test(x);

export function createSaveApi(deps: Dependencies) {
  return async (event: Event) => {
    const headers = { "content-type": "application/json", "cache-control": "no-store" };
    const reply = (statusCode: number, payload?: unknown) =>
      ({ statusCode, headers, ...(payload === undefined ? {} : { body: JSON.stringify(payload) }) });
    const claims = event.requestContext?.authorizer?.jwt?.claims;
    const sub = claims?.sub;
    const scope = typeof claims?.scope === "string" ? claims.scope.split(" ") : [];
    if (typeof sub !== "string" || sub.length === 0 || sub.length > 128 ||
        claims?.token_use !== "access" || !scope.includes("scammaze-save/progress"))
      return reply(401, { error: "unauthorized" });

    try {
      const method = event.requestContext?.http?.method;
      if (method === "GET") {
        const slot = await deps.get(sub);
        return slot ? reply(200, slot) : reply(404, { error: "not_found" });
      }
      if (method !== "PUT" && method !== "DELETE")
        return reply(405, { error: "method_not_allowed" });

      const body = event.body;
      if (!body || event.isBase64Encoded)
        return reply(400, { error: "expected_json" });
      if (new TextEncoder().encode(body).length > MAX_SAVE_BYTES + 256)
        return reply(413, { error: "save_too_large" });
      let json: unknown;
      try { json = JSON.parse(body); } catch { return reply(400, { error: "expected_json" }); }
      if (!isObject(json)) return reply(400, { error: "expected_json" });
      const expected = json.expectedRevision;

      if (method === "DELETE") {
        if (!isRevision(expected)) return reply(400, { error: "invalid_revision" });
        return (await deps.remove(sub, expected)) ? reply(204) : reply(409, { error: "conflict" });
      }

      if (expected !== null && !isRevision(expected))
        return reply(400, { error: "invalid_revision" });
      if (json.save === undefined) return reply(400, { error: "invalid_save" });
      if (new TextEncoder().encode(JSON.stringify(json.save)).length > MAX_SAVE_BYTES)
        return reply(413, { error: "save_too_large" });
      const save = deps.validate(json.save);
      if (save === undefined) return reply(400, { error: "invalid_save" });

      const revision = deps.revision(), updatedAt = deps.now();
      if (!await deps.put(sub, { revision, updatedAt, save }, expected))
        return reply(409, { error: "conflict" });
      return reply(200, { revision, updatedAt });
    } catch {
      // Do not write tokens, save contents, or identity to function logs.
      return reply(503, { error: "save_unavailable" });
    }
  };
}
