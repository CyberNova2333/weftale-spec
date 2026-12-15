# Asset 资源五段管线与自动变体契约（`asset@1`）

本文净室沉淀原设计文稿 `§19` 及 `TBD 15`、`Q50`、`Q57` 关于跨平台虚拟寻址、固定五段管线、自动变体选择、在线内存翻译包接入（`M1`）及同源解码审计的全部规范。

## 一、核心抽象（§19.2）

| 抽象概念 | 严格定义与作用域限制 |
| --- | --- |
| **虚拟路径（VPath）** | 固定以 `assets/<ns>/<type>/<path>` 表达的全局逻辑寻址键；与具体文件系统、协议及网络拓扑解耦 |
| **来源栈（SourceSet）** | 某 VPath 当前可见的有序候选包序列：**后挂高优先包 ＞ 较早包 ＞ 翻译内存会话包 ＞ 最低优先级 `builtin` 内置包** |
| **资源句柄（Handle）** | 管线经 `asset:acquire(vpath, opts)` 交付给调用者的冻结只读封装 `{ vpath, as, value }`（`bytes` 每次交付独立副本、`json` 深冻结，防止经由可变引用绕过 L1 内核通道），严禁暴露底层原始 URL（**S4**） |
| **变体（Variant）** | 同一逻辑资产的不同表现（`@1x`、`@low`、`@zh_cn` 或字体 `{ subset }`）。消费者显式传递的 `variant` 或子集选项永远优先并完全跳过自动规则；仅在省略 `variant` 时尝试 `<VPath>.variants.json` 自动选择 |

## 二、固定五段管线与三方扩展分界（§19.3）

```mermaid
flowchart LR
  VP["逻辑路径 VPath"] --> R["① 解析 Resolve<br/>读取 .variants.json 快照 + resolvePath + resolveSourceOrder"]
  R -->|"SourceSet + 有效变体"| F["② 获取 Fetch<br/>按 scheme 分派 (blob/pack/file/http)"]
  F -->|"Bytes / Stream"| V["③ 校验 Validate<br/>逐包 SHA-256 + 预算核对"]
  V --> D["④ 解码 Decode<br/>acgcore (Native/WASM) + 浏览器内置编码"]
  D --> CP["⑤ 缓存与交付 Cache"]
  CP --> H["Handle"]
  H -.->|"effect 销毁 / release()"| CP
  U["包更新 / 卸包 / 语言切换 / invalidate"] -.->|"asset:on-invalidate"| H
```

| 阶段 | 负责内容与内部机制 | 实现位 | 机制插槽 |
| --- | --- | --- | --- |
| **① 解析** | 准备已复核哈希的 `.variants.json` 与环境快照；执行 `Resolver.resolve`（保持同步形状，严禁内部 I/O）及 `platform:host.resolveAssetUrl` 包内重定向 | `asset:resolver@1`（`public`） | `asset:resolve-path`（`trusted`） |
| **② 获取** | 按 `scheme`（`blob:`、`pack:`、`file:`、`http:`）抓取字节；`pack:` 强制复用 Kernel `kernel:pack-reader@1` | `asset:fetcher@1`（`public`/`multi`） | `asset:resolve-source-order`（`trusted`） |
| **③ 校验** | 复核目标包字节长度与清单声明 SHA-256，执行文件体积与解码预算检查（默认单原始文件 ≤ 256 MiB / 解码资源总计 ≤ 512 MiB / 空闲缓存 ≤ 512 MiB） | `asset:budget-policy@1`（`public`） | 无 |
| **④ 解码** | 将原始容器字节解为目标交付态 | `asset:decoder@1`（**`trusted`**） | **`asset:resolve-decoding`**（**`trusted`**，显式标 `decodePath: true`） |
| **⑤ 缓存与交付** | 构造含包 ID、版本、有效变体与自动快照摘要（JCS + SHA-256）的复合缓存键，跟踪引用计数并广播失效 | `asset:cache-policy@1`（`public`） | 无 |
| **旁路** | 派生资源实时生成（字体动态按字集子集化、降采样、音频转码） | `asset:variant-producer@1`（**`trusted`**） | 无 |

## 三、三条硬规则（`A1–A3`）与内存翻译包生命周期（`M1`）

