# 大插件／子插件模型、能力清单与接口命名规范

本文净室沉淀原设计文稿 `§13`、`§17–§18` 与 `§21` 的现行运行时结构契约，并按 [ADR-0001 五域架构](/adr/ADR-0001-five-domain-architecture) 的仓库分界将能力明确归类为**最小核心运行时**、**可选一等能力插件**与**独立外围产品域**。

## 一、大插件与子插件边界（§13）

```mermaid
flowchart TB
  K["Kernel 内核（非功能，宿主侧+装载器）"]
  LP["大插件 Large Plugin<br/>= 功能单位 = Cordis 根子树 = 不可变"]
  SP["子插件 Sub-Plugin<br/>= 实现位条目 = 可替换"]

  K -->|"启动期焊死 (RPM)"| LP
  LP -->|"实现位 (Map + 选择指针)"| SP
  MOD["Mod（写边单元）"] -->|"挂接机制插槽（public / trusted）"| LP
  PLG["Plugin（零写边）"] -->|"登记实现位条目（public）"| SP
  RP["资源包（resource-pack）"] -->|"覆盖 VPath 资产"| SP
  DP["数据包（data-pack）"] -->|"叠加 registry 分层数据"| LP
```

### 正交判据

- **大插件（Root Plugin）**：定义一组固定边界的服务、机制插槽、实现位、通知型插槽与 `registry`；其结构与数量随 `rpm.json` 在构建期焊死，运行时不可由外部增删（见 [RPM v1 规范](/specs/runtime/rpm)）。
- **子插件（Impl Entry）**：实现位内部的一个可替换实现项，通过 `Map<implName, impl>` + **选择指针**表达；同一实现位同时可登记多份实现，切换选择指针不改变既有节点行为（因此仍是 `plugin`）。
- **判别口令**：若你想改「**某分项由谁实现**」（仅向 `public` 实现位新增条目），你是 **Plugin**；若你想改「**功能本身如何运作**」（挂接机制插槽或替换在用 `provider`），你声明了写边，升格为 **Mod**。

### 硬规则 `L1–L11`

| 编号 | 规则 | 工程理由 |
| --- | --- | --- |
| **L1** | **禁止跨过内核通道交互**；单元间只能经 Cordis 服务名或通知事件协作（**唯一例外**：独立宿主绑定下的信任存储，见 [签名与信任存储](/specs/security/signing-and-tofu)） | 保障卸载回滚与 `effect` 作用域语义 |
| **L2** | 大插件对外只暴露服务、机制插槽与实现位；**禁止任何单元 `inject` 大插件内部子插件** | 保证大插件内部结构可整树重构而不破坏外部契约 |
| **L3** | **子插件之间禁止直接 `inject` 内部实现**，必须经由所属大插件公开接口协作 | 「子插件可独立替换」成立的前提 |
| **L4** | **共享能力上提**：任一公共器件若被 `≥ 2` 个大插件共用，必须上提为独立大插件 | 消除大插件间的内部耦合（防止绕过 L2） |
| **L5** | **「换实现」必须是「登记＋选择」**：`single` 实现位以显式优先级选生效条目；强行替换在用 `provider` 属 Mod 写边，重名抢占以 `GUARD_SLOT_NAME_TAKEN` 拒绝 | 明确区分安全可加性与不可逆行为改写 |
| **L6** | 大插件与实现位必须分别显式版本化（`<id>@<major>`、`N-1` 兼容窗口） | 脱离版本锚定则无法在装载期作静态兼容判定 |
| **L7** | **卸载语义强制声明**：`single` 实现位必须声明 `onUnload: 'fallback' | 'vacant'` 及可选 `default` | 防止已选实现卸载后出现静默空指针 |
| **L8** | 实现位数量与名称由大插件契约（`contract.ts`）固定，扩展单元不可新增槽位或插槽 | 槽位变更属于架构契约变更，只能走框架升版 |
| **L9** | 注册或写入未在 RPM 登记的落点一律在准入阶段以 `GUARD_SLOT_UNDECLARED` 拒绝 | 靠清单白名单强制而非口头约定 |
| **L10** | 大插件严禁向外递出自身内部未经裁剪的 `ctx` 引用 | 避免外部单元持原始 `ctx.plugin()` 绕开子树封装 |
| **L11** | 运行期不存在绕过装载器与 Guard 管线的代码执行通道（受控商店受管路径除外，见 [装载管线与 Guard](/specs/runtime/loader-and-guard)）；`KernelControl` 仅交付 `boot` 与内置受托协调者 | RPM 闭环的前提；否则清单只约束申报而不约束真实挂载 |

