# 装载管线与双阶段 Guard 规范

本文净室沉淀原设计文稿 `§15` 与 `TBD 2–3`、`Q120` 的现行架构契约，定义扩展单元从进入装载管线到运行期受控调用的全链路准入语义。关于同 JS Realm 边界的已知前提与限制，另见 [信任边界与审计](/concepts/trust-and-audit) 与 [ADR-0004](/adr/ADR-0004-same-realm-trust-boundary)。

## 一、双阶段协同定位（Q120 修订模型）

`Guard` 不是常驻扩展服务、不开放任何机制插槽，而是由 **Phase A 装载期纯函数编译器** 与 **Phase B 内核级 Cordis AOP 代理层** 协同构成的内置门禁：

| 阶段 | 触发时机 | 持有状态与职责 | 性能与异步红线 |
| --- | --- | --- | --- |
| **Phase A（纯函数策略编译器）** | 启动检验 RPM 或每次单元装载（`boot` 与外部四档包走同一函数） | 读取一次宿主信任快照、清单与环境状态，计算三态裁决（`allow`/`reject`/`pending`），并输出不可变 `UnitPolicyGrant` | 保持严格无状态纯函数（**G3**）；不缓存历史判决，不自行访问信任库 |
| **Phase B（`KernelGuard` AOP 代理）** | 随 Cordis 入口（`internal/get`、`unitCtx.get`、`intercept`、`provide`）及受控方法调用触发 | 消费 Phase A 产出的不可变 `UnitPolicyGrant`，在微秒级内存查表中同步拦截未经授权的写边与方法调用 | **零轮询、零阻塞等待**；仅显式声明 `async: true` 的 `ask-on-use` 方法允许在首次调用时暂停 `Promise` 并请求独立信任页提权（`INV-RPM-003`） |

## 二、标准装载管线与商店受管路径（§15.3）

```mermaid
flowchart TD
  A["① 清单解析与完整字节核验"] --> B["② 版本窗口求解 (N-1)"]
  B --> C["③ 四态签名核验"]
  C --> D["④ Phase A Guard 准入判定"]
  D -->|"确定性拒绝 (fail-closed)"| X["拒绝 + 写入 guard:report（无参照值）"]
  D -->|"待用户裁决 (G7)"| Y["装载器挂起 + 唤醒安全关键 UI (G8)"]
  Y -->|"用户拒绝"| X
  Y -->|"用户批准 / 允许"| M{"装载来源通道？"}
  M -->|"普通本地 / 内置 / 在线会话"| E["⑤ 构造 isolate / 代理上下文"]
  M -->|"受管 ZIP (KernelControl.loadManaged)"| L["消费一次性 ManagedLoadLease + 复核事实快照"]
  L --> S["导入／挂载前同步断言 (importModuleGuarded)"]
  S -->|"校验失效 / 超时 / 撤销"| DSK["原生等待 host.module.discard 清理暂存"] --> X
  S --> E
  E --> F["⑥ 按拓扑挂载（写入 registry 或登记实现位）"]
  F --> G["⑦ 装载后核验 (Post-Check)"]
  G -->|"异常 / 声明与行为不符"| U["整子树卸载 + LOADER_POST_CHECK_FAILED"]
```

### 受管装载与独占清理约束（商店接入语义）

1. **受管专有控制面**：仅面向 `boot` 与内置受信协调者的 `KernelControl.loadManaged(bytes, permit)` 接受完整原生 `ZIP` 字节流（首个 `await` 前核验上限 ≤ 256 MiB 并拒绝共享可变内存 `SharedArrayBuffer`），使用内置阅读器实算 `zipHash` 与全部子单元 `ManagedUnitFact`，禁止采信调用方或远端自报清单摘要。
2. **一次性租约与并发互斥**：`ManagedLoadBinding.authorize(permit, facts)` 消费一次性许可并返回含同步 `assertCurrent()` 与异步 `recheck()` 的 `ManagedLoadLease`；调用方必须在真实执行锁下 `await` 全流程完成。任何一步同步检查失败（含 Tauri 环境下 `importModuleGuarded` 在原生暂存就绪后、`import()` 前的最后门禁）必须先执行清理——桌面端经受来源与口令双校验的 `host.module.discard`（`Callers::Shell` / `Channel::Release`，仅接受精确匹配的本地 `64` 位小写十六进制 `.js` URL）原子删除暂存模块后方能退出。
3. **无绕过通道**：受管装载仅可在系统固定初始受信 `host:backend@1` 上完成，禁止将已切换的第三方后端带入受管流程（否则以 `LOADER_MANAGED_UNSUPPORTED` 拒绝）；受管隔离 `codec` 的 Worker 延后启动在此路径亦显式拒绝，直至完整受控运行时就位。

## 三、Guard 自身硬约束 `G1–G8`

