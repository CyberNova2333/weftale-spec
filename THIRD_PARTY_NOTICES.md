# 第三方组件与字体许可清单 / Third-Party Notices

本文件列出 `weftale-spec` 仓库内复用的第三方静态资源与开发构建依赖；所有第三方材料继续受其原上游开源许可证管辖。

## 1. 仓库内静态随附资源（随文档站主题复用）

| 资产 | 仓库路径 | 上游许可 | 随附许可文件 |
| --- | --- | --- | --- |
| IBM Plex Sans（Latin WOFF2） | `docs-site/.vitepress/theme/fonts/ibm-plex-sans-latin-*.woff2` | SIL Open Font License 1.1 (`OFL-1.1`) | `docs-site/.vitepress/theme/fonts/IBM-Plex-Sans-LICENSE.txt` |
| JetBrains Mono（Latin WOFF2） | `docs-site/.vitepress/theme/fonts/jetbrains-mono-latin-500-normal.woff2` | SIL Open Font License 1.1 (`OFL-1.1`) | `docs-site/.vitepress/theme/fonts/LICENSE-jetbrains-mono.txt` |
| Anime.js | `docs-site/.vitepress/theme/vendor/animejs/` | MIT License (`MIT`) | `docs-site/.vitepress/theme/vendor/animejs/LICENSE.md` |

## 2. 开发与自检依赖（`package.json` `devDependencies`）

| 包名 | 固定版本 | 用途 | 常见上游许可 |
| --- | --- | --- | --- |
| `ajv` | `8.17.1` | JSON Schema 2020-12 编译与向量校验 | MIT |
| `ajv-formats` | `3.0.1` | URI / date-time 等标准格式校验 | MIT |
| `fast-check` | `4.1.1` | 不变量与裁剪闭包属性测试（Property-Based Testing） | MIT |
| `vitepress` | `1.6.4` | 契约文档浏览站构建与预览 | MIT |
| `vue` | `3.5.44` | `<SchemaTable>` 等自动转译渲染组件运行支撑 | MIT |
