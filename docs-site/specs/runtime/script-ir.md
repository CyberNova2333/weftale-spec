# 内部剧本 IR（Script Graph v1）规范

内部剧本 IR 是 **Weftale** 接收任意外部叙事翻译输出并在运行时解释执行的唯一中立中间表示（原设计文稿 `§12`）。它采用**「顶层节点图 + 节点内线性指令流」**的混合双层结构，使创作工具链侧重拓扑编排，而翻译层专注于节点内线性指令映射。

## 一、五项核心设计要求（IR1–IR5）

1. **IR1（严格双层解耦）**：节点图负责场景与分支路线连接（边携带 `when` 条件、权重 `weight`、一次性标记 `once` 及不满足策略 `unmet`），指令流负责台词、演出、变量修改与节点内标签跳转；两层绝不互相嵌套。
2. **IR2（内置 14 指令 + 可扩展）**：内置指令集中于 `core:*` 命名空间，第三方扩展指令须经命名空间前缀与授权解析接口登记，可选指令标为 `optional: true` 以支持向后退让。
3. **IR3（严格多输入源中立）**：IR 结构不得包含只能由某一个特定外部输入源满足的前提假设或专有概念字段。
4. **IR4（强制声明 IR 版本）**：所有数据包／资源包清单须显式声明其匹配的 `ir` 版本，当前 v1 主系列通过次版本演进新可选特性（例如 `core:cast` 使用自由 `params` 参数须声明 `ir: "1.1"` 或更高，见 `INV-IR-006`）。
5. **IR5（纯声明式条件与状态操作）**：跨节点状态变量全部归口于条件树（`condition`）与旗标操作（`flagOp`），IR 内严禁夹带任意表达式求值代码。

## 二、静态硬预算与拓扑不变量（INV-IR-001 – INV-IR-007）

为防止畸形剧本或恶意大图拖垮客户端解析线程，IR 校验器执行「**先定界预算、再校验 Schema、最后复核拓扑与引用**」三步流水线（见 `tools/evaluators/script-ir.mjs`）：

| 维度 | 硬预算上限（`IR_BUDGET`） | 越限错误码 |
| --- | --- | --- |
| 整图节点总数 (`nodes`) | `10,000` 个 | `IR_BUDGET_EXCEEDED` |
| 单节点指令数 / 全图总指令数 | `10,000` / `1,000,000` 条 | `IR_BUDGET_EXCEEDED` |
| 有向边总数 (`edges`) | `50,000` 条 | `IR_BUDGET_EXCEEDED` |
| 单条对话文本 / 富文本配列 | `16 KiB` UTF-8 字节 | `IR_BUDGET_EXCEEDED` |
| 条件表达式嵌套深度 (`all`/`any`/`not`) | `16` 层 | `IR_BUDGET_EXCEEDED` |
| 单条 `core:choice` 选项 / `core:set` 操作数 | `64` 项 / `1,024` 项 | `IR_BUDGET_EXCEEDED` |
| `core:cast` 自定义 `params` 体积 | `4 KiB` UTF-8 字节 | `IR_CAST_PARAMS_VERSION_OR_SIZE` |

其他结构错误分别精确对应：`IR_SCHEMA_INVALID`、`IR_ENTRY_NOT_FOUND`、`IR_EDGE_NODE_NOT_FOUND`、`IR_EDGE_ID_INVALID_OR_DUPLICATE`、`IR_JUMP_LABEL_NOT_FOUND` 与 `IR_CHOICE_EDGE_INVALID`。

## 三、契约字段、不变量与错误码（由 Schema 自动生成）

<SchemaTable name="script-ir" />
