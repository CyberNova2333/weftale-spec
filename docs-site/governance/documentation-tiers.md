# 双层文档分工与旧单文件文稿拆解清单

本规范确立 **Weftale 契约仓（`weftale-spec`）** 与 **主仓表层项目文档站（`weftale/docs-site`）** 的长期职责分界，彻底解决过去「面向玩家的入门站点混讲底层内核与签名原理」及「本机单文件设计文稿删改膨胀」的两大痛点。

## 双层文档边界对比

| 维度 | 契约与规范仓（`weftale-spec`，本仓） | 表层项目文档站（`weftale/docs-site`） |
| --- | --- | --- |
| **目标读者** | 框架核心开发者、一等／三方插件作者、工具链（IDE / 分发 / 商店 / 服务端）维护者 | 普通玩家、剧本与美术内容创作者、一般集成使用者 |
| **允许收录内容** | 架构总纲与边界（ADR）、概念与安全模型、JSON Schema、标准错误码、属性不变量、黄金测试向量 | 快速上手安装、示例运行、通俗概念浅解（包／皮肤／Profile 是什么）、常见操作步骤与高频 FAQ |
| **禁止混入内容** | 面向终端玩家的步骤教程、冗长软件安装排错指南 | 内核装载状态机、AOP 护栏原理、TOFU 与后量子验签算法内部细节、未开放内部槽位细则 |
| **原理引导方式** | 通过稳定锚点供外部引用，由 `SchemaTable` 自动渲染结构化契约 | 遇到边界与原理说明时，统一精简语言并提供外链跳转到 `weftale-spec` 对应规范页 |
| **演化历史机制** | Git 提交历史 + 分篇 ADR / RFC 状态流转 | 面向用户的变更日志与版本发布说明 |

## 旧单文件设计文稿净室拆解状态与清单

原有本机单文件设计文稿（通过原文删除线标注＋下附新文追加演进）已**冻结为本机只读历史档案**，不再继续追加新版本条文。其全部仍有效的通用框架规范已按净室原则完成拆解与机器契约化：

| 原文稿区段 | 目标迁入位置 | 当前迁移状态 | 拆解处理方式 |
| --- | --- | --- | --- |
| **第一部分 §1–§12** | `docs-site/concepts/` + [script-ir](/specs/runtime/script-ir) + `schemas/` | **已完成（Batch 2A）** | 四档分类、删除测试、双类插槽、写边与 `policy`、信任边界、知情权、包与翻译层、中立原则与剧本 IR 已完成净室迁移与 Schema 化 |
| **第二部分 §14（RPM）** | [RPM 规范](/specs/runtime/rpm) + `schemas/rpm.schema.json` | **已完成（Batch 2A）** | `rpm.json` 全量字段、JCS `manifestHash`、热更新边界与 `N-1` 版本窗口已纳入黄金向量与属性测试 |
| **附录 A（术语表）** | [核心术语速查](/concepts/glossary) | **已完成（Batch 2A）** | 融合五域新增术语形成统一词表 |
| **第二部分 §13、§17–§18、§21** | [plugin-model](/specs/runtime/plugin-model) | **已完成（Batch 2B）** | 沉淀 `L1–L11`、`PK1–PK4`、`§21` 命名收口，并将核心能力、可选插件与独立外围仓库边界按五域重组 |
| **第二部分 §15–§16（Guard 与签名/TOFU）** | [loader-and-guard](/specs/runtime/loader-and-guard) + [signing-and-tofu](/specs/security/signing-and-tofu) + `guard-admission.schema.json` | **已完成（Batch 2B）** | 双阶段 Guard、`loadManaged` 受管路径、`buildChannel` 硬边界、四态验签、`ML-DSA-65`/`SLH-DSA`、TOFU/UTS #39/SUI 与双源/商店信任存储完整 Schema 化 |
| **第二部分 §19–§20、§22（Asset / GC / 平台）** | [asset-pipeline](/specs/runtime/asset-pipeline) + [orphan-gc](/specs/runtime/orphan-gc) + [host-matrix](/specs/platform/host-matrix) + 2 套新 Schema | **已完成（Batch 2B）** | 五段管线、`.variants.json` V1、`M1`、`schema: 2` 归属登记、`boot:settled` / 云同步传播、Web vs Tauri `R1–R6` 与横屏响应基准完整落盘 |
| **附录 D（已裁定架构决策与有效 `TBD`）** | [ADR-0004](/adr/ADR-0004-same-realm-trust-boundary) – [ADR-0007](/adr/ADR-0007-n-minus-1-compatibility-and-slot-deprecation) + 上述规范正文 | **已完成（Batch 2B）** | 按同 Realm 边界、后量子锚点、`acgcore` WASM/隔离解码与 `N-1` 弃用生命周期归并为专题 ADR |
| **第三／四部分（§23–§33）与附录 B** | `docs-site/governance/` + 五域各自仓库 `AGENTS.md` | **已替代** | 原单仓阶段施工流水与协作规范由五域架构 ADR、规范演进流程与各仓库协作护栏替代（未竟业务端点可在各外域独立增量建 Schema） |

::: warning 严格排除清单（绝不迁入本仓或任何公开仓库）
1. 原文稿中的**历史已删去原文片段**及过程版本号流水记录；
2. 涉及**特定外部作品对照附录（原附录 C）**、特定战斗数值取证流水（原 `TBD 23`）及一切可反推外部具体作品的专有术语、数值对应表与规则别名；
3. 本机私有绝对路径、本地临时取证文件路径及一次性环境日志。
:::
