# `us-aca-cliff` — Local Workspace Rules

- **Jurisdiction / Tax Year**: United States Federal (`US`), Calendar / Tax Year **`2026`** (`2026-01-01` to `2026-12-31`, `America/New_York`).
- **Single Source of Truth**:
  - Verified statutory parameters & 13 ground-truth spot checks: [`docs/LAW-SPEC.md`](docs/LAW-SPEC.md) (`R0-VERIFIED`).
  - Calculation DAG: [`tools/calculator-kit/descriptor.json`](tools/calculator-kit/descriptor.json) synced byte-for-byte with [`calc-descriptor.js`](calc-descriptor.js) and wrapped by [`calc.js`](calc.js).
  - Independent Oracles: [`tools/oracles/index.json`](tools/oracles/index.json) (32 `independent-hand-calculation` cases).
- **Mandatory Gates Before Any Release**:
  1. `node C:\projects\webApp\webapp-kit\tools\check-law-spec.mjs us-aca-cliff --require-r0-verified`
  2. `node C:\projects\webApp\webapp-kit\tools\upgrade-fleet.mjs --apps us-aca-cliff --rebuild-offline --verify --smoke`
  3. `node C:\projects\webApp\webapp-kit\tools\verify-calc-app.mjs us-aca-cliff --smoke --require-law-spec`
  4. `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs . --strict`
  5. `node tools/test-profile.mjs . --require-confirmed`
