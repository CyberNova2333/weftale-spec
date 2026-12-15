import { defineConfig } from 'vitepress';

export default defineConfig({
  lang: 'zh-CN',
  title: 'Weftale · 织叙 契约与规范',
  description: 'Weftale 五域架构总纲、JSON Schema、架构决策记录（ADR）与跨仓黄金测试向量唯一事实源',
  cleanUrls: true,
  lastUpdated: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
  ],
  themeConfig: {
    search: {
      provider: 'local',
    },
    outline: {
      level: [2, 3],
      label: '本页目录',
    },
    docFooter: {
      prev: '上一篇',
      next: '下一篇',
    },
    nav: [
      { text: '总纲与 ADR', link: '/adr/' },
      { text: '核心概念', link: '/concepts/classification' },
      { text: '运行时与安全', link: '/specs/runtime/plugin-model' },
      { text: '发行与外域', link: '/specs/distribution/profile' },
      { text: '治理与验证', link: '/governance/documentation-tiers' },
    ],
    sidebar: [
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
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/CyberNova2333/weftale-spec' },
    ],
  },
});
