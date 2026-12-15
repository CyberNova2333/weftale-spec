import { defineConfig } from 'vitepress';

const zhSidebar = [
  {
    text: '总纲与架构决策 (ADR)',
    collapsed: false,
    items: [
      { text: 'ADR 索引', link: '/adr/' },
      { text: 'ADR-0001 五域架构与仓库边界', link: '/adr/ADR-0001-five-domain-architecture' },
      { text: 'ADR-0002 Studio IDE 与 SDK 边界', link: '/adr/ADR-0002-studio-ide-sdk-boundary' },
      { text: 'ADR-0003 遥测契约与裁剪定案', link: '/adr/ADR-0003-telemetry-contract-and-gating' },
      { text: 'ADR-0004 同 Realm 信任边界与局限', link: '/adr/ADR-0004-same-realm-trust-boundary' },
      { text: 'ADR-0005 后量子签名与信任锚点', link: '/adr/ADR-0005-post-quantum-signing-and-trust-anchors' },
      { text: 'ADR-0006 acgcore WASM 与隔离解码', link: '/adr/ADR-0006-acgcore-wasm-and-isolated-codecs' },
      { text: 'ADR-0007 N-1 兼容窗口与槽位弃用', link: '/adr/ADR-0007-n-minus-1-compatibility-and-slot-deprecation' },
    ],
  },
  {
    text: '核心概念与安全模型',
    collapsed: false,
    items: [
      { text: '单元四档分类与写边判据', link: '/concepts/classification' },
      { text: '插槽、policy 与依赖级联', link: '/concepts/slots-and-policy' },
      { text: '信任边界、审计与知情权', link: '/concepts/trust-and-audit' },
      { text: '分发包、翻译层与协议中立', link: '/concepts/packages-and-translation' },
      { text: '核心术语速查', link: '/concepts/glossary' },
    ],
  },
  {
    text: '运行时与安全规范',
    collapsed: false,
    items: [
      { text: '大插件模型、能力清单与命名', link: '/specs/runtime/plugin-model' },
      { text: '根插件名单（RPM v1）', link: '/specs/runtime/rpm' },
      { text: '装载管线与双阶段 Guard', link: '/specs/runtime/loader-and-guard' },
      { text: '签名链、后量子基准与 TOFU', link: '/specs/security/signing-and-tofu' },
      { text: '内部剧本 IR（Script Graph v1）', link: '/specs/runtime/script-ir' },
      { text: 'Asset 资源管线与自动变体', link: '/specs/runtime/asset-pipeline' },
      { text: '孤儿数据追踪与启动期 GC', link: '/specs/runtime/orphan-gc' },
    ],
  },
  {
    text: '发行、平台与外域契约',
    collapsed: false,
    items: [
      { text: '发行配置（Distribution Profile）', link: '/specs/distribution/profile' },
      { text: 'Web 与 Tauri 双端平台矩阵', link: '/specs/platform/host-matrix' },
      { text: 'Studio IDE SDK 委派协议', link: '/specs/editor/studio-sdk' },
      { text: '轻量遥测上报契约', link: '/specs/telemetry/envelope' },
    ],
  },
  {
    text: '治理、迁移与自检',
    collapsed: false,
    items: [
      { text: '双层文档分工与旧文稿拆解清单', link: '/governance/documentation-tiers' },
      { text: '规范演进与自检流水线', link: '/governance/spec-evolution' },
      { text: '属性测试与未来 Quint 路线', link: '/formal/' },
    ],
  },
];

