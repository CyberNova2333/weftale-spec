# ADR-0006：`acgcore` 同源 WASM、隔离编解码器与在线翻译会话周期

- **状态**：已采纳（2026-12-15；归并 `Q23/R-03`、`Q48`、`Q52`、`Q66` 与在线内存 `M1` 裁定）
- **影响范围**：`weftale` 内核、`acgcore` Rust crate、`translate@1`、隔离 `codec` 插件及发行 CSP 策略

## 背景与问题

视觉小说引擎经常面临用户自备的多形态归档展开（`DEFLATE` / `STORE`）、专用格式容器转码以及音频流离线解码等二进制繁重逻辑：
1. 若纯用手写 JS 解析复杂字节流，不仅性能弱，且容易在 Web 与 Native 两端因字节流边界差异出现行为漂移；
2. 若允许第三方脚本以原生 C/Rust FFI 或直接在主 Realm 中承载陌生文件解析，会放大攻击面并破坏 `R1/R3` 的「纯浏览器完整基线」原则；
3. 在线直接试玩译本/转换结果时，传统方案强迫先落盘再手动导入，体验割裂且易在硬盘留下未收口的临时脏目录。

## 架构裁定

### 1. Rust crate `acgcore` 同源双目标编译（Native + `wasm32`）

- 仓库内部建立通用、与一切特定外部作品完全无关的 Rust crate **`acgcore`**，承接标准化二进制容器展开（如仅限受控算法 `STORE`/`DEFLATE`、严格遵守 `100:1` 解压比防炸弹上限的归档工具）与通用多媒体字节转码（如独立实现符合许可证兼容要求的音频帧转 PCM 算法，并直接与对照标准工具逐样本核对精度）。
- **硬约束（`Q23 / R-03`）**：`acgcore` 及其全部直接/传递依赖**严禁假设存在 `tokio`、`std::fs` 或操作系统多线程**；同一份源码必须无条件编译至 **`wasm32` 目标**供浏览器端调用，并打包进独立安全容器运行（主页面严格的 CSP 不放行泛化的 `wasm-unsafe-eval`）。

### 2. 强制跨 Realm 隔离的翻译 `codec`

- 清单登记了 `translate:codec@1` 的单元必须声明 `isolatedOnly: true` 与 `exclusiveUnit: true`，**绝不可与主 Realm 逻辑混在同一个执行单元里**（若扩展既要解码又要改主玩法，须拆成同一个分发包 `bundle` 下的两个子单元）。
- **T3 原生字节隔离信道**：Worker 内既无 Cordis `ctx`，也无 DOM 与直接网络存取；需要读取用户选定的本地文件或目录时，必须按普通准入规则申请受控 T2 能力 `caps:fs-read`，由主 Realm 代表 Worker 按「本次获准输入目录 + 累计读写与墙钟预算」逐条代读转发，**Worker 自己永不持有文件路径或原始文件句柄**。
- **预算熔断与非信任产出**：默认墙钟 `30` 分钟、输入 `1 GiB`、输出 `1 GiB`（允许重试调高到 240 分钟 / 8 GiB）；一旦超出即刻强杀隔离 Worker、清理本次暂存并发 `translate:on-failed` / `TRANSLATE_BUDGET_EXCEEDED`。转换输出的标准数据包／资源包**不因来自隔离 `codec` 而自动获得高信任或自动装载权**，仍须走完整四态准入与 TOFU 核对。

### 3. `M1` 在线内存翻译会话生命周期（`KernelOnlineSession`）

- 除离线写盘（Tauri 落入应用数据 `packs/` 暂存原子改名、浏览器落入 OPFS，启动时统一清理未提交残余目录）外，内置 `translate:emitter@1` 的 `memory` 条目允许在线模式生成封存的内存 `DirectorySource`。
- 为严格遵守 `A1（无特例入口）` 与 `L1（不互传闭包）`：
  1. 引导协调器（`boot`）分别从控制面取得 `PreparedOnlineTranslation` 与 `KernelControl.openOnlineSession(...)`；
  2. Kernel 依据运行时真实生效 `codec` 条目记录在其 `fiber` 下创建子作用域，封装后的内存包直接复用标准目录阅读器、`Asset` 来源栈与常规 Guard / TOFU 核验，**绝不创造私有 `memory:` 方案或越权入口**；
  3. 会话结束或父 `codec` 作用域卸载时，首先阻止新产包发布并取消未决装载，随后按内部持有的真实单元票据**逆序精确卸载仍属于本次会话且未被外部替代的单元**，待会话彻底 `closed` 后立刻清零释放内存文件表。

## 退化与不变量保证

- 当任意目标平台缺失必需 Worker/WASM 隔离条件时，准入器直接以 `GUARD_ISOLATION_REQUIRED` 或 `GUARD_CAP_UNAVAILABLE` 拒绝，绝不退回在主页面以不安全状态硬跑解码代码（**R2** / **S1**）。
