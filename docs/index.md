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
    details: JSON Schema、黄金正反例向量、正文双向引用检查与 fast-check 属性测试共同构成单源真相门禁。
---

## 五域架构与文档重构对照图

![Weftale 架构与文档体系重构对比图](/diagrams/architecture-comparison.svg)

## 已落盘规范总览（第一批骨架 + Batch 2A 核心概念与运行时契约）

| 类别 | 规范文件 | 核心覆盖内容 |
| --- | --- | --- |
| **总纲与决策** | [ADR 索引](/adr/) · [ADR-0001](/adr/ADR-0001-five-domain-architecture) · [ADR-0002](/adr/ADR-0002-studio-ide-sdk-boundary) · [ADR-0003](/adr/ADR-0003-telemetry-contract-and-gating) | 五域仓库划分、Studio IDE SDK 委派边界、`telemetry` 默认关闭与裁剪定案 |
| **核心概念** | [四档分类](/concepts/classification) · [插槽与 policy](/concepts/slots-and-policy) · [信任与审计](/concepts/trust-and-audit) · [分发包与翻译层](/concepts/packages-and-translation) · [术语速查](/concepts/glossary) | 分类判据、删除测试、Mod 白名单、同 Realm 代价与知情权、协议中立原则 |
| **机器契约** | [RPM 名单](/specs/runtime/rpm) · [内部剧本 IR](/specs/runtime/script-ir) · [发行 Profile](/specs/distribution/profile) · [Studio SDK](/specs/editor/studio-sdk) · [遥测信封](/specs/telemetry/envelope) | 自动从 `schemas/*.schema.json` 转译渲染字段表、不变量与拒绝码 |
| **治理与验证** | [双层文档与迁移清单](/governance/documentation-tiers) · [规范演进规程](/governance/spec-evolution) · [属性测试与形式化](/formal/) | 契约仓 vs 表层文档站分界、Batch 2A/2B 拆解进度与验证流水线 |
