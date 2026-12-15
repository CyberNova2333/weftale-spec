# 架构决策记录（ADR）索引

本目录按专题沉淀 **Weftale · 织叙** 五域架构下仍然生效的关键架构裁定，取代原单文件文稿按时间序号追加的附录记录模式。历史过时内容不再保留在现行规范正文中，所有演进由 Git 提交历史与 ADR 状态字段追踪。

## 现行决策总表

| 编号 | 标题 | 状态 | 核心结论摘要 |
| --- | --- | --- | --- |
| [ADR-0001](./ADR-0001-five-domain-architecture) | 五域职责边界与仓库划分总纲 | 已采纳 | 将生态收敛为 `weftale-spec` 契约仓、`weftale` 客户端+分发 Workspace，以及 `weftale-studio`、`weftale-extension-shop`、`weftale-server` 三个独立外围仓 |
| [ADR-0002](./ADR-0002-studio-ide-sdk-boundary) | `weftale-studio` 独立 IDE 定位与 SDK 委派契约 | 已采纳 | 编辑器不再寄生于播放器外壳或运行时主仓，而是通过读取工程 Profile 与调用项目锁定 SDK 执行预览、校验和导出 |
| [ADR-0003](./ADR-0003-telemetry-contract-and-gating) | `telemetry` 轻量遥测契约与分发期裁剪定案 | 已采纳 | 客户端默认关闭并可静态裁除；开启时须用户显式授权且遵循扁平键与隐私红线，由 `weftale-server` 独立接收 |
| [ADR-0004](./ADR-0004-same-realm-trust-boundary) | 同 Realm 信任边界、AOP 拦截与已知非隔离局限 | 已采纳 | 明确 `KernelGuard` 仅守护合作式代理出口，严禁将同 Realm 扩展宣称为物理隔离沙箱；高风险单元须强制迁移至 Worker／跨源隔离 |
| [ADR-0005](./ADR-0005-post-quantum-signing-and-trust-anchors) | 后量子签名迁移路线、离线 Root 锚点与分库治理 | 已采纳 | 新签名全面采用 `ML-DSA-65` 与 `SLH-DSA-SHA2-192s`，`Ed25519` 降级为历史只读验签；官方 `SigningList` 与商店 `RegistryTrust` 独立治理 |
| [ADR-0006](./ADR-0006-acgcore-wasm-and-isolated-codecs) | `acgcore` 同源 WASM、隔离编解码器与在线翻译会话周期 | 已采纳 | `acgcore` 同源编译至 `wasm32` 且无 OS 线程/文件系统依赖；`codec` 仅持有隔离字节输入，在线内存包严格受 `KernelOnlineSession` 作用域管辖 |
| [ADR-0007](./ADR-0007-n-minus-1-compatibility-and-slot-deprecation) | `N-1` 版本兼容窗口与实现位弃用审计生命周期 | 已采纳 | 维持 `V1–V5` 跨主版本窗口，弃用实现位在 `[N, N+1]` 保持全功能可用并以 `AUDIT_DEPRECATED_SLOT` 审计留痕而非拒载 |
