<script setup lang="ts">
import { computed } from 'vue';
import { SCHEMAS, type JsonSchemaNode } from '../schemas';

const props = defineProps<{
  name: string;
}>();

interface FieldRow {
  path: string;
  typeLabel: string;
  required: boolean;
  description: string;
}

function resolveNode(
  node: JsonSchemaNode | undefined,
  root: JsonSchemaNode | undefined,
  seenRefs: Set<string>,
): { resolved: JsonSchemaNode | undefined; nextSeen: Set<string> } {
  if (!node) return { resolved: undefined, nextSeen: seenRefs };
  if (node.$ref && node.$ref.startsWith('#/$defs/') && root?.$defs) {
    const defName = node.$ref.slice('#/$defs/'.length);
    if (seenRefs.has(defName)) return { resolved: undefined, nextSeen: seenRefs };
    const nextSeen = new Set(seenRefs);
    nextSeen.add(defName);
    return { resolved: root.$defs[defName], nextSeen };
  }
  return { resolved: node, nextSeen: seenRefs };
}

function formatType(node: JsonSchemaNode, root?: JsonSchemaNode): string {
  if (node.$ref) {
    const defName = node.$ref.replace('#/$defs/', '');
    const resolved = root?.$defs?.[defName];
    if (resolved?.const !== undefined || resolved?.enum || resolved?.pattern) {
      return `${defName} (${formatType(resolved, root)})`;
    }
    return `ref:${defName}`;
  }
  if (node.const !== undefined) {
    return `const: ${JSON.stringify(node.const)}`;
  }
  if (Array.isArray(node.enum)) {
    return node.enum.map((v) => JSON.stringify(v)).join(' | ');
  }
  if (node.type === 'array' && node.items) {
    const inner = node.items.$ref
      ? node.items.$ref.replace('#/$defs/', '')
      : node.items.properties
        ? 'object'
        : formatType(node.items, root);
    const minNote = node.minItems !== undefined ? ` (minItems=${node.minItems})` : '';
    return `array<${inner}>${minNote}`;
  }
  const baseType = Array.isArray(node.type) ? node.type.join(' | ') : node.type ?? 'any';
  const extras: string[] = [];
  if (node.format) extras.push(`format:${node.format}`);
  if (node.pattern) extras.push(`/${node.pattern}/`);
  if (node.maxProperties !== undefined) extras.push(`maxProps=${node.maxProperties}`);
  return extras.length ? `${baseType} (${extras.join(', ')})` : baseType;
}

function flattenSchema(
  node: JsonSchemaNode | undefined,
  root: JsonSchemaNode | undefined,
  prefix = '',
  rows: FieldRow[] = [],
  seenRefs: Set<string> = new Set(),
  depth = 0,
): FieldRow[] {
  if (!node || depth > 5) return rows;
  const { resolved, nextSeen } = resolveNode(node, root, seenRefs);
  if (!resolved?.properties) return rows;

  const reqSet = new Set(resolved.required ?? []);
  for (const [key, child] of Object.entries(resolved.properties)) {
    const fieldPath = prefix ? `${prefix}.${key}` : key;
    const { resolved: childResolved, nextSeen: childSeen } = resolveNode(child, root, nextSeen);
    rows.push({
      path: fieldPath,
      typeLabel: formatType(child, root),
      required: reqSet.has(key),
      description: child.description ?? childResolved?.description ?? '',
    });

    if (childResolved?.properties) {
      flattenSchema(childResolved, root, fieldPath, rows, childSeen, depth + 1);
    } else if (childResolved?.type === 'array' && childResolved.items) {
      const { resolved: itemResolved, nextSeen: itemSeen } = resolveNode(
        childResolved.items,
        root,
        childSeen,
      );
      if (itemResolved?.properties) {
        flattenSchema(itemResolved, root, `${fieldPath}[]`, rows, itemSeen, depth + 1);
      }
    } else if (
      childResolved?.additionalProperties &&
      typeof childResolved.additionalProperties === 'object'
    ) {
      const { resolved: valResolved, nextSeen: valSeen } = resolveNode(
        childResolved.additionalProperties,
        root,
        childSeen,
      );
      if (valResolved?.properties) {
        flattenSchema(valResolved, root, `${fieldPath}.*`, rows, valSeen, depth + 1);
      }
    }
  }
  return rows;
}

const schema = computed(() => SCHEMAS[props.name]);
const fields = computed(() => flattenSchema(schema.value, schema.value));
const invariants = computed(() => schema.value?.['x-invariants'] ?? []);
const errorCodes = computed(() => schema.value?.['x-error-codes'] ?? []);
</script>

