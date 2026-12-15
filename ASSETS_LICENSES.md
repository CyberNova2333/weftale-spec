# Weftale Spec · 织叙契约与规范仓 署名、AI 辅助与许可说明清单

**标准文件名：** `ASSETS_LICENSES.md`  
**项目名称：** `Weftale Spec · 织叙契约与规范仓`  
**维护主体：** `CyberNova`（`295488275+CyberNova2333@users.noreply.github.com`）  
**上游仓库地址：** `https://github.com/CyberNova2333/weftale-spec`  

本清单如实记录 `weftale-spec` 仓库的原始作者署名、AI 辅助工具声明、双许可适用范围及第三方资产许可原文，不适用于额外 copyleft 附加条款（见 [LICENSE](./LICENSE)）。

## 一、原始作者与双许可授权范围

| 权利人 / 贡献主体 | 联系与平台关联 | 原创覆盖范围 | 适用许可及文本位置 |
| --- | --- | --- | --- |
| `CyberNova`（项目发起人、维护者与版权持有人） | `https://github.com/CyberNova2333` / `295488275+CyberNova2333@users.noreply.github.com` | 全部原创规范正文、概念说明、架构决策（ADR）、演进提案（RFC）与架构图（`README.md`、`AGENTS.md`、`docs-site/**/*.md`、`docs-site/public/diagrams/**`） | `CC BY-SA 4.0`（见 [`LICENSES/CC-BY-SA-4.0.txt`](./LICENSES/CC-BY-SA-4.0.txt)） |
| `CyberNova`（项目发起人、维护者与版权持有人） | `https://github.com/CyberNova2333` / `295488275+CyberNova2333@users.noreply.github.com` | 全部 JSON Schema 定义（`schemas/**`）、黄金契约测试向量（`conformance/**`）、参考判定器与静态检查脚本（`tools/**`）、属性测试（`test/**`）、CI 配置（`.github/**`）及原创站点代码（`docs-site/.vitepress/**`、`docs-site/package.json`、`docs-site/pnpm-workspace.yaml`） | `Apache-2.0`（见 [`LICENSES/Apache-2.0.txt`](./LICENSES/Apache-2.0.txt)） |

- 说明：遵循本仓库 Schema、黄金向量与判定器实现客户端、分发工具、IDE 编辑器、扩展商店、服务端或第三方插件的独立代码适用 `Apache-2.0`，不会因阅读或校验本规范而承受 copyleft 传染约束。

## 二、AI 辅助工具声明

本仓库提交历史中的 `Co-authored-by` 记录对应在人类维护者（`CyberNova`）指令、审阅与 SSH 签名提交下提供辅助的工具，仅作工程来源追踪，不视为独立版权许可主体：

- `Antigravity`（`noreply@google.com`）：参与规范结构迁移、Schema 与黄金向量编写、静态校验脚本与双语入口整理。

## 三、第三方静态资源与开发依赖

随附于文档站静态产物及开发自检流水线的第三方材料继续受其原上游开源许可证管辖（完整汇总见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)）：

| 资产 / 依赖 | 仓库或使用位置 | 原上游许可 | 仓库内许可原文 |
| --- | --- | --- | --- |
| `IBM Plex Sans`（Latin WOFF2） | `docs-site/.vitepress/theme/fonts/ibm-plex-sans-latin-*.woff2` | `OFL-1.1` | [`docs-site/.vitepress/theme/fonts/IBM-Plex-Sans-LICENSE.txt`](./docs-site/.vitepress/theme/fonts/IBM-Plex-Sans-LICENSE.txt) |
| `JetBrains Mono`（Latin WOFF2） | `docs-site/.vitepress/theme/fonts/jetbrains-mono-latin-500-normal.woff2` | `OFL-1.1` | [`docs-site/.vitepress/theme/fonts/LICENSE-jetbrains-mono.txt`](./docs-site/.vitepress/theme/fonts/LICENSE-jetbrains-mono.txt) |
| `Anime.js` 4.5.0 | `docs-site/.vitepress/theme/vendor/animejs/` | `MIT` | [`docs-site/.vitepress/theme/vendor/animejs/LICENSE.md`](./docs-site/.vitepress/theme/vendor/animejs/LICENSE.md) |
| 开发与站点构建依赖（`ajv`、`ajv-formats`、`fast-check`、`vitepress`、`vue` 等） | `package.json`、`docs-site/package.json`、`pnpm-lock.yaml`、`docs-site/pnpm-lock.yaml` | 各自原上游许可（主要为 `MIT`） | 构建产物由上游依赖包元数据附带 |
