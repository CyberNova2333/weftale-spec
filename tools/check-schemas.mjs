import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { evaluateDistributionProfile } from './evaluators/distribution-profile.mjs';
import { classifyUnit } from './evaluators/unit-classification.mjs';
import { evaluateTelemetryEvent } from './evaluators/telemetry-event.mjs';
import { evaluateRpm } from './evaluators/rpm.mjs';
import { evaluateScriptIr } from './evaluators/script-ir.mjs';
import { evaluateGuardAdmission } from './evaluators/guard-admission.mjs';
import { evaluateAssetVariants } from './evaluators/asset-variants.mjs';
import { evaluateOrphanProvenance } from './evaluators/orphan-provenance.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

const SUITES = [
  {
    name: 'distribution-profile',
    schemaFile: path.join(ROOT, 'schemas/distribution-profile.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/distribution-profile'),
    schemaInvalidErrorCode: 'DIST_PROFILE_SCHEMA_INVALID',
    evaluate: (input) => evaluateDistributionProfile(input),
  },
  {
    name: 'unit-classification',
    schemaFile: path.join(ROOT, 'schemas/unit-classification.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/unit-classification'),
    schemaInvalidErrorCode: 'GUARD_CLASSIFICATION_MISMATCH',
    evaluate: (input) => classifyUnit(input),
  },
  {
    name: 'telemetry-event',
    schemaFile: path.join(ROOT, 'schemas/telemetry-event.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/telemetry'),
    schemaInvalidErrorCode: 'TELEMETRY_SCHEMA_INVALID',
    evaluate: (input) => evaluateTelemetryEvent(input),
  },
  {
    name: 'rpm',
    schemaFile: path.join(ROOT, 'schemas/rpm.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/rpm'),
    schemaInvalidErrorCode: 'RPM_SCHEMA_INVALID',
    evaluate: (input) => evaluateRpm(input),
  },
  {
    name: 'script-ir',
    schemaFile: path.join(ROOT, 'schemas/script-ir.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/script-ir'),
    schemaInvalidErrorCode: 'IR_SCHEMA_INVALID',
    evaluate: (input) => evaluateScriptIr(input),
  },
  {
    name: 'guard-admission',
    schemaFile: path.join(ROOT, 'schemas/guard-admission.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/guard-admission'),
    schemaInvalidErrorCode: 'GUARD_SCHEMA_INVALID',
    evaluate: (input) => evaluateGuardAdmission(input),
  },
  {
    name: 'asset-variants',
    schemaFile: path.join(ROOT, 'schemas/asset-variants.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/asset-variants'),
    schemaInvalidErrorCode: 'ASSET_VARIANTS_SCHEMA_INVALID',
    evaluate: (input) => evaluateAssetVariants(input),
  },
  {
    name: 'orphan-provenance',
    schemaFile: path.join(ROOT, 'schemas/orphan-provenance.schema.json'),
    conformanceDir: path.join(ROOT, 'conformance/orphan-provenance'),
    schemaInvalidErrorCode: 'ORPHAN_SCHEMA_INVALID',
    evaluate: (input) => evaluateOrphanProvenance(input),
  },
];

function readJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({
      file: f,
      data: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')),
    }));
}

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

let totalValid = 0;
let totalInvalid = 0;

for (const suite of SUITES) {
  const schema = JSON.parse(fs.readFileSync(suite.schemaFile, 'utf8'));
  assert.ok(schema.$id, `${suite.name}: 缺少 $id`);
  assert.ok(schema.title, `${suite.name}: 缺少 title`);
  assert.ok(schema.description, `${suite.name}: 缺少 description`);
  assert.ok(Array.isArray(schema['x-invariants']) && schema['x-invariants'].length > 0, `${suite.name}: 缺少 x-invariants`);
  assert.ok(Array.isArray(schema['x-error-codes']) && schema['x-error-codes'].length > 0, `${suite.name}: 缺少 x-error-codes`);

  const validate = ajv.compile(schema);
  const validCases = readJsonFiles(path.join(suite.conformanceDir, 'valid'));
  const invalidCases = readJsonFiles(path.join(suite.conformanceDir, 'invalid'));

  assert.ok(validCases.length > 0, `${suite.name}: valid 黄金向量不能为空`);
  assert.ok(invalidCases.length > 0, `${suite.name}: invalid 黄金向量不能为空`);

  for (const { file, data } of validCases) {
    const schemaOk = validate(data.input);
    assert.equal(
      schemaOk,
      true,
      `${suite.name}/valid/${file} Schema 校验失败: ${JSON.stringify(validate.errors)}`,
    );
    const evalRes = suite.evaluate(data.input);
    assert.equal(
      evalRes.ok,
      true,
      `${suite.name}/valid/${file} 判定器失败: ${JSON.stringify(evalRes.errors)}`,
    );
    totalValid += 1;
  }

  const coveredErrorCodes = new Set();

  for (const { file, data } of invalidCases) {
    assert.ok(data.expectedErrorCode, `${suite.name}/invalid/${file} 缺少 expectedErrorCode`);
    const schemaOk = validate(data.input);
    const evalRes = suite.evaluate(data.input);
    const emitted = new Set(evalRes.errors);
    if (!schemaOk) {
      emitted.add(suite.schemaInvalidErrorCode);
    }
    assert.equal(
      schemaOk && evalRes.ok,
      false,
      `${suite.name}/invalid/${file} 本应被拒绝却通过校验`,
    );
    assert.ok(
      emitted.has(data.expectedErrorCode),
      `${suite.name}/invalid/${file} 期望错误码 ${data.expectedErrorCode}，实际得到 ${JSON.stringify([...emitted])}`,
    );
    coveredErrorCodes.add(data.expectedErrorCode);
    totalInvalid += 1;
  }

  const declaredCodes = schema['x-error-codes'].map((item) => item.code);
  for (const code of declaredCodes) {
    assert.ok(
      coveredErrorCodes.has(code),
      `${suite.name}: 标准错误码 ${code} 尚未在 conformance/${path.basename(suite.conformanceDir)}/invalid/ 中提供对照黄金向量`,
    );
  }
}

console.log(
  `[check:schemas] OK: ${SUITES.length} schemas compiled, ${totalValid} valid vectors passed, ${totalInvalid} invalid vectors rejected with exact expected error codes (100% error-code coverage).`,
);
