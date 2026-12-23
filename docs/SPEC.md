# Transactional Curve Core — Initial Contract

## 1. Purpose

Provide a small, host-agnostic transaction primitive for editing ordered numeric curve points. The core owns draft state and history; the host application owns persistence, rendering, serialization, source hashing, and user interface.

## 2. Data model

A point is exactly:

- `id`: non-empty, unique string within the curve;
- `x`: finite JavaScript number;
- `y`: finite JavaScript number.

A curve is an ordered array of points. Ordering is preserved; this version does not sort points or impose monotonicity.

## 3. Transaction lifecycle

- **Open:** construct a session from a caller-provided source snapshot and identity token.
- **Edit:** mutate a draft through validated operations.
- **Preview:** read a frozen copy of the draft; consumers cannot mutate session state through the returned snapshot.
- **Undo/redo:** navigate bounded in-memory draft history.
- **Commit:** require the exact original identity token, validate again, and promote the draft to the new committed baseline.
- **Cancel:** discard all uncommitted edits and restore the most recent committed baseline.
- **Close:** permanently reject further operations.

The caller must re-read or otherwise validate the source at persistence time. The identity token comparison is a guard against accidental stale-source application, not a lock and not an authorization mechanism.

## 4. Constraints

Default limits allow finite values and at most 10,000 points. Hosts may configure x/y bounds, point-count bounds, and history depth. Limits are validated at construction and every replacement/edit.

## 5. Non-goals for v0.1

- file or network I/O;
- persistence or autosave;
- cryptographic hashing;
- curve interpolation, rendering, or timeline semantics;
- application-specific formats or adapters;
- collaborative editing and distributed conflict resolution;
- authentication, authorization, or security-boundary enforcement.

## 6. Compatibility and safety

The package has no runtime dependencies and uses only JavaScript language/runtime features available in supported Node.js versions. Inputs are copied into a constrained point schema; arbitrary object properties are not retained. No external project assets or code are permitted in fixtures.

## 7. Acceptance gates before any public release

1. Run the complete test suite on a clean checkout.
2. Verify GitHub Actions on the default branch.
3. Review API behavior, edge cases, and compatibility.
4. Complete author/ownership and third-party rights review.
5. Run secret and dependency/license scans.
6. Select and add an appropriate license only after rights-holder approval.
7. Obtain explicit approval before changing repository visibility.
