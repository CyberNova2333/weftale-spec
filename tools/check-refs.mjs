import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const ROOT = path.resolve(import.meta.dirname, '..');
const DOCS_DIR = path.join(ROOT, 'docs-site');
const SCHEMAS_DIR = path.join(ROOT, 'schemas');

function walkFiles(dir, predicate) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.vitepress' || entry.name === '.git') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, predicate));
    } else if (predicate(full)) {
      results.push(full);
    }
  }
  return results;
}

// 1. 收集所有 Schema 中的不变量编号与标准错误码
const schemaFiles = walkFiles(SCHEMAS_DIR, (f) => f.endsWith('.schema.json')).sort();
const knownInvariants = new Set();
const knownErrorCodes = new Set();
const expectedSchemas = new Set();

for (const sf of schemaFiles) {
  const schemaName = path.basename(sf, '.schema.json');
  expectedSchemas.add(schemaName);
  const schema = JSON.parse(fs.readFileSync(sf, 'utf8'));
  for (const inv of schema['x-invariants'] ?? []) {
    knownInvariants.add(inv.id);
  }
  for (const err of schema['x-error-codes'] ?? []) {
    knownErrorCodes.add(err.code);
  }
}

// 2. 扫描全部 docs-site/**/*.md（排除 .vitepress 构建产物）
const mdFiles = walkFiles(
  DOCS_DIR,
  (f) => f.endsWith('.md') && !f.includes(`${path.sep}.vitepress${path.sep}`),
).sort();

const NON_ERROR_IDENTIFIERS = new Set(['IR_BUDGET']);
const renderedSchemas = new Set();
let totalLinksChecked = 0;
let totalInvRefsChecked = 0;
let totalErrRefsChecked = 0;

const TOKEN_PREFIX_ALTERNATION = [
  `gh${'p_'}`,
  `github_${'pat_'}`,
  `gh${'o_'}`,
  `sk${'-'}[A-Za-z0-9]{10,}`,
  `AI${'za'}[0-9A-Za-z_-]{10,}`,
].join('|');

const TOKEN_PREFIX_REGEX = new RegExp(`\\b(?:${TOKEN_PREFIX_ALTERNATION})`, 'u');

const HYGIENE_PATTERNS = [
  { label: 'local home path', regex: /\/(?:home|Users)\/[A-Za-z0-9._-]+/u },
  { label: 'token prefix', regex: TOKEN_PREFIX_REGEX },
  { label: 'legacy <del> markup', regex: /<del>/i },
];

for (const file of mdFiles) {
  const rel = path.relative(ROOT, file);
  const raw = fs.readFileSync(file, 'utf8');

  // 2a. <SchemaTable name="..." />（忽略反引号内的说明示例）
  const rawWithoutInlineCode = raw.replace(/`[^`\n]+`/g, '');
  for (const match of rawWithoutInlineCode.matchAll(/<SchemaTable\s+name="([^"]+)"\s*\/>/g)) {
    const schemaName = match[1];
    assert.ok(
      expectedSchemas.has(schemaName),
      `${rel}: <SchemaTable name="${schemaName}" /> 指向不存在的 Schema 文件`,
    );
    renderedSchemas.add(schemaName);
  }

  // 2b. 检查正文中的 INV-* 与标准错误码引用是否均在 Schema 中定义
  for (const match of raw.matchAll(/\bINV-[A-Z]+-\d+\b/g)) {
    const invId = match[0];
    assert.ok(knownInvariants.has(invId), `${rel}: 引用了未在任何 Schema 定义的不变量 ${invId}`);
    totalInvRefsChecked += 1;
  }

  for (const match of raw.matchAll(/\b(?:DIST|GUARD|TELEMETRY|RPM|IR|ASSET|ORPHAN)_[A-Z0-9_]+\b/g)) {
    const errCode = match[0];
    if (NON_ERROR_IDENTIFIERS.has(errCode)) continue;
    assert.ok(knownErrorCodes.has(errCode), `${rel}: 引用了未在任何 Schema 定义的错误码 ${errCode}`);
    totalErrRefsChecked += 1;
  }

  // 2c. 校验站内相对链接与文档图片链接
  const dir = path.dirname(file);
  for (const match of raw.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    const targetRaw = match[1].trim().split('#')[0];
    if (!targetRaw || targetRaw.startsWith('http://') || targetRaw.startsWith('https://') || targetRaw.startsWith('mailto:')) {
      continue;
    }
    let candidatePaths = [];
    if (targetRaw.startsWith('/')) {
      const clean = targetRaw.slice(1);
      candidatePaths = [
        path.join(DOCS_DIR, 'public', clean),
        path.join(DOCS_DIR, clean),
        path.join(DOCS_DIR, `${clean}.md`),
        path.join(DOCS_DIR, clean, 'index.md'),
      ];
    } else {
      candidatePaths = [
        path.join(dir, targetRaw),
        path.join(dir, `${targetRaw}.md`),
        path.join(dir, targetRaw, 'index.md'),
      ];
    }
    const exists = candidatePaths.some((p) => fs.existsSync(p) && fs.statSync(p).isFile());
    assert.ok(exists, `${rel}: 断链 (${match[1]})`);
    totalLinksChecked += 1;
  }

  // 2d. 内容卫生扫描
  for (const rule of HYGIENE_PATTERNS) {
    assert.equal(rule.regex.test(raw), false, `${rel}: 触发内容卫生拦截 (${rule.label})`);
  }
}

// 3. 确认每个 Schema 都至少被文档站通过 <SchemaTable> 自动渲染一次
for (const schemaName of expectedSchemas) {
  assert.ok(
    renderedSchemas.has(schemaName),
    `schemas/${schemaName}.schema.json 未在任何 docs-site/**/*.md 中通过 <SchemaTable name="${schemaName}" /> 渲染`,
  );
}

// 4. 对仓库根文档与脚本做基础卫生扫描（排除漏报目录）
for (const topFile of ['README.md', 'AGENTS.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md']) {
  const full = path.join(ROOT, topFile);
  if (!fs.existsSync(full)) continue;
  const text = fs.readFileSync(full, 'utf8');
  assert.equal(/\/(?:home|Users)\/[A-Za-z0-9._-]+/u.test(text), false, `${topFile}: 不得包含本机绝对用户路径`);
  assert.equal(TOKEN_PREFIX_REGEX.test(text), false, `${topFile}: 不得包含令牌前缀`);
}

console.log(
  `[check:refs] OK: ${mdFiles.length} docs, ${renderedSchemas.size}/${expectedSchemas.size} schemas auto-rendered, ${totalInvRefsChecked} INV refs, ${totalErrRefsChecked} error refs, ${totalLinksChecked} internal links, 0 hygiene issues.`,
);
