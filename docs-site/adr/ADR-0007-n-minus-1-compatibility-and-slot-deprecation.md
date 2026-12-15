# ADR-0007：`N-1` 版本兼容窗口与实现位弃用审计生命周期

- **状态**：已采纳（2026-12-15；归并 `§14.7 V1–V5`、`Q13`、`Q21/R-01`、`Q126` 与 `TBD 20`）
- **影响范围**：`rpm.schema.json`、`contract.ts` 声明规范、Loader 兼容窗口判断与 Studio 校验器

## 背景与问题

一旦 Weftale 允许社区作者发行剧本包、插件与 Mod，框架必须平衡「内部核心能够持续演进、重构或淘汰陈旧扩展槽」与「避免小幅更新就大面积破坏既有内容生态」之间的矛盾。同时，如果在尚未完全定稿前仓促锁定实现位命名，或一旦上线就悄悄删掉槽位导致老插件崩溃，都会严重损害契约公信力。

## 架构裁定

### 1. 五项版本兼容铁律（`V1–V5`）

| 代号 | 约束条款 | 适用域 |
| --- | --- | --- |
| **V1** | 每次仅保障一个主版本回溯的 **`N-1` 兼容窗口**：若框架大插件契约现行主版本为 `N`，则同时承接针对 `N` 与 `N-1` 主版本编写的包体；演进至 `N+1` 时，原 `N-2` 契约正式退场 | 全部运行时大插件契约 |
| **V2** | 扩展 `targets` 声明的依赖大插件主版本范围由准入器依当前 RPM `rootPlugins[].contract` 执行区间校验，落于 `[current - 1, current]` 外立即拒绝（`GUARD_CONTRACT_INCOMPATIBLE`） | Mod 与强依赖插件 |
| **V3** | **实现位只增不删原则（含 `R-01` 窗口期例外）**：从未交付发布、且从未被任何已发布外部单元引用过的实现位，允许在主线内部直接改名收敛；一旦已随版本交付或进入公开引用，**严禁直接删除或破坏性改名**，必须走完整 `N-1` 弃用窗口 | `kind === "registry"` 实现位 |
| **V4** | 数据包与资源包须显式声明兼容 `ir: "^<major>"`（`schema` / IR 版本范围），装载前先核对版本再解包检查结构 | `datapack` / `resourcepack` |
| **V5** | **低版本拒绝高主版本**：老版本的 `weftale` 运行时或 `weftale-studio`（经 SDK）遇到主版本更高的剧本 IR 时，必须确定性拒绝并报 `GUARD_IR_UNSUPPORTED`，**绝不猜测字段或静默降级打开** | 运行时与编辑器双端 |

### 2. 实现位弃用与非拒绝审计细则（`Q126 / TBD 20`）

当框架在主版本 `N` 决定用更合理的新实现位取代旧实现位时，必须遵守以下可机器验证的生命周期：

1. **契约与 RPM 同步透传**：
   - 在源 `contract.ts` 的 `ImplSlotDecl` 上标明 `deprecated: true`，可附可选 `replacedBy: "<domain>:<slot>@<major>"` 与 `deprecatedSince: "<domain>@<major>"`；
   - 未标 `deprecated: true` 却填上述元数据、仅在 `mechanism` 插槽误标、或 `replacedBy` 指向自身或不存在/同样被弃用的目标槽位时，由**构建扫描与 `rpm.schema.json`（`INV-RPM-004` / `RPM_DEPRECATED_SLOT_INVALID`）在编译期直接拒绝**；
   - 三者一并固化于 `RpmSlot` 并被 RFC 8785 JCS `manifestHash` 封缄保护。
2. **`N` 与 `N+1` 兼容期内完整保留可用性**：
   - 在弃用起始主版本 `N` 及其后的 `N+1` 过渡期，标记为 `deprecated: true` 的实现位**继续全功能运行**（不阻断装载，不新增安全关键 UI 阻塞提示），保证老版本合规扩展开箱可用。
3. **非拒绝审计码（`AUDIT_DEPRECATED_SLOT`）**：
   - 当扩展向仍处于兼容窗口内的弃用实现位成功注册时，装载器为每个「`unitId × slot`」对记一条审计日志 `AUDIT_DEPRECATED_SLOT`（携带 `target`、`action: impl.register:<slot>` 及可选 `replacedBy` / `deprecatedSince`），同时输出结构化控制台预警与内置日志记录；
   - **硬性区分**：该审计码绝不计入「准入拒绝」统计，直到框架跨过完整 `N-1` 窗口到达 `N+2` 主版本时，方可将已弃用的实现位正式移除。

## 相关规范与机器门禁

- 自动化约束已写入 [rpm.schema.json](/specs/runtime/rpm) 的 `INV-RPM-004` 与 `RPM_DEPRECATED_SLOT_INVALID`，并由 `fast-check` 与黄金测试向量持续守护回归。