- **A1（无特例入口原则）**：翻译产物无论离线落盘或在线运行，一律按普通标准包处理——不存在私有 `memory:` URL 方案或特权旁路。在线翻译会话（`M1`）经由 `KernelControl.openOnlineSession()` 将封存好的内存 `DirectorySource` 送入标准目录读取器，按归档哈希、Guard 准入与 TOFU 正常挂载到 Codec 所属 `fiber` 子作用域中；会话关闭时先阻止新产出，再按内部持有票据逆序精确卸载仍属于该会话的单元，并在彻底 `closed` 后释放内存字节（不付与翻译插件特权信任）。
- **A2（`builtin` 最底兜底）**：产物内置包以普通包规则入栈且优先级最低。
- **A3（解析段快照隔离）**：来源栈与环境快照的构造只发生于第 ① 解析段；若异步准备 `.variants.json` 期间发生增删包（`epoch` 递进）或语言／性能档变更，当前规划作废重排。进入第 ② 段后严禁回看来源栈；后续失效通过 `asset:on-invalidate`（携带受影响 `{ vpaths }`）通知消费者自行重新 `acquire`，**绝不后台悄悄掉包已交付的在用句柄**。

## 四、`platform:resolve-asset-url` 包内重定向约定

允许经准入的 Mod 在解析段末尾对 `pack:` 候选进行包内逻辑地址重定向，且必须遵守六条限定：

1. 仅作用于第 ① 段 `asset:resolve-path` 与 `asset:resolve-source-order` 产出的 `pack` 候选之后，不回溯栈顺序；
2. Asset 只通过 Cordis 服务 `platform:host.resolveAssetUrl(...)` 间接触发，不向 Platform 传递内部实现闭包；
3. 重定向目标 `{ scheme: 'pack', unit, version, path }` 必须精准命中本次解析快照中真实存在且未删改的文件，缺包、版本错位或路径越界立即报错，绝不静默退回其他文件；
4. `acquire` / `exists` / `fingerprint` 遵守一致重定向语义，`list` 继续按真实包清单枚举，不虚构幽灵路径；
5. 重定向后真实目标作为缓存键，且监听无载荷通知 `platform:on-asset-url-change` 在钩子变更或后端切换时触发相关失效；
6. 若异步读取期间命中失效，本次 `acquire` 显式报错拒交残次结果。

## 五、自动资产变体规则（`<VPath>.variants.json` V1）

省略 `variant` 时，管线在第 ① 解析段查找来源栈中最高优先层是否存在独立 UTF-8 旁文件 `<VPath>.variants.json`（与用于解码参数的 `.meta.json` 严格正交分离；**只选用最高层那一份，整份覆盖，绝不跨包拼合并规则**；顶层允许空 `rules: []` 用以高优先包显式复位为取用原文件）。

- 环境读取优先序：语言取 `i18n:runtime.language()` -> 未就绪取 `platform:host.language()` -> `'und'`（仅按 ASCII 字母忽略大小写精确比对，**不借用 Text 规则去构造多级语言回退链**）；性能档位取 `perf:tier.current()` -> `'unknown'`（仅合法枚举 `'unknown' | 'low' | 'standard'`）。
- **严格失败语义（Fail-Loud）**：当 `.variants.json` 存在格式非法、超过 `64 KiB` / `64` 条 / `16` 个变体上限或安全校验异常时，**当即报错中断而不被低优先级资源包静默掩盖**；仅当规则选中某变体名而当前层缺该 `@<name>` 实体文件时，才按顺序继续回落下一条候选直至原文件。
- 为确保变更可追踪，哪怕当前不存在旁文件或某些高优变体缺失，解析规划也会把 `<VPath>.variants.json` 与全部候选 `@<name>` 路径记入失效依赖集（附带规则包与摘要构造的 `autoKey`）。

## 六、资产安全四铁律（`S1–S4`）与与 Registry 的分界

- **S1（`acgcore` 同源 WASM）**：凡超出浏览器原生能力范围的通用二进制解压（如 `translate:archive` 受限容器展开）及专有解码（如音频转码），统一归入仓库内与具体外部内容无关的 Rust crate `acgcore` 实现并**同源编译为 `wasm32`**（禁止依赖 `tokio`、`std::fs` 或多线程假设），且仅在隔离环境运行，见 [ADR-0006](/adr/ADR-0006-acgcore-wasm-and-isolated-codecs)。
- **S2（审计等价铁律）**：`asset:decoder@1`、`asset:variant-producer@1` 与机制插槽 `asset:resolve-decoding`（标 `decodePath: true`）通向同一内核能力面，**任何 Mod 触及 `asset:resolve-decoding` 必须按「Mod 必审＋`trusted` 同等审计深度」把关**；纯数据包与资源包一律严禁触及解码路径（`GUARD_DECODE_PATH_FORBIDDEN`，`INV-GUARD-003`）。
- **S3 / S4**：预算超限即时告警中止；对外严格屏蔽源地址与系统真实文件布局。
- **Registry 严格边界**：剧本图、章节序、角色规则与道具配置条目只能写入各自功能域的 `registry` 并由 VM 解释；图像、字体、音轨与多语言平坦字典只能通过资源管线寻址与交付，**严禁混合双轨职责**。

## 七、自动变体规则契约字段、不变量与错误码（由 Schema 自动生成）

<SchemaTable name="asset-variants" />