const enSidebar = [
  {
    text: 'Overview (EN Entry)',
    collapsed: false,
    items: [
      { text: 'English Summary', link: '/en/' },
    ],
  },
  {
    text: 'Architecture Decisions (ZH)',
    collapsed: false,
    items: [
      { text: 'ADR Index', link: '/adr/' },
      { text: 'ADR-0001 Five-Domain Architecture', link: '/adr/ADR-0001-five-domain-architecture' },
      { text: 'ADR-0002 Studio IDE & SDK Boundary', link: '/adr/ADR-0002-studio-ide-sdk-boundary' },
      { text: 'ADR-0003 Telemetry & Gating', link: '/adr/ADR-0003-telemetry-contract-and-gating' },
      { text: 'ADR-0004 Same-Realm Trust Boundary', link: '/adr/ADR-0004-same-realm-trust-boundary' },
      { text: 'ADR-0005 Post-Quantum Signing', link: '/adr/ADR-0005-post-quantum-signing-and-trust-anchors' },
      { text: 'ADR-0006 acgcore WASM Isolation', link: '/adr/ADR-0006-acgcore-wasm-and-isolated-codecs' },
      { text: 'ADR-0007 N-1 Compatibility', link: '/adr/ADR-0007-n-minus-1-compatibility-and-slot-deprecation' },
    ],
  },
  {
    text: 'Concepts & Security (ZH)',
    collapsed: false,
    items: [
      { text: 'Four-Tier Classification', link: '/concepts/classification' },
      { text: 'Slots, Policy & Cascade', link: '/concepts/slots-and-policy' },
      { text: 'Trust, Audit & Visibility', link: '/concepts/trust-and-audit' },
      { text: 'Packages & Translation', link: '/concepts/packages-and-translation' },
      { text: 'Glossary', link: '/concepts/glossary' },
    ],
  },
  {
    text: 'Runtime, Security & Distribution (ZH)',
    collapsed: false,
    items: [
      { text: 'Large Plugin Model & Naming', link: '/specs/runtime/plugin-model' },
      { text: 'Root Plugin Manifest (RPM v1)', link: '/specs/runtime/rpm' },
      { text: 'Loader Pipeline & Guard', link: '/specs/runtime/loader-and-guard' },
      { text: 'Signing & TOFU', link: '/specs/security/signing-and-tofu' },
      { text: 'Script Graph IR v1', link: '/specs/runtime/script-ir' },
      { text: 'Asset Pipeline & Variants', link: '/specs/runtime/asset-pipeline' },
      { text: 'Orphan Tracking & GC', link: '/specs/runtime/orphan-gc' },
      { text: 'Distribution Profile', link: '/specs/distribution/profile' },
      { text: 'Host Platform Matrix', link: '/specs/platform/host-matrix' },
      { text: 'Studio SDK Delegation', link: '/specs/editor/studio-sdk' },
      { text: 'Telemetry Envelope', link: '/specs/telemetry/envelope' },
    ],
  },
  {
    text: 'Governance & Verification (ZH)',
    collapsed: false,
    items: [
      { text: 'Two-Tier Documentation Model', link: '/governance/documentation-tiers' },
      { text: 'Spec Evolution & Checks', link: '/governance/spec-evolution' },
      { text: 'Property Tests & Formal Roadmap', link: '/formal/' },
    ],
  },
];

export default defineConfig({
  cleanUrls: true,
  lastUpdated: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
  ],
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: 'Weftale · 织叙 契约与规范',
      description: 'Weftale 五域架构总纲、JSON Schema、架构决策记录（ADR）与跨仓黄金测试向量唯一事实源',
      themeConfig: {
        nav: [
          { text: '总纲与 ADR', link: '/adr/' },
          { text: '核心概念', link: '/concepts/classification' },
          { text: '运行时与安全', link: '/specs/runtime/plugin-model' },
          { text: '发行与外域', link: '/specs/distribution/profile' },
          { text: '治理与验证', link: '/governance/documentation-tiers' },
          { text: '使用文档', link: 'https://docs.cbnv.me/weftale/' },
        ],
        sidebar: zhSidebar,
        outline: { level: [2, 3], label: '本页目录' },
        docFooter: { prev: '上一篇', next: '下一篇' },
        lastUpdatedText: '最后更新',
        returnToTopLabel: '回到顶部',
        sidebarMenuLabel: '菜单',
        darkModeSwitchLabel: '主题',
        lightModeSwitchTitle: '切换到浅色模式',
        darkModeSwitchTitle: '切换到深色模式',
        footer: {
          message: '规范正文与图表：CC BY-SA 4.0 · Schema / 向量 / 校验代码：Apache-2.0',
          copyright: 'Weftale Spec',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      title: 'Weftale Spec',
      description: 'Authoritative contracts, five-domain architecture ADRs, JSON Schemas and conformance vectors for Weftale.',
      themeConfig: {
        nav: [
          { text: 'English Home', link: '/en/' },
          { text: 'ADRs', link: '/adr/' },
          { text: 'Concepts', link: '/concepts/classification' },
          { text: 'Runtime', link: '/specs/runtime/plugin-model' },
          { text: 'Profile', link: '/specs/distribution/profile' },
          { text: 'User Guide', link: 'https://docs.cbnv.me/weftale/en/' },
        ],
        sidebar: enSidebar,
        outline: { level: [2, 3], label: 'On this page' },
        docFooter: { prev: 'Previous spec', next: 'Next spec' },
        lastUpdatedText: 'Last updated',
        returnToTopLabel: 'Return to top',
        sidebarMenuLabel: 'Menu',
        darkModeSwitchLabel: 'Appearance',
        lightModeSwitchTitle: 'Switch to light theme',
        darkModeSwitchTitle: 'Switch to dark theme',
        footer: {
          message: 'Spec Prose & Diagrams: CC BY-SA 4.0 · Schemas, Vectors & Scripts: Apache-2.0',
          copyright: 'Weftale Spec',
        },
      },
    },
  },
  themeConfig: {
    i18nRouting: false,
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索规范', buttonAriaLabel: '搜索规范' },
              modal: {
                noResultsText: '没有找到匹配条文',
                resetButtonTitle: '清除查询',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
              },
            },
          },
          en: {
            translations: {
              button: { buttonText: 'Search specs', buttonAriaLabel: 'Search specifications' },
              modal: {
                noResultsText: 'No matching specification found',
                resetButtonTitle: 'Reset query',
                footer: { selectText: 'Select', navigateText: 'Navigate', closeText: 'Close' },
              },
            },
          },
        },
      },
    },
    socialLinks: [
      { icon: 'github', link: 'https://github.com/CyberNova2333/weftale-spec' },
    ],
  },
});
