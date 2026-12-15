---
layout: home

hero:
  name: Weftale · 织叙
  text: 独立契约与五域规范仓
  tagline: Schema-as-Source · 分发期特性开放／封闭静态裁剪 · IDE 与运行时彻底解耦
  actions:
    - theme: brand
      text: 阅读五域架构总纲 (ADR-0001)
      link: /adr/ADR-0001-five-domain-architecture
    - theme: alt
      text: 查看发行配置 Profile 契约
      link: /specs/distribution/profile
    - theme: alt
      text: 浏览 ADR 决策索引
      link: /adr/

features:
  - title: 核心工具链同版本线
    details: 客户端框架与分发框架同属核心工具链，消费发行 Profile 在构建期静态裁除未授权特性并完成签名封装。
  - title: Studio IDE 彻底独立
    details: weftale-studio 按编程 IDE 定位独立建仓、绝不进入玩家成品，通过委派项目锁定 SDK 消除特性漂移。
  - title: 扩展商店与服务端按需装配
    details: weftale-extension-shop 与 weftale-server 各自独立演进，纯单机发行时可由 Profile 彻底从客户端剥离。
  - title: 自校验 + 属性测试防漂移
    details: 8 套 JSON Schema、87 份黄金正反例向量、正文双向引用检查与 fast-check 属性测试共同构成单源真相门禁。
---

## 五域架构与文档重构对照图

![Weftale 架构与文档体系重构对比图](/diagrams/architecture-comparison.svg)

## 已落盘规范总览（核心概念、运行时／安全／发行规范与专题 ADR）

| 类别 | 规范文件 | 核心覆盖内容 |
| --- | --- | --- |
| **总纲与 ADR** | [ADR 索引](/adr/) · [ADR-0001](/adr/ADR-0001-five-domain-architecture) · [ADR-0002](/adr/ADR-0002-studio-ide-sdk-boundary) · [ADR-0003](/adr/ADR-0003-telemetry-contract-and-gating) · [ADR-0004](/adr/ADR-0004-same-realm-trust-boundary) · [ADR-0005](/adr/ADR-0005-post-quantum-signing-and-trust-anchors) · [ADR-0006](/adr/ADR-0006-acgcore-wasm-and-isolated-codecs) · [ADR-0007](/adr/ADR-0007-n-minus-1-compatibility-and-slot-deprecation) | 五域边界、IDE 委派、遥测裁剪、同 Realm 代价、后量子验签、`acgcore` WASM 隔离、`N-1` 兼容窗口与槽位弃用 |
| **核心概念** | [四档分类](/concepts/classification) · [插槽与 policy](/concepts/slots-and-policy) · [信任与审计](/concepts/trust-and-audit) · [分发包与翻译层](/concepts/packages-and-translation) · [术语速查](/concepts/glossary) | 分类判据、删除测试、Mod 白名单、同 Realm 代价与知情权、协议中立原则 |
| **运行时与安全规范** | [大插件与能力清单](/specs/runtime/plugin-model) · [RPM 名单](/specs/runtime/rpm) · [装载管线与 Guard](/specs/runtime/loader-and-guard) · [签名链与 TOFU](/specs/security/signing-and-tofu) · [内部剧本 IR](/specs/runtime/script-ir) · [Asset 管线与变体](/specs/runtime/asset-pipeline) · [孤儿追踪与 GC](/specs/runtime/orphan-gc) | 大插件/子插件规则、统一命名、双阶段 Guard、后量子与双源信托、五段资源管线、`boot:settled` 与归属登记 `schema: 2` |
| **发行、平台与外域** | [发行 Profile](/specs/distribution/profile) · [双端平台矩阵](/specs/platform/host-matrix) · [Studio SDK](/specs/editor/studio-sdk) · [遥测信封](/specs/telemetry/envelope) | 特性裁除闭包、Web 基线 vs Tauri 扩展 `R1–R6`、Studio SDK 委派接口与零 PII 遥测契约 |
| **治理与验证** | [双层文档与迁移清单](/governance/documentation-tiers) · [规范演进规程](/governance/spec-evolution) · [属性测试与形式化](/formal/) | 契约仓 vs 表层文档站分界、旧文稿完整迁移清账与 8 套自动化 Schema / PBT 门禁 |