## 二、包物理形态与统一契约（PK1–PK4）

| 形态 | 适用场景 | 规则编号 |
| --- | --- | --- |
| **目录树（Directory）** | 本地开发调试、编辑器临时预览或解压安装产物 | **PK1**：目录树 / ZIP / `builtin` 走同一 `kernel:pack-reader@1` 读取契约与 JCS 归档哈希，上层逻辑不可感知物理形态 |
| **归档（ZIP）** | 发行传输与扩展包导入；仅支持 `STORE` 与 `DEFLATE`，拒绝路径穿越、绝对路径、重名项及 >256 段路径 | **PK2**：`builtin` 包作为最低优先层持久存在，使默认皮肤与文字走统一管线 |
| **内嵌（Builtin）** | 随产物封入、SHA-256 计入 RPM `builtinPacks[]`（`manifestHash` 覆盖，免 UA 重复确认） | **PK3–PK4**：归档格式锁定为 ZIP，且单归档体积、文件数与解压比严格受资产预算约束（默认 ≤ 1 GiB / ≤ 100,000 文件 / 单文件 ≤ 256 MiB / 解压比 ≤ 100:1） |

## 三、五域重分类后的核心与可选能力矩阵（§17–§18）

原单仓体系中的 16 组能力按五域边界与 [发行配置 Profile](/specs/distribution/profile) 重新归档为三层：**① 最小核心运行时**（每套前端必含）、**② 可选一等插件包**（按 Profile 静态裁除）、**③ 独立外围仓库**（绝不与玩家运行时混包）。

### 3.1 最小核心运行时（每套发行产物内置）

