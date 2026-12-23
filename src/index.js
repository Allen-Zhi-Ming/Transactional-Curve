const DEFAULT_LIMITS = Object.freeze({
  minX: -Number.MAX_VALUE,
  maxX: Number.MAX_VALUE,
  minY: -Number.MAX_VALUE,
  maxY: Number.MAX_VALUE,
  minPoints: 1,
  maxPoints: 10000,
  historyLimit: 100
});

function clonePoints(points) {
  return points.map((point) => ({ id: point.id, x: point.x, y: point.y }));
}

function freezePoints(points) {
  return Object.freeze(clonePoints(points).map((point) => Object.freeze(point)));
}

function validatePoints(points, limits) {
  if (!Array.isArray(points)) throw new TypeError("points must be an array");
  if (points.length < limits.minPoints || points.length > limits.maxPoints) {
    throw new RangeError("point count is outside configured limits");
  }

  const ids = new Set();
  for (const point of points) {
    if (!point || typeof point !== "object") throw new TypeError("each point must be an object");
    if (typeof point.id !== "string" || point.id.length === 0) {
      throw new TypeError("each point must have a non-empty string id");
    }
    if (ids.has(point.id)) throw new TypeError(`duplicate point id: ${point.id}`);
    ids.add(point.id);
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
      throw new TypeError(`point ${point.id} must contain finite numeric x and y values`);
    }
    if (point.x < limits.minX || point.x > limits.maxX) {
      throw new RangeError(`point ${point.id} x is outside configured limits`);
    }
    if (point.y < limits.minY || point.y > limits.maxY) {
      throw new RangeError(`point ${point.id} y is outside configured limits`);
    }
  }
}

function samePoints(a, b) {
  return a.length === b.length && a.every((point, index) =>
    point.id === b[index].id && Object.is(point.x, b[index].x) && Object.is(point.y, b[index].y)
  );
}

/**
 * An isolated editing transaction over an ordered set of numeric curve points.
 * The source fingerprint is an opaque identity token supplied by the caller;
 * it is not computed or authenticated by this library.
 */
export class CurveEditSession {
  #committed;
  #draft;
  #undo = [];
  #redo = [];
  #limits;
  #sourceFingerprint;
  #closed = false;

  constructor({ points, sourceFingerprint, limits = {} }) {
    if (typeof sourceFingerprint !== "string" || sourceFingerprint.length === 0) {
      throw new TypeError("sourceFingerprint must be a non-empty string");
    }
    this.#limits = Object.freeze({ ...DEFAULT_LIMITS, ...limits });
    this.#validateLimits();
    validatePoints(points, this.#limits);
    this.#committed = clonePoints(points);
    this.#draft = clonePoints(points);
    this.#sourceFingerprint = sourceFingerprint;
  }

  #validateLimits() {
    const { minX, maxX, minY, maxY, minPoints, maxPoints, historyLimit } = this.#limits;
    if (![minX, maxX, minY, maxY].every(Number.isFinite) ||
        minX > maxX || minY > maxY ||
        !Number.isInteger(minPoints) || !Number.isInteger(maxPoints) ||
        minPoints < 0 || maxPoints < minPoints ||
        !Number.isInteger(historyLimit) || historyLimit < 0) {
      throw new TypeError("invalid curve edit limits");
    }
  }

  #assertOpen() {
    if (this.#closed) throw new Error("session is closed");
  }

  #record(next) {
    this.#assertOpen();
    validatePoints(next, this.#limits);
    if (samePoints(this.#draft, next)) return;
    if (this.#limits.historyLimit > 0) {
      this.#undo.push(clonePoints(this.#draft));
      if (this.#undo.length > this.#limits.historyLimit) this.#undo.shift();
    }
    this.#draft = clonePoints(next);
    this.#redo = [];
  }

  get sourceFingerprint() {
    return this.#sourceFingerprint;
  }

  get preview() {
    return freezePoints(this.#draft);
  }

  get committed() {
    return freezePoints(this.#committed);
  }

  get isDirty() {
    return !samePoints(this.#draft, this.#committed);
  }

  get canUndo() {
    return this.#undo.length > 0;
  }

  get canRedo() {
    return this.#redo.length > 0;
  }

  setPointValue(pointId, field, value) {
    this.#assertOpen();
    if (field !== "x" && field !== "y") throw new TypeError("field must be x or y");
    if (!Number.isFinite(value)) throw new TypeError("value must be finite");
    const index = this.#draft.findIndex((point) => point.id === pointId);
    if (index < 0) throw new RangeError(`unknown point id: ${pointId}`);
    const next = clonePoints(this.#draft);
    next[index][field] = value;
    this.#record(next);
    return this.preview;
  }

  replacePoints(points) {
    this.#record(points);
    return this.preview;
  }

  undo() {
    this.#assertOpen();
    if (!this.canUndo) return this.preview;
    this.#redo.push(clonePoints(this.#draft));
    this.#draft = this.#undo.pop();
    return this.preview;
  }

  redo() {
    this.#assertOpen();
    if (!this.canRedo) return this.preview;
    this.#undo.push(clonePoints(this.#draft));
    if (this.#undo.length > this.#limits.historyLimit) this.#undo.shift();
    this.#draft = this.#redo.pop();
    return this.preview;
  }

  commit({ expectedSourceFingerprint } = {}) {
    this.#assertOpen();
    if (expectedSourceFingerprint !== this.#sourceFingerprint) {
      throw new Error("source fingerprint mismatch; refusing to commit");
    }
    validatePoints(this.#draft, this.#limits);
    this.#committed = clonePoints(this.#draft);
    this.#undo = [];
    this.#redo = [];
    return Object.freeze({
      sourceFingerprint: this.#sourceFingerprint,
      points: freezePoints(this.#committed)
    });
  }

  cancel() {
    this.#assertOpen();
    this.#draft = clonePoints(this.#committed);
    this.#undo = [];
    this.#redo = [];
    return this.preview;
  }

  close() {
    this.#assertOpen();
    this.#closed = true;
    this.#undo = [];
    this.#redo = [];
  }
}

export const curveEditDefaults = DEFAULT_LIMITS;
