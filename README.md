# Transactional Curve Core

A dependency-free JavaScript core for editing ordered numeric curves through explicit transactions.

## Project status

- **Version:** `0.1.0` (unreleased; not publicly released, no npm publish)
- **Local verification:** 16/16 unit tests, syntax checks, and `npm audit` (`0 vulnerabilities`) passed locally on Node.js `v20.20.2`, `v22.24.0`, and `v24.14.1`
- **Remote CI verification:** GitHub Actions (`Node.js 20` and `22` on Ubuntu) is currently **blocked** by account billing/spending limit before runner allocation
- **License:** [Apache License, Version 2.0](LICENSE) (`Copyright 2026 Allen-Zhi-Ming`; the official Apache-2.0 appendix template in `LICENSE` is retained verbatim)
- **Publication:** Private repository; `package.json` intentionally retains `"private": true`

## Implemented & tested capabilities

The library models a curve as an ordered array of uniquely identified points with finite numeric `x` and `y` values (`CurveEditSession` and `curveEditDefaults` in `src/index.js`).

**Implemented and unit-tested (`test/curve-edit-session.test.js`, 16 tests):**

- Isolated draft edits (`setPointValue`, `replacePoints`) and frozen read-only `preview` / `committed` snapshots (caller-owned input arrays and objects are copied);
- Bounded in-memory `undo` / `redo` history (`historyLimit`, including `historyLimit: 0` disabling undo and post-undo edits clearing redo);
- Explicit `commit({ expectedSourceFingerprint })` (requiring exact opaque token match, returning a frozen result, and establishing a new baseline) and `cancel()` (discarding uncommitted draft edits);
- `close()` lifecycle termination rejecting all subsequent mutating and lifecycle operations;
- Configurable `limits` (`minX`, `maxX`, `minY`, `maxY`, `minPoints`, `maxPoints`, `historyLimit`) validated at construction and on every edit/replacement, rejecting duplicate IDs, non-finite values, invalid fields, unknown point IDs, and invalid limits atomically;
- No-op edits do not append duplicate undo entries.

**Not yet verified or completed:**

- Remote GitHub-hosted Ubuntu CI execution under Node.js 20 and Node.js 22 (blocked by account billing/spending limit);
- Integration with any host application UI, persistence layer, or rendering engine.

## Limitations & unsupported uses

- **Not a persistence, I/O, or rendering library:** performs no file/network I/O, serialization, curve interpolation, or rendering.
- **Not a security or concurrency lock:** `sourceFingerprint` is an opaque caller-provided string; this library does **not** compute, hash, or authenticate it. Host applications must enforce their own persistence validation, locking, and authorization.
- **No domain-specific schemas:** does not load or depend on any game, animation, Unity, Spine, proprietary runtime, artwork, or third-party project assets.
- **Default bounds:** caps curves at `10,000` points and `historyLimit` at `100` unless configured otherwise.

## Quick start

Requires Node.js 20 or newer.

```js
import { CurveEditSession } from "./src/index.js";

const session = new CurveEditSession({
  points: [
    { id: "p1", x: 0, y: 0 },
    { id: "p2", x: 1, y: 1 }
  ],
  sourceFingerprint: "sha256:replace-with-caller-computed-digest"
});

session.setPointValue("p2", "y", 0.8);
const preview = session.preview;
const result = session.commit({
  expectedSourceFingerprint: "sha256:replace-with-caller-computed-digest"
});
// Discard uncommitted changes with session.cancel(), or close with session.close()
```

## Development

```sh
npm ci --ignore-scripts
npm run check
npm test
```

## Design and safety boundaries

See [docs/SPEC.md](docs/SPEC.md) and [SECURITY.md](SECURITY.md). All fixtures in this repository must be synthetic and independently authored. Do not add private project files, third-party assets, proprietary runtimes, credentials, or deployment configuration.

## License

Copyright 2026 Allen-Zhi-Ming

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

See [LICENSE](LICENSE) for the complete official Apache-2.0 text (the appendix boilerplate
is retained unmodified). No third-party code or runtime dependencies are redistributed;
therefore no `NOTICE` file is required. `package.json` declares `"license": "Apache-2.0"`
and retains `"private": true`. Making the GitHub repository public and publishing an npm
package are separate decisions; neither has been executed.
