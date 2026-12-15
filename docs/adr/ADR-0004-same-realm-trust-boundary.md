# ADR-0004：同 Realm 信任边界、AOP 拦截与已知非隔离局限

- **状态**：已采纳（2026-12-15；合并原设计文稿 `§8.9`、`Q5`、`Q120` 与 `TBD 24`）
- **影响范围**：`KernelGuard`、`plugin`/`mod` 装载境界、安全文案与宣传合规红线

## 背景与问题

Weftale 将普通脚本扩展（`plugin`）与机制改写模块（`mod`）同宿主运行时装入同一个 JavaScript 执行域（Realm），以保持 `Cordis` 服务图协同与无跨进程序列化开销的舞台／剧本低延迟体验。然而随着系统引入双阶段 `Guard` 与 `KernelGuard` Cordis AOP 代理层，必须清晰划定**同 Realm 下哪些行为受守卫保护、哪些穿透途径无法从语言层面拦截**，避免误将「规则约束」宣传成「安全沙箱」。

## 架构裁定

### 1. 同 Realm 扩展仅提供「合作式 + AOP 写边防护」，不宣称物理隔离

- **实际已防护面**：
  1. Phase A 在装载期依据 RPM 校验契约、写边声明、签名及个人同意，输出不可变 `UnitPolicyGrant`（`allow` / `reject` / `pending`）；
  2. Phase B（`KernelGuard`）拦截守规单元通过 `unitCtx.get`、`intercept`、`provide`、槽位登记与受控服务方法发出的调用，`closed` 目标写入与未申请授权的写边均在 `O(1)` 同步查表中拦截，并对受托目标写边记审计（`AUDIT_TRUSTED_WRITE_ON` / `AUDIT_TRUSTED_WRITE_OFF`）。
- **明确不宣称已守护面（`TBD 24` 与 `§15.8` 实测结论）**：
  1. 在同一 JS Realm 内，若恶意代码借助未裁剪的 `ctx.root`、`ctx.registry` 对象引用、`Object.prototype` 原型链污染或直接 `eval` / `new Function`（浏览器开启对应执行放开时）绕开 `unitCtx`，**从纯语言技术上无法彻底阻断其在当前运行域内挂载新子树或直接调用内存引用**；
  2. 装载器对直接挂接在根上下文的异常子树仅做**观测留痕（Observability）**，并在写边授权入口拒绝来路不明的未声明调用方，**严禁在任何版本说明或规范文件中宣称同 Realm 插件／Mod 已被隔离或防逃逸**。

### 2. 纵深补齐手段

1. **安全状态物理／跨源迁出**：信任存储（`TrustStorage`）与凭据保险库（`Online Vault`）绝不寄存在同 Realm 内存或主壳同源存储（详见 [签名与信任存储](/specs/security/signing-and-tofu)）；安全关键 UI 免疫于一切资源包与外部渲染。
2. **高风险扩展强制作域迁移**：对于不需直接介入低延迟内环或自带陌生容器解析的扩展（`translate:codec@1`、第三方 `acgcore` 解码、`telemetry` 落盘适配器或未适配网络协议组件），通过清单标记 `isolatedOnly: true` 与 `exclusiveUnit: true` 强制退至无 DOM、无内核 `ctx` 引用的专用 Worker / 跨源沙箱执行，真正做到技术隔离。
3. **代码单元 release 强制签名与人工审计**：结合 `ML-DSA-65` 责任链与「Mod 必审」策略，将「恶意同 Realm 代码防护」转化为可追责的签名＋人工代码审查门禁，而非虚幻的运行期沙箱。

## 约束与验证要求

- 任意面向用户或开发者的 UI、文档与安全报告中，一旦涉及同 Realm 插件与 Mod，必须清晰标明「**同 Realm 合作式护栏＋签名审计**」，严禁将其表述为「安全沙箱」或「防篡改隔离容器」。
- 所有宣称具备隔离能力的扩展位置（如 `translate:codec@1`）必须在 Schema 与属性测试中校验 `unit.isolated === true`，未隔离运行直接拒绝装载（`GUARD_ISOLATION_REQUIRED`）。
