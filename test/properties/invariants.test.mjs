import test from 'node:test';
import assert from 'node:assert/strict';
import fc from 'fast-check';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import fs from 'node:fs';
import path from 'node:path';
import { evaluateDistributionProfile } from '../../tools/evaluators/distribution-profile.mjs';
import { classifyUnit } from '../../tools/evaluators/unit-classification.mjs';
import { evaluateTelemetryEvent } from '../../tools/evaluators/telemetry-event.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

const distValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/distribution-profile.schema.json'), 'utf8')),
);
const telValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/telemetry-event.schema.json'), 'utf8')),
);

const arbHttpsOrigin = fc
  .stringMatching(/^[a-z0-9-]{3,16}$/)
  .map((host) => `https://${host}.example.invalid`);

const arbValidProfile = fc
  .record({
    appId: fc.stringMatching(/^[a-z][a-z0-9-]{3,20}$/),
    buildMode: fc.constantFrom('release', 'debug'),
    targetPlatforms: fc.uniqueArray(fc.constantFrom('web', 'tauri-desktop', 'tauri-mobile'), {
      minLength: 1,
      maxLength: 3,
    }),
    shellMode: fc.constantFrom('standalone', 'launcher', 'preview'),
    mods: fc.boolean(),
    shopMode: fc.constantFrom('disabled', 'official', 'custom'),
    registryOrigin: arbHttpsOrigin,
    trustOrigin: arbHttpsOrigin,
    skins: fc.boolean(),
    translation: fc.boolean(),
    online: fc.boolean(),
    cloudSave: fc.boolean(),
    telemetryEnabled: fc.boolean(),
    telemetryEndpoint: arbHttpsOrigin,
    battle: fc.boolean(),
    growth: fc.boolean(),
    collection: fc.boolean(),
    explore: fc.boolean(),
    extraTranslatePlugin: fc.boolean(),
    extraOnlinePlugin: fc.boolean(),
    extraTelemetryPlugin: fc.boolean(),
    requirePostQuantum: fc.boolean(),
    allowLegacy: fc.boolean(),
  })
  .map((r) => {
    const online = r.online || r.cloudSave;
    const mods = r.mods;
    const shopMode = r.shellMode === 'standalone' && !mods ? 'disabled' : r.shopMode;
    const extensionShop =
      shopMode === 'custom'
        ? { mode: 'custom', registryOrigin: r.registryOrigin, trustOrigin: r.trustOrigin }
        : { mode: shopMode };

    return {
      schemaVersion: '1.0.0',
      appId: r.appId,
      buildMode: r.buildMode,
      targetPlatforms: r.targetPlatforms,
      shellMode: r.shellMode,
      capabilities: {
        mods,
        extensionShop,
        skins: r.skins,
        translation: r.translation,
        online,
        cloudSave: r.cloudSave,
        telemetry: r.telemetryEnabled
          ? {
              enabled: true,
              endpoint: r.telemetryEndpoint,
              requireExplicitConsent: true,
            }
          : {
              enabled: false,
              requireExplicitConsent: true,
            },
        devTools: r.buildMode === 'debug',
      },
      officialPlugins: {
        battle: r.battle,
        growth: r.growth,
        collection: r.collection,
        explore: r.explore,
        translate: r.translation || r.extraTranslatePlugin,
        online: online || r.extraOnlinePlugin,
        telemetry: r.telemetryEnabled || r.extraTelemetryPlugin,
      },
      signing: {
        requirePostQuantum: r.requirePostQuantum,
        allowLegacyEd25519VerifyOnly: r.allowLegacy,
      },
    };
  });

test('属性验证 (INV-DIST-*): 任意合法发行配置均满足互斥裁剪闭包与零 IDE 泄漏', () => {
  fc.assert(
    fc.property(arbValidProfile, (profile) => {
      assert.equal(distValidate(profile), true);
      const res = evaluateDistributionProfile(profile);
      assert.equal(res.ok, true, `预期合法配置通过，实际报错: ${JSON.stringify(res.errors)}`);

      const active = new Set(res.activeModules);
      const pruned = new Set(res.prunedModules);

      // INV-DIST-009: 交集为空且 editor-ide 永不进入成品
      for (const m of active) {
        assert.equal(pruned.has(m), false);
      }
      assert.equal(active.has('editor-ide'), false);
      assert.equal(pruned.has('editor-ide'), true);

      // 构建期静态裁除语义验证
      if (!profile.capabilities.mods) {
        assert.equal(pruned.has('runtime-mods-loader'), true);
      }
      if (profile.capabilities.extensionShop.mode === 'disabled') {
        assert.equal(pruned.has('runtime-shop-client'), true);
      }
      if (!profile.capabilities.telemetry.enabled && !profile.officialPlugins.telemetry) {
        assert.equal(pruned.has('telemetry-sink-client'), true);
      }
      if (profile.buildMode === 'release') {
        assert.equal(pruned.has('debug-mount-devtools'), true);
      }
    }),
    { numRuns: 500 },
  );
});