| 编号 | 规则定义 |
| --- | --- |
| **G1** | Guard 内建于 `Kernel` 核心之中，入口字节与构建签名登记于 RPM，同根骨架一体焊死 |
| **G2** | 无机制插槽，对外接口全部 `closed`；Phase A 规则集仅在内核初始化阶段通过静态配置 `guardRules` 组装，任何扩展单元不可修改护栏规则 |
| **G3** | 判定阶段为纯函数；信任快照必须由装载器在每次裁决（含运行期按需提权写入后的二次校验）前通过宿主绑定读入一次并传入，Guard 与 `KernelGuard` 严禁直连存储或跨单元复用快照 |
| **G4** | **Fail-Closed 默认拒收**：凡缺失参照值、无法读到清单哈希、签名解析歧义或状态不确定，一律裁决为拒绝（`GUARD_INDETERMINATE`） |
| **G5** | 只读报告服务 `guard:report` 仅面向装载器与框架内置受托 UI 开放，**绝不对四档扩展单元 `provide` / `inject`**；可记录单元 ID、理由码／审计码、时间戳及可选目标节点，禁止落入比对参照明文 |
| **G6** | **禁止向被拒单元泄漏参照细节**：返回给调用方／单元的失败回执仅含标准化原因码与笼统类别文案，不得反馈「与哪位已有发布者冲突」「官方白名单还缺哪些方法」等枚举辅助信息 |
| **G7** | 裁决严格划分三态：**`allow`（放行）** / **`reject`（拒绝）** / **`pending`（待用户裁决）**；**只要存在任一确定性拒绝条件，直接终止为 `reject`，绝不允许携带错误包体进入用户弹窗**（`INV-GUARD-004`） |
| **G8** | `pending` 挂起状态机归属**装载器（Loader）**，由装载器驱动安全关键 UI 并等待结果后重跑判定；Guard 本身不保存挂起队列 |

## 四、`buildChannel` 编译期渠道边界与调试接口防线（§15.7）

Guard 与业务脚本同在 JS 执行域内，因此**发布构建不能依赖 JS 运行期 `if (debug)` 判断来守护原生调试后门**：

1. **构建期静态剥离**：`buildChannel`（`'release' | 'debug'`）在编译期通过打包器常量注入，依赖死代码消除剔除调试模块；构建产物扫描若检出调试挂载标识则构建立即失败（`INV-DIST-009` 相关门禁）。
2. **启动根钉定**：Web 启动器内嵌构建期 `MANIFEST_HASH` 与 `BUILD_CHANNEL` 自检 `rpm.json` 与 `rootPlugins[].entryHash`；Tauri 构建脚本将同组常量焊入 Rust 二进制，前后端握手一致后方才放行受保护路由。
3. **宿主防线优于 JS 守卫**：在 `release` 构建中，所有调试向宿主 IPC 与原生端口在 Rust 侧直接借助编译特性裁剪——handler 根本未编译／未注册，请求返回与「未知随机命令」逐字节一致的标准未知命令错误；调试扩展单元申请 `caps:debug-*` 时在 release 下则直接因能力不存在触发 `GUARD_CAP_UNAVAILABLE` 拒载。

## 五、准入错误码、Loader 状态码与审计码分层

| 类别 | 触发位置与职责 | 是否阻止或计入拒绝 | 典型编码说明 |
| --- | --- | --- | --- |
| **Guard 拒绝码（`GUARD_*`）** | 启动完整性、四态签名、名称欺骗、策略/写边/预算/隔离/`sui` 越界 | **阻止装载并记入 `guard:report`** | 见下方 Schema 自动生成全表 |
| **Guard 待决码（`GUARD_PUBLISHER_UNLISTED` / `GUARD_PUBLISHER_KEY_CONFLICT` / `GUARD_UNSIGNED_UNAPPROVED` / `GUARD_CONSENT_REQUIRED`）** | 合法但未在官方清单内、TOFU 同名异钥、未签名包变更、T2/按需敏感操作 | **挂起等待用户弹窗裁决（G8）** | 见下方 Schema 自动生成全表 |
| **Loader 流程码（`LOADER_*`）** | 清单/哈希损坏、SemVer 失败、装载中被卸载、章节成环、用户拒签、装载后校验异常、受管租约失效 | **中止或卸载当次单元** | `LOADER_MANIFEST_INVALID`、`LOADER_VERSION_UNSATISFIED`、`LOADER_USER_DECLINED`、`LOADER_POST_CHECK_FAILED`、`LOADER_REGISTRY_CYCLE`、`LOADER_UNLOADED`、`LOADER_MANAGED_DENIED`、`LOADER_MANAGED_UNSUPPORTED` |
| **非拒绝审计码（`AUDIT_*`）** | `trusted` 目标写边生效/摘除、向未过 `N-1` 的 `deprecated: true` 实现位登记实现 | **放行并审计留痕（不计入准入拒绝）** | `AUDIT_TRUSTED_WRITE_ON`、`AUDIT_TRUSTED_WRITE_OFF`、`AUDIT_DEPRECATED_SLOT` |
| **运行期终止码** | 剧本遇未登记必选指令或翻译作业耗尽资源上限 | **终止当前作业或剧本（不入 `guard:report`）** | `SCRIPT_UNKNOWN_COMMAND`、`TRANSLATE_BUDGET_EXCEEDED` |

> [!IMPORTANT]
> 本仓库不宣称 Guard 能防止同 Realm 扩展代码利用未裁剪 `ctx.root`、`ctx.registry` 或 JS 原型链发起的绕过攻击；此类边界约束详见 [ADR-0004 同 Realm 信任边界](/adr/ADR-0004-same-realm-trust-boundary)。

## 六、契约字段、不变量与完整 `GUARD_*` 错误码（由 Schema 自动生成）

<SchemaTable name="guard-admission" />