| 大插件契约 | 核心服务（`policy` 示例） | 机制插槽 | 关键通知型 | 实现位（典型声明） |
| --- | --- | --- | --- | --- |
| `kernel@1` | `kernel:loader`、`kernel:unit-files`（只读 `closed`）、`guard:report`（只读封闭）、`caps:*` | 无（不开放改写） | `kernel:on-unit-loaded`、`kernel:on-unit-rejected`、`kernel:on-unit-unloaded` | `kernel:pack-reader@1`（三形态共用读包器） |
| `platform@1` | `platform:host`、`input:route`、`perf:tier`、`a11y:reduced-motion` | `platform:resolve-asset-url`（`trusted`） | `platform:on-capability-change`、`platform:on-ui-request`、`platform:on-asset-url-change` | `host:backend@1`（`public`/`single`/`fallback`、`selectPolicy: 'never'`；**不开放数据包场景切换**）、`ui:screen@1`、`input:scheme@1` |
| `asset@1` | `asset:acquire` / `release` / `exists` / `list` / `fingerprint` / `invalidate`（读公开、`invalidate` `trusted`） | `asset:resolve-path`、`asset:resolve-source-order`、`asset:resolve-decoding`（标 `decodePath: true`） | `asset:on-invalidate` | `asset:resolver@1`、`asset:fetcher@1`、`asset:budget-policy@1`、`asset:cache-policy@1`（`public`）；`asset:decoder@1`、`asset:variant-producer@1`（`trusted`） |
| `scriptplay@1` | `script:vm`、`script:flow`、`state:flags`（写边 `trusted`）；registry：`script:graphs`、`script:chapters` | `script:resolve-command`、`script:resolve-condition`、`script:resolve-presentation`、`script:resolve-flow` | `script:on-command`、`script:on-scene-enter`、`script:on-choice`、`script:on-advance` | `script:command-set@1`、`script:presentation@1`（`multi`）、`dialog:renderer@1`、`choice:renderer@1`、`history:view@1`、`autoplay:policy@1` |
| `stage@1` | `stage:compose`、`stage:cast`、`stage:bg`、`stage:camera` | `stage:resolve-effect`、`stage:resolve-composition` | `stage:on-transition`、`stage:on-cast-change` | `stage:cast-renderer@1`、`stage:bg-renderer@1`、`stage:transition-renderer@1`、`stage:compositor@1` |
| `audio@1` | `audio:mixer`、`audio:channel` | `audio:resolve-mix` | `audio:on-voice`、`audio:on-track-end` | `audio:output@1`、`audio:bus@1` |
| `text@1` | `text:view`、`text:style`、`i18n:runtime`（写边 `trusted`） | `text:resolve-style`（`before`/`after`: `public`, `replace`: `trusted`）、`text:compute-measure` | `text:on-advance`、`text:on-history-push` | `text:shaper@1`、`i18n:resolver@1` |
| `save@1` | `save:slots`（含 `previewInheritance` / 异步 `inherit`）、`save:codec`、`progress:stats`、`save:orphans`、`save:cloud`（另配封闭控制面，不暴露给扩展） | `save:resolve-field`（仅此一项；GC 不开放插槽） | `save:on-save`、`save:on-load`、`save:on-orphan-detected`、`save:on-gc-completed`、`save:on-sync`、`save:on-conflict` | `save:backend@1`（保留槽：`01`–`20`、`auto-01`–`auto-10`、`quick-01`–`quick-06`）、`save:codec-impl@1`、`save:orphan-store@1`、`save:cloud@1`（`trusted`） |

### 3.2 可选一等能力插件（由发行 Profile 按需开启或静态裁除）

| 能力包契约 | 用途定位与典型实现位 | 裁剪说明 |
| --- | --- | --- |
| `explore@1` | 地图热区逻辑（`map:logic`、`explore:items`、`explore:pathfinder@1`）；逻辑侧仅引用稳定表现 ID，与地图纹理物理布局解耦 | 纯对话小说作品可直接从 Profile 关闭并裁除 |
| `battle@1` | 回合数值战斗框架（`battle:host`、`battle:state`、`battle:disc-policy@1`、`battle:ai@1`、`battle:damage-pipeline@1` 等）；全部玩法法则通过实现位与数据包注入，严禁在内核硬编码特定外部规则 | 无需战斗系统的作品零体积开销 |
| `growth@1` | 角色等级、觉醒、装备与技能强化（`growth:stats`/`items`/`equipments`/`skill-ups` 与 `closed` 读依赖 `growth:save`、`growth:formula@1`）；支持多套 `registry` 分层定义 | 关闭战斗/RPG 线时同步裁除 |
| `collection@1` | 图鉴、静态奖励任务与本地商店展示（`archive:gallery`、`quest:registry`、`vendor:shop`、`gallery:layout@1`、`quest:tracker@1`） | 仅需收集与任务面板的作品启用 |
| `extra@1` | 第三方可扩展轻量玩法容器（`extra:modules`、唯一核心落点 **`gameplay:module@1`**）；第三方整套独立小游戏一律挂为该实现位子插件 | 关闭 Mod 或外部玩法扩展时裁除 |
| `translate@1` | 格式侦测、隔离解压与翻译适配流水线（`translate:detect`/`archive`/`run`/`rules`、`translate:codec@1` 声明 `isolatedOnly: true` & `exclusiveUnit: true`、`translate:emitter@1` 含 `directory` 与在线内存 `memory` 条目） | 启用 `translation` 时保留；仅封包固定文本的作品可裁除 |
| `online@1` | 通用 REST/JSON v1 在线协议客户端（`X-Api-Version: 1`，涵盖 `account:auth`、`update:hotfix`、`liveops:schedule`/`mail`、`social:friends`/`profile`、`gacha:pools`/`draw`、`payment:catalog`/`orders`；实现位 `net:transport@1`、`gacha:rng@1`、`payment:provider@1`） | 严格遵循 `update:hotfix` **禁止更新大插件与 RPM**；纯单机发行彻底静态剥离 |

