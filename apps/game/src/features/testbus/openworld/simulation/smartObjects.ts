/** Interaction poses reference the same named anchors as navigation, not duplicate XYZs.
 * A held prop instead resolves against the owner's live socket. */
export interface SmartObject<Anchor extends string> {
  id: string;
  anchor: Anchor;
  approach: "front" | "side" | "path" | "carried";
  posture: "sitting" | "standing" | "walking" | "attached";
  animation: string;
  socket?: string;
}

export interface SmartClaim {
  id: string;
  state: "reserved" | "using";
}

/** One shared registry per location. A transfer either acquires the entire set or
 * changes nothing: nobody can take the chair but wait forever on somebody's desk. */
export function createSmartObjects<Anchor extends string>(definitions: readonly SmartObject<Anchor>[]) {
  const objects = new Map(definitions.map(object => [object.id, object]));
  if (objects.size !== definitions.length) throw new Error("Duplicate smart object ID");
  const leases = new Map<string, { owner: string; state: SmartClaim["state"] }>();
  const claims = new Map<string, string[]>();

  function available(owner: string, ids: readonly string[]) {
    return ids.every(id => objects.has(id) && (!leases.has(id) || leases.get(id)?.owner === owner));
  }

  function release(owner: string) {
    for (const id of claims.get(owner) ?? []) leases.delete(id);
    claims.delete(owner);
  }

  function reserve(owner: string, ids: readonly string[]) {
    if (!available(owner, ids) || new Set(ids).size !== ids.length) return false;
    release(owner);
    if (ids.length) claims.set(owner, [...ids]);
    for (const id of ids) leases.set(id, { owner, state: "reserved" });
    return true;
  }

  function setUsing(owner: string, inReach: boolean) {
    const held = claims.get(owner);
    if (!held) return;
    for (const id of held) leases.get(id)!.state = inReach ? "using" : "reserved";
  }

  function snapshot(owner: string): SmartClaim[] {
    return (claims.get(owner) ?? []).map(id => ({ id, state: leases.get(id)!.state }));
  }

  function restore(owner: string, records: readonly SmartClaim[]) {
    if (!Array.isArray(records) || !records.every(item => item && (item.state === "reserved" || item.state === "using"))) return false;
    if (!reserve(owner, records.map(item => item.id))) return false;
    for (const { id, state } of records) leases.get(id)!.state = state;
    return true;
  }

  return {
    available, reserve, release, setUsing, snapshot, restore,
    describe: (id: string) => objects.get(id),
    status: (id: string): Readonly<{ owner: string; state: SmartClaim["state"] }> | undefined => leases.get(id),
  };
}

export type SmartObjects<Anchor extends string> = ReturnType<typeof createSmartObjects<Anchor>>;
