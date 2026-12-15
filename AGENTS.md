# AGENTS.md —— Weftale · 织叙 独立契约与规范仓协作约定

本仓库（`weftale-spec`）是 Weftale 生态五域架构的**唯一跨仓契约与设计真相源**，面向框架、一等／三方插件与工具链开发者。

## 核心原则

1. **Schema-as-Source（单一结构化事实源）**
   - 所有跨仓协议、数据结构、能力开关矩阵、错误码列表与核心不变量（`INV-*`）首先沉淀在 `schemas/*.schema.json`（JSON Schema 2020-12）。
   - 文档站正文通过 `<SchemaTable name="..." />` 自动把 Schema 转译渲染为结构化中文表格，不在正文里手工重复抄写或硬编码字段枚举表。
   - 正文中引用到的任何 `INV-*` 编号与标准错误码，必须同时存在于对应 Schema 及其判定器中，并由 `pnpm run check` 自动核对零漂移。

2. **三道自检门禁（改即验，全绿才能提交）**
   - `pnpm run check:schemas`：编译所有 JSON Schema，并用官方参考判定器校验 `conformance/` 下全部正例与反例黄金向量。
   - `pnpm run check:refs`：核对正文与 Schema 的 `INV-*` / 错误码双向引用一致性、站内相对链接与图片路径、以及内容卫生。
   - `pnpm run test:properties`：使用 `fast-check` 对关键不变量与裁剪闭包执行随机化属性测试。
   - `pnpm run docs:build`：构建 VitePress 文档浏览站并确认零路由／构建错误。

3. **双层文档边界与净室内容卫生**
   - 本仓**只写底层架构规范、协议契约、ADR、形式化不变量与黄金向量**；面向玩家与内容创作者的快速上手、通俗解释与常见问题留在主仓表层文档站。
   - 严禁出现任何可识别到特定外部作品的名称、简称、译名、拼写变体或专属规则对照，严禁出现本机绝对用户路径、密钥、令牌、私人服务器域名或具体模型档位／版本号。
   - 不再沿用旧单文件 `<del>` 追加历史，一切演进通过独立 ADR / RFC 与 Git 提交历史表达。

4. **许可边界**
   - 原创文档正文与原创架构图适用 `CC BY-SA 4.0`；JSON Schema、黄金测试向量、参考判定器、校验脚本、属性测试及原创站点代码适用 `Apache-2.0`（见 [LICENSE](./LICENSE)）。
   - 随附第三方字体与 `animejs` 库保留各自原始上游许可（见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)）。

5. **语言与提交签名**
   - 规范正文、注释、提交标题与提交正文统一中文；代码与 Schema 字段、类型名、错误码、`INV-*` 标识符保持英文。
   - 提交标题遵循 Conventional Commits（如 `feat(spec): ...` / `fix(schema): ...` / `docs(adr): ...`）。
   - 人类作者为仓主 `CyberNova`，必须使用 SSH 签名提交；AI 协作尾注仅使用通用供应商名（不带模型档位／版本与会话链接）。
