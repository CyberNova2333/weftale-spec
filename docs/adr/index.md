# 架构决策记录（ADR）索引

本目录按专题沉淀 **Weftale · 织叙** 五域架构下仍然生效的关键架构裁定，取代原单文件文稿按时间序号追加的附录记录模式。历史过时内容不再保留在现行规范正文中，所有演进由 Git 提交历史与 ADR 状态字段追踪。

## 现行决策总表

| 编号 | 标题 | 状态 | 核心结论摘要 |
| --- | --- | --- | --- |
| [ADR-0001](./ADR-0001-five-domain-architecture) | 五域职责边界与仓库划分总纲 | 已采纳 | 将生态收敛为 `weftale-spec` 契约仓、`weftale` 客户端+分发 Workspace，以及 `weftale-studio`、`weftale-extension-shop`、`weftale-server` 三个独立外围仓 |
| [ADR-0002](./ADR-0002-studio-ide-sdk-boundary) | `weftale-studio` 独立 IDE 定位与 SDK 委派契约 | 已采纳 | 编辑器不再寄生于播放器外壳或运行时主仓，而是通过读取工程 Profile 与调用项目锁定 SDK 执行预览、校验和导出 |
| [ADR-0003](./ADR-0003-telemetry-contract-and-gating) | `telemetry` 轻量遥测契约与分发期裁剪定案 | 已采纳 | 客户端默认关闭并可静态裁除；开启时须用户显式授权且遵循扁平键与隐私红线，由 `weftale-server` 独立接收 |