### 3.3 已解耦的独立外围域（脱离核心播放器包）

- **`weftale-studio`（原 `author@1` 创作域）**：剧情与积木工作区、媒体/皮肤/多语言工作区、`editor:doc`、`ops:console` 及独立发行打包面板已整体迁出为独立 IDE 仓库，仅通过 [Studio SDK 委派协议](/specs/editor/studio-sdk) 与项目锁定的 `weftale` 内核交互，永不打入玩家发行产物（`INV-DIST-009`）。
- **`weftale-server`（遥测与在线后端域）**：客户端仅保留极薄的、遵循白名单零敏感信息红线的遥测上报接口（见 [轻量遥测契约](/specs/telemetry/envelope)），默认 `enabled: false`，未授权开启时由 Profile 在构建期静默裁除（`ADR-0003`）。
- **`weftale-extension-shop`（扩展商店域）**：独立运营与托管双源信任页；通过发行 Profile 的 `capabilities.extensionShop.mode` 切换内置官方源、自定义发行商源或彻底关闭。

## 四、实现位选择优先级（TBD 6）

对于 `cardinality === 'single'` 的实现位，有效条目严格按以下四级顺序确定：

1. **用户显式设置**（持久存于本机受控设置中，仅控制面可写；任何实现位均遵循 `selectPolicy: 'never'`，单元无权自我选中）；
2. **场景／数据包声明**（由当前剧本或场景条目指定的实现名；**唯一例外**：`host:backend@1` 与安全/传输实现位明确禁止数据包场景切换，防止纯数据包静默篡改能力宿主或凭据传输通道）；
3. **宿主能力与性能档位匹配**（按声明的最低宿主 `caps:*` 档与 `perf:tier` 匹配，多个同时满足者取较早登记者）；
4. **大插件声明的默认条目**（仅在存在 `default` 时适用；已选条目卸载时，按 `onUnload` 回落内置默认或转为 `vacant` 空缺，并在保留用户选择标识的同时于设置内标明「已卸载」，待重新装载后自动恢复）。

## 五、统一接口命名规范（§21）

构建扫描插件与 `Schema` 门禁在编译期强制校验全部契约名称，不合规即拒绝构建：

| 接口类别 | 强制命名模板 | 合规示例 | 附加红线 |
| --- | --- | --- | --- |
| **大插件契约版本** | `<id>@<major>` | `scriptplay@1`、`asset@1` | 须与所在目录名严格一致（`INV-RPM-001`） |
| **服务** | `<ns>:<name>` | `script:vm`、`save:codec` | 需在 `methods[]` 显式区分 `read`/`write`/`admin` |
| **通知型插槽** | `<ns>:on-<event>` | `script:on-choice`、`save:on-load` | 固定 `on-` 前缀；广播事实不可承载可变闭包 |
| **机制插槽（改写型）** | `<ns>:<verb>-<object>` | `script:resolve-command`、`stage:resolve-composition`、`text:compute-measure` | **动词严格收敛为 `resolve-`、`filter-`、`render-`、`compute-` 四个**；禁止发明新动词或 `*-pipeline` 等后缀 |
| **实现位** | `<ns>:<name>@<major>` | `stage:cast-renderer@1`、`gameplay:module@1` | 须声明 `cardinality`、`policy` 与 `onUnload`；废弃须按 `deprecated` + `replacedBy` + `deprecatedSince` |
| **宿主能力** | `caps:<name>` | `caps:fs-read`、`caps:raw-bytes` | 由宿主后端真实能力决定，绝不在运行期伪造 |
