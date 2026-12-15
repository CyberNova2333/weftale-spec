# 轻量遥测上报契约

本规范落实 [ADR-0003](/adr/ADR-0003-telemetry-contract-and-gating)，定义 `weftale` 客户端轻量上报端与独立后端 `weftale-server` 之间共享的事件信封结构、隐私禁忌红线与分发期裁除约束。

## 启用与静态裁除语义

1. **构建期彻底裁除**：仅当发行配置同时满足 `capabilities.telemetry.enabled === true`、`officialPlugins.telemetry === true`、`capabilities.telemetry.requireExplicitConsent === true` 与合法 HTTPS 上报端点（`INV-DIST-004`）时，分发框架才允许编入遥测客户端模块；否则该模块必须进入 `prunedModules`（`INV-TEL-001`）。
2. **运行期显式授权与静默退让**：客户端发送前必须核对用户明确同意状态；发送请求采用异步非阻塞方式，失败后仅做有限本地丢弃或退避，不得弹出阻断框或卡死剧情播放（`INV-TEL-002`）。

## 隐私护栏与载荷限制

- **禁忌键名禁止出现**：任何包含凭证或个人隐私语义的字段名（如 `token`、`secret`、`password`、`authorization`、`cookie`、`saveData`、`email`、`phone` 及其大小写变体，触发 `TELEMETRY_FORBIDDEN_KEY`）在客户端序列化入口即整条丢弃并拒绝。
- **禁止本机路径泄露**：任何载荷或事件字符串值不得带有用户宿主目录或驱动器绝对路径（触发 `TELEMETRY_LOCAL_PATH_LEAK`，见 `INV-TEL-003`）。
- **扁平结构与体积封顶**：`payload` 只允许浅层基础类型（`string | number | boolean | null`），最多 `32` 个字段，且序列化 UTF-8 总体积不得超过 `8192` 字节（`INV-TEL-004`，超限返回 `TELEMETRY_PAYLOAD_TOO_LARGE`）。

## 契约字段、不变量与错误码（由 Schema 自动生成）

<SchemaTable name="telemetry-event" />
