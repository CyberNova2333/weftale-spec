---
layout: home

hero:
  name: Weftale Spec
  text: Standalone Architecture & Contract Hub
  tagline: Schema-as-Source · Five-domain boundaries · Static capability pruning · Conformance vectors
  actions:
    - theme: brand
      text: Chinese Specification Home
      link: /
    - theme: alt
      text: Five-Domain ADR (ZH)
      link: /adr/ADR-0001-five-domain-architecture
    - theme: alt
      text: Distribution Profile Spec (ZH)
      link: /specs/distribution/profile
    - theme: alt
      text: Weftale User Docs
      link: https://docs.cbnv.me/weftale/en/

features:
  - title: Single Source of Truth (Chinese Authoritative)
    details: Detailed ADRs, core concepts, runtime contracts, and security baselines are maintained exclusively in Simplified Chinese so no normative rule drifts across translations.
  - title: Machine-Verified Schemas & Golden Vectors
    details: Eight JSON Schema 2020-12 specifications drive automatic documentation tables (SchemaTable), 87 golden valid/invalid fixtures, and fast-check property suites.
  - title: Clean-Room & Permissive Implementation Licensing
    details: Specification prose and diagrams are licensed under CC BY-SA 4.0, while JSON Schemas, conformance vectors, evaluators, and scripts use Apache-2.0 with zero copyleft contagion onto clean-room implementations.
  - title: Strict Separation from User Docs
    details: Player onboarding, tutorials, and FAQs live in weftale/docs-site (https://docs.cbnv.me/weftale/), leaving weftale-spec focused strictly on engine, plugin, IDE, shop, and backend engineering contracts.
---

::: info Single Authoritative Language Policy
All full normative specifications, Architectural Decision Records (`ADR-0001`–`ADR-0007`), `INV-*` invariant tables, and standardized rejection code explanations in `weftale-spec` are authored solely in Simplified Chinese. Machine-readable identifiers in JSON Schemas, test vectors, and evaluators are written in ASCII/English. For player- and creator-facing documentation in English, see the [Weftale User Guide](https://docs.cbnv.me/weftale/en/).
:::

## Direct Index to Authoritative Sections (Chinese)

| Domain | Authoritative Pages | Coverage |
| --- | --- | --- |
| **Five-Domain ADRs** | [ADR Index](/adr/) · [ADR-0001](/adr/ADR-0001-five-domain-architecture) · [ADR-0002](/adr/ADR-0002-studio-ide-sdk-boundary) · [ADR-0003](/adr/ADR-0003-telemetry-contract-and-gating) · [ADR-0004](/adr/ADR-0004-same-realm-trust-boundary) · [ADR-0005](/adr/ADR-0005-post-quantum-signing-and-trust-anchors) · [ADR-0006](/adr/ADR-0006-acgcore-wasm-and-isolated-codecs) · [ADR-0007](/adr/ADR-0007-n-minus-1-compatibility-and-slot-deprecation) | Five-domain repository boundaries, IDE SDK delegation, telemetry gating, same-realm trust costs, post-quantum signatures, isolated WASM codecs, and `N-1` slot deprecation |
| **Core Concepts** | [Unit Classification](/concepts/classification) · [Slots & Policy](/concepts/slots-and-policy) · [Trust & Audit](/concepts/trust-and-audit) · [Packages & Translation](/concepts/packages-and-translation) · [Glossary](/concepts/glossary) | Four-tier unit rules, deletion test, Mod write allowlists, and neutral protocol translation |
| **Runtime & Security** | [Plugin Model](/specs/runtime/plugin-model) · [RPM v1](/specs/runtime/rpm) · [Loader & Guard](/specs/runtime/loader-and-guard) · [Signing & TOFU](/specs/security/signing-and-tofu) · [Script IR v1](/specs/runtime/script-ir) · [Asset Pipeline](/specs/runtime/asset-pipeline) · [Orphan GC](/specs/runtime/orphan-gc) | Root plugin allowlists, two-stage guard admission, `ML-DSA` / `SLH-DSA` trust anchors, Script Graph IR, `.variants.json`, and `boot:settled` orphan GC |
| **Distribution & External Domains** | [Distribution Profile](/specs/distribution/profile) · [Host Matrix](/specs/platform/host-matrix) · [Studio SDK](/specs/editor/studio-sdk) · [Telemetry Envelope](/specs/telemetry/envelope) | Compile-time module pruning closures, Web vs Tauri `R1–R6` capabilities, IDE SDK delegation, and zero-PII telemetry contract |
| **Governance & Self-Checks** | [Documentation Tiers](/governance/documentation-tiers) · [Spec Evolution](/governance/spec-evolution) · [Formal & Properties](/formal/) | Two-tier documentation split, Schema-first evolution workflow, and automated verification pipeline (`pnpm run check`) |
