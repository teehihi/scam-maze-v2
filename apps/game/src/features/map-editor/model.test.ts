import { describe, expect, it } from 'vitest';
import { bufferSidewalk, DraftEditor, findConflicts, snapRoadPoint, type Feature, type Point, type Snapshot } from './model';

function rect(x: number, z: number, w: number, h: number): Point[] {
  return [[x, z], [x + w, z], [x + w, z + h], [x, z + h]];
}
function feature(id: string, kind: Feature['kind'], points: Point[], options: Partial<Feature> = {}): Feature {
  return { id, kind, geometry: 'polygon', points, label: id, ...options };
}
function road(id: string, points: Point[], width = 4): Feature {
  return feature(id, 'road', points, { geometry: 'line', width });
}
function baseline(features: Feature[] = [
  road('r', [[-20, 0], [20, 0]]),
  feature('b', 'building', rect(0, 3, 3, 3), { height: 6 }),
  feature('w', 'sidewalk', rect(-20, 2, 40, 1), { locked: true }),
  feature('locked', 'protected', rect(-3, 6, 3, 2), { locked: true }),
]): Snapshot {
  return { schema: 1, base: '81cb22e4f806b', bounds: [-100, -100, 100, 100], features };
}
function memoryStorage() {
  const values = new Map<string, string>();
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value); } };
}

describe('SCAMMAZE map editor draft state', () => {
  it('exports only stable ID differences and round-trips exact coordinates, untouched baseline and mixed edits', () => {
    const snapshot = baseline();
    const original = structuredClone(snapshot);
    const editor = new DraftEditor(snapshot);
    editor.move('b', 2.281, -0.1);
    editor.update('b', { height: undefined });
    editor.remove('r');
    editor.add(road('new', [[-1, 5], [6, 4]]));
    expect(editor.changeCount).toBe(3);
    const exported = editor.exportDraft();
    expect(JSON.parse(exported)).toEqual({
      schema: 1, base: snapshot.base, ops: [
        { type: 'delete', id: 'r' },
        { type: 'update', id: 'b', patch: { points: [[2.281, 2.9], [5.281000000000001, 2.9], [5.281000000000001, 5.9], [2.281, 5.9]], height: null } },
        { type: 'add', feature: road('new', [[-1, 5], [6, 4]]) },
      ],
    });
    const imported = new DraftEditor(snapshot);
    imported.importDraft(exported);
    expect(imported.features).toEqual(editor.features);
    expect(imported.exportDraft()).toBe(exported);
    expect(snapshot).toEqual(original);
    const exposed = imported.features.find(({ id }) => id === 'b')!;
    exposed.points[0][0] = 88;
    expect(imported.exportDraft()).toBe(exported);
    expect(imported.undo()).toBe(true); // Import is one operation, not three.
    expect(imported.features).toEqual(original.features);
  });

  it('shares one reversible draft between a plan view and a flight view', () => {
    const editor = new DraftEditor(baseline());
    const plan = { draw: () => editor.add(road('new', [[-2, 10], [5, 50]])), undo: () => editor.undo() };
    const flight = { move: () => editor.move('b', 2, 0), read: () => editor.features, redo: () => editor.redo() };
    expect(plan.draw()).toBe(true);
    expect(flight.move()).toBe(true);
    expect(plan.undo()).toBe(true);
    expect(flight.read().find(({ id }) => id === 'b')?.points).toEqual(rect(0, 3, 3, 3));
    expect(flight.redo()).toBe(true);
    expect(flight.read().find(({ id }) => id === 'b')?.points).toEqual(rect(2, 3, 3, 3));
    expect(editor.update('b', { height: 6 })).toBe(false);
    expect(plan.undo()).toBe(true);
    expect(editor.update('b', { height: 7 })).toBe(true);
    expect(editor.canRedo).toBe(false);
    expect(editor.reset()).toBe(true);
    expect(editor.isDirty).toBe(false);
    expect(editor.undo()).toBe(true);
    expect(editor.isDirty).toBe(true);
  });

  it('saves namespaced drafts only and refuses to import files from another map revision', () => {
    const storage = memoryStorage();
    storage.setItem('scammaze:chapter1:save', 'existing game save');
    const editor = new DraftEditor(baseline());
    editor.move('b', 4, 3);
    editor.save(storage);
    expect(storage.getItem('scammaze:chapter1:save')).toBe('existing game save');
    expect(new DraftEditor(baseline()).load(storage)).toBe(true);
    const mismatched = new DraftEditor({ ...baseline(), base: 'other-commit' });
    expect(mismatched.load(storage)).toBe(false);
    expect(() => mismatched.importDraft(editor.exportDraft())).toThrow(/different map revision/);
    expect(mismatched.isDirty).toBe(false);
  });

  it('rejects unsafe or malformed input atomically', () => {
    const editor = new DraftEditor(baseline());
    const textFor = (ops: unknown) => JSON.stringify({ schema: 1, base: editor.base, ops });
    const bad = [
      'nope', '[]', ' '.repeat(2 * 1024 * 1024 + 1),
      '{"schema":1,"base":"' + editor.base + '","ops":[],"__proto__":{"bad":true}}',
      '{"schema":1,"base":"' + editor.base + '","ops":[{"type":"update","id":"b","patch":{"__proto__":{"bad":true}}}]}',
      '{"schema":1,"base":"' + editor.base + '","ops":[{"type":"update","id":"b","patch":{"height":1e3000}}]}',
      textFor([{ type: 'update', id: 'b', patch: { points: rect(98, 3, 3, 3) } }]),
      textFor([{ type: 'update', id: 'b', patch: { points: [[0, 0], [2, 2], [2, 0], [0, 2], [0, -1]] } }]),
      textFor([{ type: 'update', id: 'b', patch: { owner: 'ghost' } }]),
      textFor([{ type: 'update', id: 'b', patch: { tint: 'url(https://example.invalid)' } }]),
      textFor([{ type: 'update', id: 'b', patch: { id: 'impostor' } }]),
      textFor([{ type: 'delete', id: 'locked' }]),
      textFor([{ type: 'add', feature: feature('__proto__', 'building', rect(-6, 4, 3, 3)) }]),
      textFor([{ type: 'add', feature: feature('duplicate', 'building', rect(-6, 4, 3, 3), { locked: true }) }]),
      textFor([{ type: 'update', id: 'b', patch: { height: 9 } }, { type: 'delete', id: 'locked' }]),
    ];
    for (const invalid of bad) {
      expect(() => editor.importDraft(invalid)).toThrow();
      expect(editor.canUndo).toBe(false);
      expect(editor.changeCount).toBe(0);
    }
    expect(() => editor.move('b', Infinity, 0)).toThrow();
    expect(() => editor.add(road('r', [[0, 0], [10, 0]]))).toThrow();
  });
});

