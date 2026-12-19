# Weftale · 织叙 — 契约与规范仓 (`weftale-spec`)

[English](README.en.md) | 简体中文

在线规范站：<https://docs.cbnv.me/weftale-spec/>

本仓库是 **Weftale · 织叙** 五域架构的独立底层契约与设计规范仓库，面向框架维护者、插件作者与工具链开发者，作为跨仓共享的**唯一架构与协议事实源**。面向玩家与内容创作者的上手指南与通俗说明保留在主仓表层文档站，不再在本仓库混写。

## 五域架构定位

| 职责域 | 仓库归属 | 职责摘要 | 与契约仓关系 |
| --- | --- | --- | --- |
| **契约与规范** | `weftale-spec`（本仓） | 概念模型、协议 Schema、ADR/RFC、黄金向量、属性测试 | 唯一真相源 |
| **客户端框架** | `weftale`（Workspace 核心） | 最小通用内核、双端宿主抽象与可剥离一等能力包 | 强契约实现 |
| **分发框架** | `weftale`（Workspace 同版本线） | 读取发行 Profile，在构建期静态裁剪特性、生成 `rpm.json` 与签名产物 | 强契约实现 + 硬门禁裁剪 |
| **编辑器框架** | `weftale-studio`（独立 IDE 仓） | 可视化创作 IDE；不进入玩家成品，调用工程锁定 SDK 预览与导出 | 消费 Schema + 委派 SDK |
| **扩展商店** | `weftale-extension-shop`（独立仓） | 扩展索引、提单审核流、托管信任源与离线根锚点（`Root v1`） | 消费商店协议与锚点规范 |
| **服务端框架** | `weftale-server`（独立后端仓） | 账号鉴权、云存档、在线校验与遥测接收后端（纯单机可彻底关闭） | 消费联网 / 遥测 Schema |

## 目录结构

- `schemas/`：JSON Schema 2020-12 权威定义（附带中文语义、不变量 `x-invariants` 与错误码 `x-error-codes`）
- `conformance/`：跨仓共享的合法正例与预期拒绝对照黄金向量
- `tools/`：参考判定器、Schema／黄金向量自检脚本与正文双向引用校验脚本
- `test/properties/`：基于 `fast-check` 的核心不变量与裁剪闭包属性测试
- `docs-site/`：按主题拆分的架构决策（ADR）、核心概念、协议规范、治理约定与独立 VitePress 浏览站源码

## 本地命令

```bash
pnpm install --frozen-lockfile
pnpm --dir docs-site install --frozen-lockfile
pnpm run check:schemas     # 编译全部 JSON Schema 并校验 conformance 正反例黄金向量
pnpm run check:refs        # 核对 docs-site 引用与 Schema 不变量/错误码一致、断链与内容卫生
pnpm run test:properties   # 运行 fast-check 属性测试
pnpm run docs:build        # 构建 VitePress 规范浏览站
pnpm run check             # 一次串行执行以上全部检查
pnpm run docs:dev          # 本地启动规范站开发预览
```

## 开源许可说明

- 原创规范正文与原创架构图：`CC BY-SA 4.0`（见 [`LICENSE`](./LICENSE) 与 [`LICENSES/CC-BY-SA-4.0.txt`](./LICENSES/CC-BY-SA-4.0.txt)）
- JSON Schema、黄金测试向量、参考判定器、自检脚本、属性测试与原创站点代码：`Apache-2.0`（见 [`LICENSES/Apache-2.0.txt`](./LICENSES/Apache-2.0.txt)），确保下游实现代码无 copyleft 传染顾虑
- 随附第三方字体与脚本库保留各自原始许可（见 [`THIRD_PARTY_NOTICES.md`](./THIRD_PARTY_NOTICES.md)）

---

## English Summary

`weftale-spec` is the standalone, machine-verifiable specification and contract hub for the five-domain **Weftale** architecture (`weftale` Client Runtime + Distribution Framework, `weftale-studio` IDE, `weftale-extension-shop`, and `weftale-server`).

- **Schemas & Conformance (`schemas/`, `conformance/`)**: JSON Schema 2020-12 definitions, invariant annotations (`INV-*`), error codes, and golden valid/invalid vectors — **Apache-2.0**.
- **Reference Evaluators, Reference Checks & Property Tests (`tools/`, `test/properties/`)**: self-verifying pipeline (`pnpm run check`) combining Ajv validation, doc-to-schema reference checks, and `fast-check` property-based testing — **Apache-2.0**.
- **Specification Prose & Diagrams (`docs-site/**/*.md`, `docs-site/public/diagrams/`, `README.md`)**: modular architectural docs and ADRs rendered with VitePress — **CC BY-SA 4.0** (bundled fonts & third-party libraries keep their original upstream licenses per `THIRD_PARTY_NOTICES.md`).
