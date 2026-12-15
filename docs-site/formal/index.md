# 属性测试与未来形式化演进路线

在契约规范初期与核心结构尚在收口阶段，过度引入全量定理证明器容易让日常演进变慢。因此 `weftale-spec` 采取 **「工程级属性测试先行，核心状态机稳态后按需引入模型检验」** 的两阶段验证策略。

## 第一阶段（当前）：8 套 JSON Schema + 黄金向量 + `fast-check` 属性测试

对于「发行配置裁剪闭包」「单元四档客观分类与 `policy` 无关性」「RPM JCS 摘要与同步方法禁令」「Guard 准入 Fail-Closed」「剧本图静态与版本门禁」「自动变体预算与安全路径」以及「孤儿归属单调性与路径防泄漏」，手写示例用例往往覆盖有限。我们在 `test/properties/invariants.test.mjs` 中直接对参考判定器执行基于属性的随机测试（Property-Based Testing）：

- **优势 1（与真实代码零脱节）**：属性测试直接调用执行层参考判定器与 Ajv Schema，不存在「模型写一套、代码写另一套」的问题；
- **优势 2（自动炸出奇葩组合边界）**：`fast-check` 会自动构造数百组跨布尔开关矩阵、`custom`/`disabled` 商店配置、随机 `policy` 变体与篡改输入，并对反例自动收缩（Shrinking）到最小复现输入。
- 当前已覆盖的关键属性不变量包括：`INV-DIST-001` ～ `INV-DIST-009`、`INV-CLASS-001` ～ `INV-CLASS-005`、`INV-TEL-003` ～ `INV-TEL-004`、`INV-RPM-001` ～ `INV-RPM-005`、`INV-IR-001` ～ `INV-IR-007`、`INV-GUARD-001` ～ `INV-GUARD-005`、`INV-ASSET-001` ～ `INV-ASSET-004` 以及 `INV-ORPHAN-001` ～ `INV-ORPHAN-004`。

## 第二阶段（五域稳态后按需引入）：核心安全状态机单点引入 Quint

当 `weftale` 核心、`weftale-studio`、`weftale-extension-shop` 与 `weftale-server` 五域结构稳定、协议不再频繁大改之后，对于少数状态转移极端敏感的安全关键组件——例如：

- TOFU 信任锚点降级／吊销／轮换状态机与商店 `RegistryTrust` CAS/恢复；
- 双类插槽装载准入、`guard` 核验失败回滚与孤儿卸载／云端清理墓碑收敛性；

再在独立 `formal/` 子目录中提取出数十行纯状态机模型，使用 **Quint**（面向工程的 TLA+ 现代形式化规范语言）做有界模型检验或符号穷举，验证「绝无非法可达授权态」。
