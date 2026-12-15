# 发行配置（Distribution Profile）规范

发行配置（通常保存在作品工程的 `distribution.profile.json`）是制作方与 **分发框架** 之间最重要的声明式契约。它裁定了成品游戏向最终玩家开放或彻底封闭哪些框架特性、装入哪些官方一等插件、对接哪个外部商店或服务端，以及执行何种级别的构建与签名门禁。

## 核心原则

1. **声明即静态裁剪边界**：凡是在 Profile 中设为关闭的能力（如 `mods: false`、`extensionShop.mode: "disabled"`、`telemetry.enabled: false`、`devTools: false`），分发框架必须在构建期将对应模块静态剥离出产物（`prunedModules`），禁止仅在 UI 层隐藏入口。
2. **依赖闭包自动门控**：高阶能力对底层前置能力与插件包的依赖（如云存档依赖联网、`custom` 商店模式依赖双向 HTTPS 源、`release` 模式禁止调试入口）由校验器与属性测试强制守卫，防止产生半残或越权产物。
3. **IDE 绝对零渗透**：不论发行配置如何选择（即便是 `debug` 或 `preview` 模式），`editor-ide`（`weftale-studio`）均不得进入任何分发产物（`INV-DIST-009`）。

## 典型发行形态模板对照

以下三份典型发行模板均存放于 `conformance/distribution-profile/valid/`：

| 成品形态 | `shellMode` | `mods` / `extensionShop` | `online` / `telemetry` | 模板 |
| --- | --- | --- | --- | --- |
| 封闭单机成品 | `standalone` | `false` / `disabled` | `false` / `false` | `standalone-closed.json` |
| 开放 Mod 成品 | `standalone` | `true` / `official` | `false` / `false` | `moddable-official-shop.json` |
| 联网运营大厅 | `launcher` | `true` / `custom` | `true` / `true` | `connected-custom-shop-telemetry.json` |

## 契约字段、不变量与错误码（由 Schema 自动生成）

<SchemaTable name="distribution-profile" />

## 分发框架参考裁决规则

- `INV-DIST-001` 至 `INV-DIST-009` 规定了跨字段合法性与静态剥离闭包；
- 任何不符合语法或违反跨字段依赖矩阵的配置，都必须在构建与打包入口立刻失败报错并输出上表中的标准拒绝码（`DIST_PROFILE_SCHEMA_INVALID`、`DIST_CLOUD_REQUIRES_ONLINE`、`DIST_ONLINE_REQUIRES_PLUGIN`、`DIST_TRANSLATE_REQUIRES_PLUGIN`、`DIST_TELEMETRY_REQUIRES_PLUGIN_AND_CONSENT`、`DIST_CUSTOM_SHOP_REQUIRES_ORIGINS`、`DIST_DISABLED_SHOP_FORBIDS_ORIGINS`、`DIST_SHOP_REQUIRES_MODS_OR_NON_STANDALONE`、`DIST_RELEASE_FORBIDS_DEVTOOLS`）。
