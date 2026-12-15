# 规范演进与自检流水线

为消除多仓库解耦带来的协议漂移（Spec Drift）与兼容地狱，`weftale-spec` 强制执行「**先定契约与向量，再改下游实现**」的规范演进规程。

## 一、变更流程

1. **架构边界变更（ADR）**：凡涉及仓库职责调整、模块隔离方向变化或重要默认安全红线调整，须新增 `docs-site/adr/ADR-XXXX-*.md` 经审核采纳。
2. **协议与不变量修改（Schema-first）**：
   - 先更新 `schemas/*.schema.json` 中的字段定义、`x-invariants` 与 `x-error-codes`；
   - 同步补充 `conformance/<suite>/{valid,invalid}/*.json` 黄金正反例向量；
   - 更新 `tools/evaluators/*.mjs` 参考判定器与 `test/properties/invariants.test.mjs` 属性测试；
   - 正文文档中通过 `<SchemaTable name="<schema-name>" />` 自动同步字段、不变量与错误码展示，手工 prose 只阐述上下文意图与取舍理由。

## 二、四道自动门禁（`pnpm run check`）

| 步骤 | 命令 | 校验目标 |
| --- | --- | --- |
| **1. Schema 与黄金向量** | `pnpm run check:schemas` | 编译所有 JSON Schema 2020-12 文件；核对每份 Schema 的标准拒绝码在 `conformance/*/invalid/` 达到 `100%` 覆盖，并验证正反例经 Ajv 与参考判定器输出结果完全一致 |
| **2. 双向引用与卫生** | `pnpm run check:refs` | 扫描 `docs-site/**/*.md`，确认文中 cited 的每个 `INV-*` 与错误码均真实存在于 `schemas/`、每个 Schema 均已通过 `<SchemaTable>` 渲染、站内链接与图片零断链，且零卫生违规 |
| **3. 随机化属性测试** | `pnpm run test:properties` | 借助 `fast-check` 生成数百上千组随机组合，验证分布裁剪闭包、跨字段不变量、`policy` 对四档分类的严格无关性以及遥测隐私红线 |
| **4. 文档站构建** | `pnpm run docs:build` | 全量构建 VitePress 站点，验证 Vue 组件与路由解析无误 |

## 三、下游仓库消费约定

- `weftale`、`weftale-studio`、`weftale-extension-shop` 与 `weftale-server` 均应在自身 CI 中锁定并拉取本仓 `schemas/` 与 `conformance/`，对照同一组黄金正反例校验实现一致性，确保生态长期演进不发生语义分叉。