<template>
  <section v-if="schema" class="weftale-schema-card">
    <header class="weftale-schema-card__header">
      <div class="weftale-schema-card__eyebrow">
        <span class="weftale-schema-card__badge">Schema-as-Source 自动转译</span>
        <code class="weftale-schema-card__id">{{ schema.$id }}</code>
      </div>
      <h3 class="weftale-schema-card__title">{{ schema.title }}</h3>
      <p class="weftale-schema-card__desc">{{ schema.description }}</p>
    </header>

    <div class="weftale-schema-card__section">
      <h4>字段契约</h4>
      <div class="weftale-schema-card__table-wrap">
        <table class="schema-table schema-table--fields">
          <colgroup>
            <col style="width: 28%" />
            <col style="width: 25%" />
            <col style="width: 9%" />
            <col style="width: 38%" />
          </colgroup>
          <thead>
            <tr>
              <th>字段路径</th>
              <th>类型与约束</th>
              <th class="col-center">必填</th>
              <th>契约说明</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in fields" :key="row.path">
              <td class="col-wrap"><code>{{ row.path }}</code></td>
              <td class="col-wrap"><code>{{ row.typeLabel }}</code></td>
              <td class="col-nowrap col-center">
                <span :class="row.required ? 'req-yes' : 'req-opt'">
                  {{ row.required ? '必填' : '可选' }}
                </span>
              </td>
              <td class="col-prose">{{ row.description }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="invariants.length" class="weftale-schema-card__section">
      <h4>核心不变量（由 <code>fast-check</code> 与黄金向量双向校验）</h4>
      <div class="weftale-schema-card__table-wrap">
        <table class="schema-table schema-table--invariants">
          <colgroup>
            <col style="width: 19%" />
            <col style="width: 41%" />
            <col style="width: 40%" />
          </colgroup>
          <thead>
            <tr>
              <th>编号</th>
              <th>约束规则</th>
              <th>工程语义</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="inv in invariants" :key="inv.id">
              <td class="col-nowrap"><code>{{ inv.id }}</code></td>
              <td class="col-wrap"><code>{{ inv.rule }}</code></td>
              <td class="col-prose">{{ inv.description }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="errorCodes.length" class="weftale-schema-card__section">
      <h4>标准拒绝错误码</h4>
      <div class="weftale-schema-card__table-wrap">
        <table class="schema-table schema-table--errors">
          <colgroup>
            <col style="width: 40%" />
            <col style="width: 60%" />
          </colgroup>
          <thead>
            <tr>
              <th>错误码</th>
              <th>触发条件</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="err in errorCodes" :key="err.code">
              <td class="col-wrap"><code>{{ err.code }}</code></td>
              <td class="col-prose">{{ err.condition }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
  <div v-else class="custom-block danger">
    <p class="custom-block-title">Schema 未找到</p>
    <p>无法加载 <code>{{ name }}</code> 对应的 JSON Schema。</p>
  </div>
</template>

<style scoped>
.weftale-schema-card {
  margin: 1.5rem 0;
  padding: 1.25rem 1.35rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 10px;
  background: var(--vp-c-bg-soft);
}
.weftale-schema-card__eyebrow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem;
  margin-bottom: 0.5rem;
}
.weftale-schema-card__badge {
  display: inline-block;
  padding: 0.12rem 0.55rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
  color: #fff;
  background: var(--vp-c-brand-1);
}
.weftale-schema-card__id {
  font-size: 0.78rem;
  word-break: break-all;
}
.weftale-schema-card__title {
  margin: 0.25rem 0 0.4rem !important;
  font-size: 1.12rem;
}
.weftale-schema-card__desc {
  margin: 0 0 0.85rem;
  color: var(--vp-c-text-2);
  font-size: 0.92rem;
}
.weftale-schema-card__section + .weftale-schema-card__section {
  margin-top: 1.1rem;
}
.weftale-schema-card__section h4 {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
}
.weftale-schema-card__table-wrap {
  overflow-x: auto;
}
.weftale-schema-card :deep(.schema-table) {
  display: table;
  width: 100%;
  table-layout: fixed;
  margin: 0.25rem 0 0;
  border-collapse: collapse;
}
.weftale-schema-card :deep(.schema-table th),
.weftale-schema-card :deep(.schema-table td) {
  padding: 0.52rem 0.62rem;
  font-size: 0.85rem;
  vertical-align: top;
}
.weftale-schema-card :deep(.schema-table code) {
  white-space: normal;
  word-break: break-word;
  overflow-wrap: anywhere;
  font-size: 0.78rem;
}
.col-nowrap {
  white-space: nowrap !important;
}
.col-nowrap code {
  white-space: nowrap !important;
  word-break: normal !important;
}
.col-center {
  text-align: center !important;
}
.col-prose {
  white-space: normal;
  line-height: 1.55;
}
.req-yes {
  font-weight: 600;
  color: var(--vp-c-brand-1);
}
.req-opt {
  color: var(--vp-c-text-3);
}
</style>