describe('Street geometry and conflicts', () => {
  it('snaps to junctions, endpoints and the closest segment, never to a distant or excluded road', () => {
    const a = road('a', [[-10, 0], [10, 0]]);
    const b = road('b', [[0, -10], [0, 10]]);
    expect(snapRoadPoint([9.4, 0.8], [a, b], 2)).toEqual([10, 0]);
    expect(snapRoadPoint([0.5, 0.6], [a, b], 2)).toEqual([0, 0]);
    expect(snapRoadPoint([4, 1], [a, b], 2)).toEqual([4, 0]);
    expect(snapRoadPoint([4, 1], [a, b], 2, 'a')).toEqual([4, 1]);
  });

  it('uses actual path/footprint geometry and treats boundary-only contact as non-overlap', () => {
    const diagonal = road('diagonal', [[0, 0], [20, 20]], 2);
    const insideAabb = feature('aabb-only', 'building', rect(0, 15, 2, 2));
    const intrusion = feature('intrusion', 'building', rect(9, 9, 2, 2));
    const horizontal = road('horizontal', [[0, 0], [40, 0]], 4);
    const tangent = feature('touch', 'building', rect(30, 2, 2, 2));
    const coincident = feature('sidewalk', 'sidewalk', rect(9, 9, 2, 2));
    expect(findConflicts([diagonal, insideAabb, intrusion, horizontal, tangent, coincident])).toEqual([
      { buildingId: 'intrusion', featureId: 'diagonal', kind: 'road' },
      { buildingId: 'intrusion', featureId: 'sidewalk', kind: 'sidewalk' },
    ]);
    expect(bufferSidewalk([[0, 0], [10, 0]], 2, 'left', 4)).toEqual([[0, -6], [10, -6], [10, -4], [0, -4]]);
  });

  it('detects narrow collinear overlap without flagging opposite-side shared edges', () => {
    const home = feature('home', 'building', rect(0, 0, 10, 1));
    const sidewalk = feature('overlap', 'sidewalk', rect(9.99, 0, 10, 1));
    const adjacent = feature('adjacent', 'sidewalk', rect(0, 1, 10, 1));
    expect(findConflicts([home, sidewalk, adjacent])).toEqual([
      { buildingId: 'home', featureId: 'overlap', kind: 'sidewalk' },
    ]);
  });

  it('round-trips curb cut metadata and refuses cuts on non-sidewalk features', () => {
    const editor = new DraftEditor(baseline());
    expect(() => editor.update('r', { curbCut: true })).toThrow();
    const cut = feature('ramp', 'sidewalk', rect(0, 2, 2, 1), { curbCut: true });
    editor.add(cut);
    const reopened = new DraftEditor(baseline());
    reopened.importDraft(editor.exportDraft());
    expect(reopened.features.at(-1)).toEqual(cut);
  });

  it('uses exact baseline pavement until its owner changes, then checks the draft footprint', () => {
    const guide = road('guide', [[-20, 0], [20, 0]]);
    const slab = feature('exact', 'road', rect(-20, -1, 40, 2), { owner: 'guide', locked: true });
    const home = feature('home', 'building', rect(2, 2, 1, 2));
    const snapshot = baseline([guide, slab, home]);
    const editor = new DraftEditor(snapshot);
    editor.move('home', 0, -0.5); // Would hit the 4-unit guide but misses the 2-unit pavement.
    expect(editor.conflicts()).toEqual([]);
    editor.move('home', 0, -0.75);
    expect(editor.conflicts()).toEqual([{ buildingId: 'home', featureId: 'exact', kind: 'road' }]);
    editor.move('guide', 0, 2);
    expect(editor.effectiveFeatures().map(({ id }) => id)).not.toContain('exact');
    expect(editor.features.map(({ id }) => id)).toContain('exact');
    expect(editor.conflicts()).toEqual([{ buildingId: 'home', featureId: 'guide', kind: 'road' }]);
    editor.remove('guide');
    expect(editor.conflicts()).toEqual([]);
    editor.undo();
    expect(editor.conflicts()[0]?.featureId).toBe('guide');
    editor.undo();
    expect(editor.conflicts()[0]?.featureId).toBe('exact');
  });
});
