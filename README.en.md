# Weftale · Specification & Contract Repository (`weftale-spec`)

[简体中文](README.md) | English

Online specification site: <https://docs.cbnv.me/weftale-spec/>

This repository is the standalone, machine-verifiable specification and contract hub for the five-domain **Weftale** architecture. It serves framework maintainers, plugin authors, and toolchain developers as the single cross-repository source of truth for architecture and protocols. Player- and creator-facing guides remain in the main repository documentation site and are not duplicated here.

## Five-Domain Architecture

| Domain | Repository | Responsibility | Relationship to this repository |
| --- | --- | --- | --- |
| Contract & specification | `weftale-spec` (this repository) | Concept model, protocol schemas, ADRs/RFCs, golden vectors, property tests | Single source of truth |
| Client framework | `weftale` (workspace core) | Minimal kernel, dual-host abstractions, detachable first-class capability packages | Strong contract implementation |
| Distribution framework | `weftale` (same version line) | Reads distribution profiles, statically prunes features at build time, generates `rpm.json` and signed artifacts | Strong contract implementation with hard gating |
| Editor framework | `weftale-studio` (standalone IDE repository) | Visual authoring IDE; invokes project-locked SDK preview and export | Consumes schemas and delegates to SDK |
| Extension shop | `weftale-extension-shop` (standalone repository) | Extension index, submission review flow, hosted trust anchor and offline root anchor (`Root v1`) | Consumes shop protocol and anchor specification |
| Server framework | `weftale-server` (standalone backend repository) | Account auth, cloud saves, online verification, and telemetry ingestion; fully disableable for offline use | Consumes networking and telemetry schemas |

## Repository Layout

- `schemas/`: authoritative JSON Schema 2020-12 definitions with Chinese semantics, `x-invariants`, and `x-error-codes`
- `conformance/`: shared valid and invalid golden vectors
- `tools/`: reference evaluators, schema/golden-vector self-check scripts, and documentation reference checks
- `test/properties/`: property tests built on `fast-check` for invariants and distribution closure
- `docs-site/`: VitePress source for architecture decisions (ADRs), core concepts, protocol specifications, governance, and site configuration

## Local Commands

```bash
pnpm install --frozen-lockfile
pnpm --dir docs-site install --frozen-lockfile
pnpm run check:schemas     # compile JSON Schemas and validate conformance vectors
pnpm run check:refs        # check docs/schema references, internal links, and content hygiene
pnpm run test:properties   # run fast-check property tests
pnpm run docs:build        # build the VitePress specification site
pnpm run check             # run all checks sequentially
pnpm run docs:dev          # start local documentation preview
```

## Licensing

- Original specification prose and architecture diagrams: `CC BY-SA 4.0` (see [`LICENSE`](LICENSE) and [`LICENSES/CC-BY-SA-4.0.txt`](LICENSES/CC-BY-SA-4.0.txt))
- JSON Schemas, golden test vectors, reference evaluators, self-check scripts, property tests, and original site code: `Apache-2.0` (see [`LICENSES/Apache-2.0.txt`](LICENSES/Apache-2.0.txt)) to keep downstream implementations free of copyleft concerns
- Bundled third-party fonts and libraries retain their original upstream licenses (see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md))
