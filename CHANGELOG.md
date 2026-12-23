# Changelog

All notable changes to Transactional Curve Core are recorded here. No formal release or npm publish has been created.

## Unreleased (`0.1.0` candidate)

### Added
- `CurveEditSession` and `curveEditDefaults` in `src/index.js` providing dependency-free transactional numeric curve editing with immutable snapshots, bounded undo/redo history, opaque source-fingerprint commit guard, and configurable validation limits.
- `test/curve-edit-session.test.js` with 16 unit tests covering staging, immutability, atomic replacement rejection, undo/redo/cancel, fingerprint verification, bounds/history limits, and closed-session lifecycle rejection.
- `docs/SPEC.md` and `SECURITY.md` documenting contract boundaries and reporting policy.
- `package-lock.json` (`lockfileVersion: 3`) for deterministic `npm ci --ignore-scripts` installation.
- `.github/workflows/ci.yml` configured with `permissions: contents: read`, SHA-pinned `actions/checkout` and `actions/setup-node` (`v4`), Node.js `[20, 22]` matrix, and `npm ci --ignore-scripts`.
- Canonical Apache License 2.0 text in `LICENSE` with `Copyright 2026 Allen-Zhi-Ming` attribution in `README.md`.

### Changed
- Public candidate contains only the core library, tests, contract/security documentation, CI workflow, and license files.
- Updated `README.md` to reflect current capabilities, verification status, pending remote CI, and Apache-2.0 copyright attribution (`Copyright 2026 Allen-Zhi-Ming`).
