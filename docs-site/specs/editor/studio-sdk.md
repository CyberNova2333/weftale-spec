# `weftale-studio` IDE SDK 委派协议

本规范依据 [ADR-0002](/adr/ADR-0002-studio-ide-sdk-boundary) 定义独立编辑器仓库 **`weftale-studio`** 与项目锁定版 **`weftale`（客户端框架 + 分发框架）** 之间的交互契约，用于在彻底分离二者仓库与运行产物的同时，避免编辑预览与成品导出之间出现行为漂移。

## 架构定位

1. `weftale-studio` 定位类似编程领域的通用 IDE，不承担游玩端分发职责，也不在自身代码库内复制运行时渲染、剧本解释或 RPM 签名打包逻辑。
2. 创作工程通过 `weftale.project.json` 与 `distribution.profile.json` 声明目标 SDK 版本及特性开关矩阵。
3. Studio 在工程打开、实时预览、合法性检查与成品构建时，通过受控 SDK 接口委派给工程锁定的 `weftale` CLI／运行时进程执行。

## 核心委派能力契约（Studio ↔ SDK）

| 操作阶段 | SDK 调用方（Studio）请求 | SDK 返回 / 执行保证 | 对应规范依赖 |
| --- | --- | --- | --- |
| **1. 工程探测与能力解析** | 传入工程根目录及 `distribution.profile.json` | 校验 Schema 与跨字段不变量，返回启用模块列表（`activeModules`）、静态裁除集合（`prunedModules`）及可用插槽清单 | [发行配置 Profile](/specs/distribution/profile) |
| **2. 静默内容与剧本预检** | 传入变更后的剧本 IR 片段、资源索引或单元清单 | 运行单元四档客观判定与写边校验，返回结构化诊断列表与位置信息（不触发产物写入） | [单元四档分类](/concepts/classification) |
| **3. 沙盒实机预览会话** | 启动受控本地调试预览会话，并注入当前 Profile 裁剪视图 | 按目标 Profile 裁剪非授权能力后拉起真实客户端内核，使预览时序与成品一致；仅在调试会话内附加预览热替换桥接 | [ADR-0002](/adr/ADR-0002-studio-ide-sdk-boundary) |
| **4. 成品打包与签名导出** | 指定输出目录与目标平台（`web` / `tauri-desktop` / `tauri-mobile`） | 调用分发框架生成 `rpm.json`、后量子签名制品并执行 `scan-release` 硬门禁，保证产出不含 `editor-ide`（`INV-DIST-009`） | [发行配置 Profile](/specs/distribution/profile) |

## 版本兼容原则

- `weftale-studio` 自身版本号独立演化，通过本规范冻结的 JSON 诊断协议与命令行参数契约同时支持至少最近两代核心 SDK（`N` 与 `N-1`）。
- 任何需要变更预览桥接消息或诊断字段的改动，必须先在 `weftale-spec` 更新 Schema 与黄金向量后再升级两端。
