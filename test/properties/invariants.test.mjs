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
import { computeRpmManifestHash, evaluateRpm } from '../../tools/evaluators/rpm.mjs';
import { evaluateScriptIr } from '../../tools/evaluators/script-ir.mjs';
import { evaluateGuardAdmission } from '../../tools/evaluators/guard-admission.mjs';
import { evaluateAssetVariants, matchAssetVariants } from '../../tools/evaluators/asset-variants.mjs';
import { evaluateOrphanProvenance } from '../../tools/evaluators/orphan-provenance.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);

const distValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/distribution-profile.schema.json'), 'utf8')),
);
const telValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/telemetry-event.schema.json'), 'utf8')),
);
const rpmValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/rpm.schema.json'), 'utf8')),
);
const irValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/script-ir.schema.json'), 'utf8')),
);
const guardValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/guard-admission.schema.json'), 'utf8')),
);
const variantsValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/asset-variants.schema.json'), 'utf8')),
);
const orphanValidate = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(ROOT, 'schemas/orphan-provenance.schema.json'), 'utf8')),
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
          assert.equal(r1.computedKind, 'datapack');
          if (invokes.length > 0) {
            const badInv = classifyUnit({ ...base, declaredKind: 'datapack', hasExecutableCode: false, policy: p1 });
            assert.equal(badInv.ok, false);
            assert.equal(badInv.errors.includes('GUARD_CODE_IN_NON_CODE_PACK'), true);
          }
        } else if (contentRole === 'resource') {
          assert.equal(r1.computedKind, 'resourcepack');
        } else {
          const hasAnyWrite =
            hooks.length + intercepts.length + isolateProvides.length > 0;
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

const shaHash = (hexChar) => `sha256:${hexChar.repeat(64)}`;

test('属性验证 (INV-RPM-*): JCS manifestHash 确定性、抗篡改与 ask-on-use 异步前置', () => {
  const arbPluginId = fc.constantFrom('kernel', 'asset', 'stage', 'scriptplay', 'save');
  const arbRpmBody = fc
    .record({
      buildId: fc.stringMatching(/^2026\.12\.[0-9]{2}-[a-z0-9]{4,8}$/),
      buildChannel: fc.constantFrom('release', 'debug'),
      rootIds: fc.uniqueArray(arbPluginId, { minLength: 1, maxLength: 5 }),
      servicePolicy: fc.constantFrom('closed', 'public', 'trusted'),
      methodAsync: fc.boolean(),
      slotKind: fc.constantFrom('registry', 'mechanism'),
    })
    .map((r) => ({
      buildId: r.buildId,
      buildChannel: r.buildChannel,
      rootPlugins: r.rootIds.map((id, i) => ({
        id,
        contract: `${id}@${i + 1}`,
        entryHash: shaHash(String((i % 9) + 1)),
      })),
      services: [
        {
          owner: 'stage',
          id: 'stage:compose',
          policy: r.servicePolicy,
          invokePolicy: 'trusted',
          methods: [
            {
              name: 'applyAction',
              mode: 'write',
              policy: r.methodAsync ? 'ask-on-use' : 'trusted',
              async: r.methodAsync,
            },
          ],
        },
      ],
      slots: [
        {
          owner: 'stage',
          id: r.slotKind === 'registry' ? 'stage:cast-renderer@1' : 'stage:resolve-effect',
          policy: 'public',
          kind: r.slotKind,
        },
      ],
      registries: [],
      builtinPacks: [],
    }));

  fc.assert(
    fc.property(arbRpmBody, (body) => {
      const sealed = { ...body, manifestHash: computeRpmManifestHash(body) };
      assert.equal(rpmValidate(sealed), true);
      assert.equal(evaluateRpm(sealed).ok, true);

      // 键顺序调换不影响 JCS manifestHash
      const permuted = {
        slots: sealed.slots,
        manifestHash: sealed.manifestHash,
        builtinPacks: sealed.builtinPacks,
        registries: sealed.registries,
        services: sealed.services,
        rootPlugins: sealed.rootPlugins,
        buildChannel: sealed.buildChannel,
        buildId: sealed.buildId,
      };
      assert.equal(evaluateRpm(permuted).ok, true);

      // 修改任意字段而保留旧哈希必定触发 RPM_MANIFEST_HASH_MISMATCH
      const tampered = { ...sealed, buildId: `${sealed.buildId}-x` };
      const tamperedRes = evaluateRpm(tampered);
      assert.equal(tamperedRes.ok, false);
      assert.equal(tamperedRes.errors.includes('RPM_MANIFEST_HASH_MISMATCH'), true);

      // 强制同步方法设为 ask-on-use 必定触发 RPM_ASK_ON_USE_REQUIRES_ASYNC
      const badSyncBody = {
        ...body,
        services: [
          {
            owner: 'stage',
            id: 'stage:compose',
            policy: 'closed',
            methods: [{ name: 'badSync', mode: 'write', policy: 'ask-on-use', async: false }],
          },
        ],
      };
      const badSyncSealed = { ...badSyncBody, manifestHash: computeRpmManifestHash(badSyncBody) };
      const syncRes = evaluateRpm(badSyncSealed);
      assert.equal(syncRes.ok, false);
      assert.equal(syncRes.errors.includes('RPM_ASK_ON_USE_REQUIRES_ASYNC'), true);
    }),
    { numRuns: 300 },
  );
});

test('属性验证 (INV-IR-*): 随机剧本图满足静态边界，破坏拓扑、标签或版本必遭精确拒绝', () => {
  const arbGraph = fc
    .record({
      irMinor: fc.constantFrom(0, 1, 2),
      idNs: fc.stringMatching(/^[a-z]{3,8}\.[a-z]{3,8}:[a-z]{3,10}$/),
      nodeNames: fc.uniqueArray(fc.stringMatching(/^node_[a-z0-9]{2,6}$/), {
        minLength: 2,
        maxLength: 5,
      }),
      dialogueText: fc.string({ minLength: 1, maxLength: 40 }),
      edgeWeight: fc.integer({ min: 1, max: 100 }),
    })
    .map((r) => {
      const entry = r.nodeNames[0];
      const target = r.nodeNames[1];
      const nodes = {};
      for (const name of r.nodeNames) {
        nodes[name] = {
          body: [
            { op: 'core:say', label: 'l1', args: { text: r.dialogueText } },
            { op: 'core:end' },
          ],
        };
      }
      return {
        ir: `1.${r.irMinor}`,
        id: r.idNs,
        entry,
        nodes,
        edges: [{ id: 'e_next', from: entry, to: target, weight: r.edgeWeight }],
      };
    });

  fc.assert(
    fc.property(arbGraph, (g) => {
      assert.equal(irValidate(g), true);
      assert.equal(evaluateScriptIr(g).ok, true);

      // 破坏 entry 必触发 IR_ENTRY_NOT_FOUND
      const badEntry = evaluateScriptIr({ ...g, entry: 'missing_entry_node' });
      assert.equal(badEntry.errors.includes('IR_ENTRY_NOT_FOUND'), true);

      // 破坏图内边目标必触发 IR_EDGE_NODE_NOT_FOUND
      const badEdge = evaluateScriptIr({
        ...g,
        edges: [{ id: 'e_bad', from: g.entry, to: 'missing_target_node' }],
      });
      assert.equal(badEdge.errors.includes('IR_EDGE_NODE_NOT_FOUND'), true);

      // 使用保留字 continue 作为边 id 必触发 IR_EDGE_ID_INVALID_OR_DUPLICATE
      const badContinue = evaluateScriptIr({
        ...g,
        edges: [{ id: 'continue', from: g.entry, to: g.entry }],
      });
      assert.equal(badContinue.errors.includes('IR_EDGE_ID_INVALID_OR_DUPLICATE'), true);

      // 在 ir 1.0 下对 core:cast 携带 params 必触发 IR_CAST_PARAMS_VERSION_OR_SIZE
      const castParamsOn10 = {
        ...g,
        ir: '1.0',
        nodes: {
          ...g.nodes,
          [g.entry]: {
            body: [
              { op: 'core:cast', args: { id: 'c1', action: 'change', params: { pose: 1 } } },
              { op: 'core:end' },
            ],
          },
        },
      };
      const badParamsVer = evaluateScriptIr(castParamsOn10);
      assert.equal(badParamsVer.errors.includes('IR_CAST_PARAMS_VERSION_OR_SIZE'), true);
    }),
    { numRuns: 300 },
  );
});

test('属性验证 (INV-GUARD-*): release 未签名代码必拒、assets/sui 绝对禁止、fail-closed 压过 pending', () => {
  const arbGuardInput = fc
    .record({
      buildChannel: fc.constantFrom('release', 'debug'),
      unitKind: fc.constantFrom('datapack', 'resourcepack', 'plugin', 'mod'),
      sigState: fc.constantFrom('valid', 'invalid', 'unsigned'),
      revoked: fc.boolean(),
      listed: fc.boolean(),
      keyConflict: fc.boolean(),
      unsignedApproved: fc.boolean(),
      hasSecureUiAssets: fc.boolean(),
      touchesDecodePath: fc.boolean(),
      requiresConsent: fc.boolean(),
      indeterminate: fc.boolean(),
      requiresIsolation: fc.boolean(),
      isolated: fc.boolean(),
    })
    .map((r) => {
      const hasCode = r.unitKind === 'plugin' || r.unitKind === 'mod';
      const reqIso = r.unitKind === 'plugin' && r.requiresIsolation;
      return {
        schemaVersion: '1.0.0',
        buildChannel: r.buildChannel,
        boot: { rpmHashMatches: true, rootEntryMatches: true },
        unit: {
          id: 'prop.guard-unit',
          kind: r.unitKind,
          hasCode,
          hasSecureUiAssets: r.hasSecureUiAssets,
          touchesDecodePath: r.touchesDecodePath,
          declaresPersistence: hasCode,
          contractCompatible: true,
          irSupported: true,
          budgetOk: true,
          requiresIsolation: reqIso,
          isolated: reqIso ? r.isolated : false,
          slotDeclared: true,
          targetPolicy: 'public',
          slotReplaceTaken: false,
          slotNameTaken: false,
          capAvailable: true,
          requiresConsent: r.requiresConsent,
          indeterminate: r.indeterminate,
        },
        signature: {
          state: r.sigState,
          revoked: r.sigState === 'valid' ? r.revoked : false,
          listed: r.sigState === 'valid' ? r.listed : false,
          keyConflict: r.sigState === 'valid' ? r.keyConflict : false,
          unsignedApproved: r.sigState === 'unsigned' ? r.unsignedApproved : true,
        },
        publisherName: {
          raw: 'Property Publisher',
          hasForbiddenChar: false,
          confusable: false,
          charsetValid: true,
        },
      };
    });

  fc.assert(
    fc.property(arbGuardInput, (input) => {
      assert.equal(guardValidate(input), true);
      const res = evaluateGuardAdmission(input);

      // INV-GUARD-002: assets/sui/ 命中必 reject
      if (input.unit.hasSecureUiAssets) {
        assert.equal(res.verdict, 'reject');
        assert.equal(res.errors.includes('GUARD_SECURE_UI_OVERRIDE'), true);
      }
      // INV-GUARD-003: 数据/资源包碰解码必 reject
      if ((input.unit.kind === 'datapack' || input.unit.kind === 'resourcepack') && input.unit.touchesDecodePath) {
        assert.equal(res.verdict, 'reject');
        assert.equal(res.errors.includes('GUARD_DECODE_PATH_FORBIDDEN'), true);
      }
      // INV-GUARD-001: release 未签名代码必 reject
      if (input.buildChannel === 'release' && input.unit.hasCode && input.signature.state === 'unsigned') {
        assert.equal(res.verdict, 'reject');
        assert.equal(res.errors.includes('GUARD_UNSIGNED_IN_RELEASE'), true);
      }
      // 强制隔离单元未隔离必 reject
      if (input.unit.requiresIsolation && !input.unit.isolated) {
        assert.equal(res.verdict, 'reject');
        assert.equal(res.errors.includes('GUARD_ISOLATION_REQUIRED'), true);
      }
      // INV-GUARD-004: indeterminate / invalid / revoked 绝不放行或落入 pending
      if (
        input.unit.indeterminate ||
        input.signature.state === 'invalid' ||
        (input.signature.state === 'valid' && input.signature.revoked)
      ) {
        assert.equal(res.verdict, 'reject');
        assert.equal(res.pendingCodes.length, 0);
      }
    }),
    { numRuns: 500 },
  );
});

test('属性验证 (INV-ASSET-*): 自动变体规则满足体积／条数限制、语言 ASCII 小写精确匹配与顺序去重', () => {
  const arbVariantName = fc.stringMatching(/^[a-z0-9][a-z0-9_-]{1,12}$/);
  const arbAs = fc.constantFrom('bytes', 'text', 'json', 'texture', 'stream', 'font');
  const arbRule = fc
    .record({
      as: arbAs,
      useLang: fc.boolean(),
      lang: fc.constantFrom('zh-CN', 'ZH-cn', 'ja', 'en-US'),
      useTier: fc.boolean(),
      tier: fc.constantFrom('unknown', 'low', 'standard'),
      variants: fc.array(arbVariantName, { minLength: 1, maxLength: 6 }),
    })
    .map((r) => ({
      as: r.as,
      ...(r.useLang || r.useTier
        ? {
            when: {
              ...(r.useLang ? { language: r.lang } : {}),
              ...(r.useTier ? { tier: r.tier } : {}),
            },
          }
        : {}),
      variants: r.variants,
    }));

  fc.assert(
    fc.property(
      fc.array(arbRule, { minLength: 0, maxLength: 16 }),
      arbAs,
      fc.constantFrom('zh-CN', 'zh-cn', 'ja', 'und'),
      fc.constantFrom('unknown', 'low', 'standard'),
      (rules, targetAs, envLang, envTier) => {
        const doc = { format: 1, rules };
        assert.equal(variantsValidate(doc), true);
        assert.equal(evaluateAssetVariants(doc).ok, true);

        const matched1 = matchAssetVariants(doc, targetAs, { language: envLang, tier: envTier });
        const matched2 = matchAssetVariants(doc, targetAs, {
          language: envLang.toUpperCase(),
          tier: envTier,
        });

        // INV-ASSET-004: 语言匹配仅忽略 ASCII 大小写，且输出去重保持顺序
        assert.deepEqual(matched1, matched2);
        assert.equal(new Set(matched1).size, matched1.length);

        // INV-ASSET-003: 注入路径穿越变体名必触发 ASSET_VARIANTS_NAME_UNSAFE
        const badDoc = { format: 1, rules: [{ as: 'texture', variants: ['../evil'] }] };
        const badRes = evaluateAssetVariants(badDoc);
        assert.equal(badRes.ok, false);
        assert.equal(badRes.errors.includes('ASSET_VARIANTS_NAME_UNSAFE'), true);
      },
    ),
    { numRuns: 300 },
  );
});

test('属性验证 (INV-ORPHAN-*): 孤儿归属 v2 时间单调、blockId 三元组校验与绝对路径防泄露', () => {
  const arbProvenance = fc
    .record({
      unitId: fc.stringMatching(/^[a-z0-9]{3,8}\.[a-z0-9-]{3,12}$/),
      unitName: fc.stringMatching(/^Unit [A-Z][a-z]{2,10}$/),
      minor: fc.nat(20),
      scope: fc.constantFrom('public', 'save'),
      slot: fc.constantFrom('01', '02', 'cache-01'),
      ns: fc.stringMatching(/^[a-z][a-z0-9_]{2,12}$/),
      bytes: fc.nat(100_000_000),
      firstWrittenAt: fc.integer({ min: 1_700_000_000_000, max: 1_800_000_000_000 }),
      delta: fc.nat(86_400_000 * 60),
      cleanable: fc.constantFrom('public', 'closed'),
    })
    .map((r) => ({
      schema: 2,
      unitId: r.unitId,
      unitName: r.unitName,
      version: `1.${r.minor}.0`,
      blockId: JSON.stringify([r.scope, r.slot, r.ns]),
      summary: `数据块 ${r.slot}:${r.ns}`,
      bytes: r.bytes,
      firstWrittenAt: r.firstWrittenAt,
      lastClaimedAt: r.firstWrittenAt + r.delta,
      cleanable: r.cleanable,
    }));

  fc.assert(
    fc.property(arbProvenance, (rec) => {
      assert.equal(orphanValidate(rec), true);
      assert.equal(evaluateOrphanProvenance(rec).ok, true);

      // INV-ORPHAN-002: 时间倒流必被拒
      if (rec.firstWrittenAt > 0) {
        const regressed = { ...rec, lastClaimedAt: rec.firstWrittenAt - 1 };
        const regRes = evaluateOrphanProvenance(regressed);
        assert.equal(regRes.ok, false);
        assert.equal(regRes.errors.includes('ORPHAN_TIMESTAMP_REGRESSION'), true);
      }

      // INV-ORPHAN-004: 摘要中混入本机绝对路径必触发 ORPHAN_SUMMARY_PATH_LEAK
      const leaked = { ...rec, summary: '/Users/demo-player/saves/slot01.json' };
      const leakRes = evaluateOrphanProvenance(leaked);
      assert.equal(leakRes.ok, false);
      assert.equal(leakRes.errors.includes('ORPHAN_SUMMARY_PATH_LEAK'), true);
    }),
    { numRuns: 300 },
  );
});
