import test from "node:test";
import assert from "node:assert/strict";
import { CurveEditSession } from "../src/index.js";

const initial = [
  { id: "a", x: 0, y: 0 },
  { id: "b", x: 1, y: 1 }
];

function createSession(options = {}) {
  return new CurveEditSession({
    points: initial,
    sourceFingerprint: "sha256:synthetic-fixture",
    ...options
  });
}

test("edits are staged and preview snapshots are immutable", () => {
  const session = createSession();
  session.setPointValue("b", "y", 0.75);
  assert.equal(session.isDirty, true);
  assert.equal(session.preview[1].y, 0.75);
  assert.equal(session.committed[1].y, 1);
  assert.throws(() => { session.preview[1].y = 3; }, TypeError);
});

test("undo and redo restore staged states", () => {
  const session = createSession();
  session.setPointValue("b", "y", 0.7);
  session.setPointValue("a", "x", -1);
  session.undo();
  assert.equal(session.preview[0].x, 0);
  assert.equal(session.preview[1].y, 0.7);
  session.redo();
  assert.equal(session.preview[0].x, -1);
});

test("cancel discards draft changes but preserves committed state", () => {
  const session = createSession();
  session.setPointValue("b", "y", 0.5);
  session.cancel();
  assert.equal(session.isDirty, false);
  assert.equal(session.preview[1].y, 1);
});

test("commit requires exact source fingerprint and establishes new baseline", () => {
  const session = createSession();
  session.setPointValue("b", "y", 0.5);
  assert.throws(() => session.commit({ expectedSourceFingerprint: "wrong" }), /mismatch/);
  const result = session.commit({ expectedSourceFingerprint: "sha256:synthetic-fixture" });
  assert.equal(result.points[1].y, 0.5);
  assert.equal(session.isDirty, false);
  assert.equal(session.canUndo, false);
});

test("rejects invalid points, duplicate ids and non-finite values", () => {
  assert.throws(() => createSession({ points: [{ id: "x", x: 0, y: NaN }] }), /finite/);
  assert.throws(() => createSession({ points: [{ id: "x", x: 0, y: 0 }, { id: "x", x: 1, y: 1 }] }), /duplicate/);
  const session = createSession();
  assert.throws(() => session.setPointValue("b", "y", Infinity), /finite/);
});

test("enforces configured bounds and history limits", () => {
  const session = createSession({ limits: { minY: -1, maxY: 1, historyLimit: 1 } });
  assert.throws(() => session.setPointValue("b", "y", 2), /limits/);
  session.setPointValue("b", "y", 0.8);
  session.setPointValue("a", "x", -0.5);
  assert.equal(session.canUndo, true);
  session.undo();
  assert.equal(session.canUndo, false);
});

test("closed sessions reject further mutations", () => {
  const session = createSession();
  session.close();
  assert.throws(() => session.setPointValue("a", "y", 0.2), /closed/);
});


test("constructor copies caller-owned input and preview output", () => {
  const source = [{ id: "a", x: 0, y: 0 }];
  const session = createSession({ points: source });
  source[0].y = 99;
  assert.equal(session.preview[0].y, 0);
  const preview = session.preview;
  assert.throws(() => { preview[0].x = 9; }, TypeError);
  assert.equal(session.preview[0].x, 0);
});

test("replacePoints rejects invalid replacement atomically", () => {
  const session = createSession();
  session.setPointValue("b", "y", 0.4);
  const before = session.preview;
  assert.throws(() => session.replacePoints([
    { id: "a", x: 0, y: 0 },
    { id: "a", x: 1, y: 1 }
  ]), /duplicate/);
  assert.deepEqual(session.preview, before);
});

test("a new edit after undo clears the redo branch", () => {
  const session = createSession();
  session.setPointValue("b", "y", 0.5);
  session.setPointValue("a", "x", -1);
  session.undo();
  assert.equal(session.canRedo, true);
  session.setPointValue("a", "y", 0.25);
  assert.equal(session.canRedo, false);
  assert.equal(session.preview[0].y, 0.25);
});

test("commit result is immutable and does not expose internal state", () => {
  const session = createSession();
  session.setPointValue("b", "y", 0.6);
  const result = session.commit({ expectedSourceFingerprint: "sha256:synthetic-fixture" });
  assert.throws(() => { result.points[1].y = 9; }, TypeError);
  assert.equal(session.committed[1].y, 0.6);
});

test("enforces minimum and maximum point counts on replacement", () => {
  const session = createSession({ limits: { minPoints: 1, maxPoints: 2 } });
  assert.throws(() => session.replacePoints([]), /point count/);
  assert.throws(() => session.replacePoints([
    { id: "a", x: 0, y: 0 },
    { id: "b", x: 1, y: 1 },
    { id: "c", x: 2, y: 2 }
  ]), /point count/);
  assert.equal(session.preview.length, 2);
});

test("zero history limit disables undo while preserving edits", () => {
  const session = createSession({ limits: { historyLimit: 0 } });
  session.setPointValue("b", "y", 0.3);
  assert.equal(session.preview[1].y, 0.3);
  assert.equal(session.canUndo, false);
  assert.equal(session.canRedo, false);
});

test("rejects invalid sourceFingerprint and invalid limits in constructor", () => {
  assert.throws(() => new CurveEditSession({ points: initial, sourceFingerprint: "" }), TypeError);
  assert.throws(() => new CurveEditSession({ points: initial, sourceFingerprint: 123 }), TypeError);
  assert.throws(() => createSession({ limits: { minX: 5, maxX: 1 } }), TypeError);
  assert.throws(() => createSession({ limits: { minY: NaN } }), TypeError);
  assert.throws(() => createSession({ limits: { minPoints: -1 } }), TypeError);
  assert.throws(() => createSession({ limits: { minPoints: 3, maxPoints: 2 } }), TypeError);
  assert.throws(() => createSession({ limits: { historyLimit: -1 } }), TypeError);
});

test("rejects invalid field, unknown pointId, and no-op edits do not add undo entries", () => {
  const session = createSession();
  assert.throws(() => session.setPointValue("a", "z", 0.5), TypeError);
  assert.throws(() => session.setPointValue("missing", "x", 0.5), RangeError);
  session.setPointValue("a", "x", 0);
  assert.equal(session.isDirty, false);
  assert.equal(session.canUndo, false);
});

test("closed session rejects all mutating and lifecycle operations", () => {
  const session = createSession();
  session.close();
  assert.throws(() => session.replacePoints([{ id: "a", x: 0, y: 0 }]), /closed/);
  assert.throws(() => session.undo(), /closed/);
  assert.throws(() => session.redo(), /closed/);
  assert.throws(() => session.commit({ expectedSourceFingerprint: "sha256:synthetic-fixture" }), /closed/);
  assert.throws(() => session.cancel(), /closed/);
  assert.throws(() => session.close(), /closed/);
});