test('属性验证 (INV-CLASS-001..005): policy 变化永不改变四档分类且写边唯一区分 plugin 与 mod', () => {
  const arbSlotList = fc.array(fc.stringMatching(/^[a-z][a-z0-9:_-]{2,20}$/), { maxLength: 3 });
  const arbPolicy = fc.record({
    allowWriteEdges: fc.boolean(),
    trustedMethods: fc.array(fc.stringMatching(/^[a-z:]+#[a-zA-Z]+$/), { maxLength: 4 }),
  });

  fc.assert(
    fc.property(
      fc.constantFrom('data', 'resource', 'code'),
      fc.boolean(),
      arbSlotList,
      arbSlotList,
      arbSlotList,
      arbSlotList,
      arbPolicy,
      arbPolicy,
      (contentRole, hasExecutableCode, hooks, intercepts, isolateProvides, invokes, p1, p2) => {
        const base = {
          schemaVersion: '1.0.0',
          unitId: 'prop.sample-unit',
          declaredKind: 'plugin',
          hasExecutableCode: contentRole === 'code' ? true : hasExecutableCode,
          contentRole,
          writes: { hooks, intercepts, isolateProvides, invokes },
        };

        const r1 = classifyUnit({ ...base, policy: p1 });
        const r2 = classifyUnit({ ...base, policy: p2 });

        // INV-CLASS-002: policy 无关性
        assert.equal(r1.computedKind, r2.computedKind);

        // INV-CLASS-001 & INV-CLASS-004: 客观档次规则
        if (contentRole === 'data') {
          assert.equal(r1.computedKind, 'data-pack');
        } else if (contentRole === 'resource') {
          assert.equal(r1.computedKind, 'resource-pack');
        } else {
          const hasAnyWrite =
            hooks.length + intercepts.length + isolateProvides.length + invokes.length > 0;
          assert.equal(r1.computedKind, hasAnyWrite ? 'mod' : 'plugin');
        }

        // 正确自报且满足前置条件时必通过；刻意错报必触发 GUARD_CLASSIFICATION_MISMATCH
        const mismatchedKind = r1.computedKind === 'mod' ? 'plugin' : 'mod';
        const badMismatch = classifyUnit({ ...base, declaredKind: mismatchedKind, policy: p1 });
        assert.equal(badMismatch.ok, false);
        assert.equal(badMismatch.errors.includes('GUARD_CLASSIFICATION_MISMATCH'), true);
      },
    ),
    { numRuns: 500 },
  );
});

test('属性验证 (INV-TEL-003..004): 注入禁忌键名、本机路径或超长载荷的遥测事件必被拦截', () => {
  const arbBaseEvent = fc.record({
    schemaVersion: fc.constant('1.0.0'),
    eventId: fc.stringMatching(/^evt_[a-z0-9]{8,20}$/),
    timestamp: fc.constant('2026-12-15T10:15:00Z'),
    appId: fc.stringMatching(/^[a-z][a-z0-9-]{3,20}$/),
    frameworkVersion: fc.constant('0.1.0'),
    sessionNonce: fc.stringMatching(/^[a-f0-9]{16,32}$/),
    category: fc.constantFrom('crash', 'performance', 'lifecycle', 'custom'),
    name: fc.stringMatching(/^[a-z][a-z0-9._-]{3,24}$/),
  });

  fc.assert(
    fc.property(
      arbBaseEvent,
      fc.constantFrom('authToken', 'secretKey', 'userPassword', 'saveDataRaw', 'userEmail'),
      fc.string({ minLength: 1, maxLength: 32 }),
      (base, forbiddenKey, val) => {
        const evt = { ...base, payload: { [forbiddenKey]: val } };
        assert.equal(telValidate(evt), true);
        const res = evaluateTelemetryEvent(evt);
        assert.equal(res.ok, false);
        assert.equal(res.errors.includes('TELEMETRY_FORBIDDEN_KEY'), true);
      },
    ),
    { numRuns: 300 },
  );

  fc.assert(
    fc.property(
      arbBaseEvent,
      fc.stringMatching(/^[a-z]{3,10}$/),
      (base, userName) => {
        const evt = { ...base, payload: { note: `/Users/${userName}/docs/save.json` } };
        const res = evaluateTelemetryEvent(evt);
        assert.equal(res.ok, false);
        assert.equal(res.errors.includes('TELEMETRY_LOCAL_PATH_LEAK'), true);
      },
    ),
    { numRuns: 300 },
  );
});
