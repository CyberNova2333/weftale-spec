# 单元四档分类与写边判据

Weftale 内核依据包内容角色与声明写边（Write Edges），将所有外部加载单元严格划分为四个客观档次：**数据包（`datapack`）**、**资源包（`resourcepack`）**、**插件（`plugin`）** 与 **Mod（`mod`）**。

## 核心铁律

1. **写边是区分插件与 Mod 的唯一依据**（`INV-CLASS-001`）：写边指代码单元清单 `writes` 中声明的三类外向改写能力——`hooks`（挂接机制槽位）、`intercepts`（拦截或替换既有服务行为）与 `isolateProvides`（在隔离命名空间注册提供能力）。三类皆空且可执行的单元（即使在 `writes.invokes` 中预声明了需要装载期授权的受控 `trusted` 服务方法调用）客观判为 `plugin`；三者任一非空且可执行的单元客观判为 `mod`。
2. **`policy` 永不决定分类**（`INV-CLASS-002`）：准入策略对象 `policy` 只裁决「该单元是否被放行执行写边／调用受控方法」，绝对不得参与计算单元属于哪一个档次。同一份清单不管采用宽松策略还是严格拒绝策略，算出的 `computedKind` 必须完全一致。
3. **非代码包零代码与零调用红线**（`INV-CLASS-004`）：`data` 与 `resource` 载体角色绝不允许携带可执行代码（`hasExecutableCode` 必须为 `false`）或声明任何写边及受控服务 `invokes`，违者以 `GUARD_CODE_IN_NON_CODE_PACK` 拒绝；而声明为 `plugin` / `mod` 的单元必须具备可执行代码（`INV-CLASS-005`，违者以 `GUARD_MISSING_CODE_FOR_CODE_UNIT` 拒绝）。
4. **自报与实算一致校验**（`INV-CLASS-003`）：单元清单 `declaredKind` 与判定器计算出的 `computedKind` 不符时，准入管线立即以 `GUARD_CLASSIFICATION_MISMATCH` 拒绝装载。

## 契约字段、不变量与错误码（由 Schema 自动生成）

<SchemaTable name="unit-classification" />

## 延伸规范

- 数据包与资源包的「删除测试」、双类插槽与 `policy` 权限模型见 [插槽、策略与依赖级联](/concepts/slots-and-policy)。
- 同 Realm 扩展代码的真实技术边界见 [信任边界、审计模型与知情权](/concepts/trust-and-audit)。
