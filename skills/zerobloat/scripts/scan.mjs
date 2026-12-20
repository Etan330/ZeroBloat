#!/usr/bin/env node
/**
 * ZeroBloat read-only full-machine AI agent, rule, and skill scanner.
 *
 * Strictly read-only: never creates, edits, moves, or deletes any file.
 * Zero runtime dependencies: Node.js ESM built-ins only.
 *
 * Multi-agent path registry inspired by MIT-licensed vercel-labs/skills and
 * dyoshikawa/rulesync; 3-signal detection (config + CLI + .app) inspired by Orca;
 * advisory log usage hints inspired by MIT-licensed Trkzi-Omar/prune-skills;
 * evidence-backed dead-path checking inspired by MIT-licensed aka-luan/doc-cleanup.
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const THRESHOLDS = Object.freeze({
  skillMaxLines: 150,
  ruleMaxLines: 120,
  descriptionMaxChars: 500,
  alwaysOnTokenBudget: 4000,
  overlapMinShared: 3,
  overlapJaccard: 0.25,
  overlapContainment: 0.45,
  namespaceCrowdMin: 5,
  usageLogDefaultDays: 30,
  usageMaxFiles: 400,
  usageMaxBytesPerFile: 2 * 1024 * 1024,
});

const PROTECTED_SEGMENTS = Object.freeze([
  '.system',
  'builtin/skills',
  '.orca-skill-digests',
  '.git',
  'node_modules',
]);

const EN_STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'have',
  'in', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'this', 'to', 'use',
  'used', 'user', 'using', 'when', 'with', 'you', 'your', 'will', 'can', 'may',
  'if', 'into', 'not', 'no', 'do', 'does', 'all', 'any', 'also', 'wants', 'want',
  'need', 'needs', 'should', 'would', 'could', 'they', 'them', 'their', 'about',
  'skill', 'skills',
]);

const CJK_STOP_BIGRAMS = new Set([
  '的时', '时候', '可以', '进行', '一个', '使用', '用于', '如果', '需要', '以及',
  '或者', '因为', '所以', '并且', '但是', '这个', '那个', '我们', '你们', '他们',
  '用户', '通过', '已经', '不会', '没有', '不是', '就是',
]);

const PRIVACY_PATTERNS = [
  { id: 'anthropic-key', severity: 'high', label: 'Anthropic API key', re: /\bsk-ant-[A-Za-z0-9_-]{16,}\b/g },
  { id: 'openai-key', severity: 'high', label: 'OpenAI-style API key', re: /\bsk-(?!ant-)[A-Za-z0-9_-]{16,}\b/g },
  { id: 'github-token', severity: 'high', label: 'GitHub token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g },
  { id: 'github-pat', severity: 'high', label: 'GitHub fine-grained PAT', re: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/g },
  { id: 'google-api-key', severity: 'high', label: 'Google API key', re: /\bAIza[0-9A-Za-z\-_]{20,}\b/g },
  { id: 'slack-token', severity: 'high', label: 'Slack token', re: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g },
  { id: 'aws-access-key', severity: 'high', label: 'AWS access key ID', re: /\bAKIA[0-9A-Z]{16}\b/g },
  { id: 'private-key', severity: 'high', label: 'Private key header', re: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/g },
  {
    id: 'home-path',
    severity: 'high',
    label: 'Hardcoded user home path',
    re: /(?:\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/|C:\\Users\\[A-Za-z0-9._-]+\\)/g,
  },
  {
    id: 'private-ip',
    severity: 'medium',
    label: 'Private LAN IPv4 address',
    re: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})\b/g,
  },
];

function getEnvDir(ctx, envVar, fallbackRel) {
  if (ctx.env && ctx.env[envVar] && ctx.env[envVar].trim()) {
    return ctx.env[envVar].trim();
  }
  return path.join(ctx.home, fallbackRel);
}

function getConfigHome(ctx) {
  return getEnvDir(ctx, 'XDG_CONFIG_HOME', '.config');
}

function resolveOpenClawSkillsDir(ctx) {
  for (const rel of ['.openclaw', '.clawdbot', '.moltbot']) {
    if (safeExists(path.join(ctx.home, rel))) {
      return path.join(ctx.home, rel, 'skills');
    }
  }
  return path.join(ctx.home, '.openclaw', 'skills');
}

/**
 * Data-driven registry covering 40+ AI coding agents & orchestrators.
 * Combines config footprints, CLI binaries in PATH, and macOS .app bundles.
 */
function buildAgentRegistry() {
  const universalSkills = (ctx) => [path.join(ctx.home, '.agents', 'skills')];
  const projectUniversalSkills = (proj) => [path.join(proj, '.agents', 'skills')];

  return [
    // Universal hub
    {
      id: 'agents-shared',
      name: 'Shared Hub (~/.agents)',
      category: 'hub',
      universalSkills: true,
      configMarkers: (ctx) => [path.join(ctx.home, '.agents')],
      bins: [],
      apps: [],
      activeSkillDirs: universalSkills,
      legacySkillDirs: () => [],
      ruleFiles: (ctx) => [
        path.join(ctx.home, '.agents', 'AGENTS.md'),
        path.join(ctx.home, '.agents', 'SOUL.md'),
        path.join(ctx.home, '.agents', 'memory.md'),
      ],
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectRuleFiles: (proj) => [path.join(proj, 'AGENTS.md')],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
    // Primary agents
    {
      id: 'claude-code',
      name: 'Claude Code',
      category: 'primary',
      universalSkills: false,
      configMarkers: (ctx) => [getEnvDir(ctx, 'CLAUDE_CONFIG_DIR', '.claude')],
      bins: ['claude'],
      apps: ['Claude.app'],
      activeSkillDirs: (ctx) => [path.join(getEnvDir(ctx, 'CLAUDE_CONFIG_DIR', '.claude'), 'skills')],
      legacySkillDirs: () => [],
      ruleFiles: (ctx) => {
        const dir = getEnvDir(ctx, 'CLAUDE_CONFIG_DIR', '.claude');
        return [path.join(dir, 'CLAUDE.md'), path.join(dir, 'AGENTS.md')];
      },
      ruleDirs: (ctx) => [path.join(getEnvDir(ctx, 'CLAUDE_CONFIG_DIR', '.claude'), 'rules')],
      projectSkillDirs: (proj) => [path.join(proj, '.claude', 'skills')],
      projectRuleFiles: (proj) => [
        path.join(proj, 'CLAUDE.md'),
        path.join(proj, '.claude', 'CLAUDE.md'),
      ],
      projectRuleDirs: (proj) => [path.join(proj, '.claude', 'rules')],
      logDirs: (ctx) => [path.join(getEnvDir(ctx, 'CLAUDE_CONFIG_DIR', '.claude'), 'projects')],
    },
    {
      id: 'codex',
      name: 'Codex',
      category: 'primary',
      universalSkills: true,
      configMarkers: (ctx) => [getEnvDir(ctx, 'CODEX_HOME', '.codex')],
      bins: ['codex'],
      apps: ['Codex.app'],
      activeSkillDirs: universalSkills,
      legacySkillDirs: (ctx) => [path.join(getEnvDir(ctx, 'CODEX_HOME', '.codex'), 'skills')],
      ruleFiles: (ctx) => [path.join(getEnvDir(ctx, 'CODEX_HOME', '.codex'), 'AGENTS.md')],
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectLegacySkillDirs: (proj) => [path.join(proj, '.codex', 'skills')],
      projectRuleFiles: (proj) => [path.join(proj, '.codex', 'AGENTS.md')],
      projectRuleDirs: () => [],
      logDirs: (ctx) => {
        const dir = getEnvDir(ctx, 'CODEX_HOME', '.codex');
        return [path.join(dir, 'sessions'), path.join(dir, 'archived_sessions')];
      },
    },
    {
      id: 'antigravity',
      name: 'Antigravity',
      category: 'primary',
      universalSkills: false,
      configMarkers: (ctx) => [
        path.join(ctx.home, '.gemini', 'antigravity'),
        path.join(ctx.home, '.gemini', 'antigravity-ide'),
        path.join(ctx.home, '.gemini', 'config', 'skills'),
        path.join(ctx.home, '.gemini', 'config', 'config.json'),
      ],
      bins: [],
      apps: ['Antigravity.app'],
      activeSkillDirs: (ctx) => [path.join(ctx.home, '.gemini', 'config', 'skills')],
      legacySkillDirs: (ctx) => [path.join(ctx.home, '.gemini', 'antigravity', 'skills')],
      ruleFiles: (ctx) => [path.join(ctx.home, '.gemini', 'GEMINI.md')],
      ruleDirs: (ctx) => [path.join(ctx.home, '.gemini', 'config', 'rules')],
      projectSkillDirs: projectUniversalSkills,
      projectRuleFiles: (proj) => [path.join(proj, 'GEMINI.md')],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
    {
      id: 'antigravity-cli',
      name: 'Antigravity CLI',
      category: 'primary',
      universalSkills: true,
      configMarkers: (ctx) => [path.join(ctx.home, '.gemini', 'antigravity-cli')],
      bins: ['agy'],
      apps: [],
      activeSkillDirs: universalSkills,
      legacySkillDirs: (ctx) => [path.join(ctx.home, '.gemini', 'config', 'skills')],
      ruleFiles: () => [],
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectRuleFiles: () => [],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
    {
      id: 'gemini-cli',
      name: 'Gemini CLI',
      category: 'primary',
      universalSkills: true,
      configMarkers: (ctx) => [path.join(ctx.home, '.gemini')],
      bins: ['gemini'],
      apps: [],
      activeSkillDirs: universalSkills,
      legacySkillDirs: (ctx) => [path.join(ctx.home, '.gemini', 'skills')],
      ruleFiles: (ctx) => [path.join(ctx.home, '.gemini', 'GEMINI.md')],
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectRuleFiles: (proj) => [path.join(proj, 'GEMINI.md')],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
    {
      id: 'cursor',
      name: 'Cursor',
      category: 'primary',
      universalSkills: true,
      configMarkers: (ctx) => [path.join(ctx.home, '.cursor')],
      bins: ['cursor'],
      apps: ['Cursor.app'],
      activeSkillDirs: universalSkills,
      legacySkillDirs: (ctx) => [path.join(ctx.home, '.cursor', 'skills')],
      ruleFiles: () => [],
      ruleDirs: (ctx) => [path.join(ctx.home, '.cursor', 'rules')],
      projectSkillDirs: projectUniversalSkills,
      projectRuleFiles: (proj) => [path.join(proj, '.cursorrules')],
      projectRuleDirs: (proj) => [path.join(proj, '.cursor', 'rules')],
      logDirs: () => [],
    },
    {
      id: 'windsurf',
      name: 'Windsurf',
      category: 'primary',
      universalSkills: true,
      configMarkers: (ctx) => [path.join(ctx.home, '.codeium', 'windsurf')],
      bins: ['windsurf'],
      apps: ['Windsurf.app'],
      activeSkillDirs: universalSkills,
      legacySkillDirs: (ctx) => [path.join(ctx.home, '.codeium', 'windsurf', 'skills')],
      ruleFiles: (ctx) => [path.join(ctx.home, '.codeium', 'windsurf', 'memories', 'global_rules.md')],
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectLegacySkillDirs: (proj) => [path.join(proj, '.windsurf', 'skills')],
      projectRuleFiles: (proj) => [path.join(proj, '.windsurfrules')],
      projectRuleDirs: (proj) => [path.join(proj, '.windsurf', 'rules')],
      logDirs: () => [],
    },
    {
      id: 'trae',
      name: 'Trae',
      category: 'primary',
      universalSkills: false,
      configMarkers: (ctx) => [path.join(ctx.home, '.trae')],
      bins: [],
      apps: ['Trae.app'],
      activeSkillDirs: (ctx) => [path.join(ctx.home, '.trae', 'skills')],
      legacySkillDirs: () => [],
      ruleFiles: () => [],
      ruleDirs: (ctx) => [path.join(ctx.home, '.trae', 'rules')],
      projectSkillDirs: (proj) => [path.join(proj, '.trae', 'skills')],
      projectRuleFiles: () => [],
      projectRuleDirs: (proj) => [path.join(proj, '.trae', 'rules')],
      logDirs: () => [],
    },
    {
      id: 'trae-cn',
      name: 'Trae CN',
      category: 'primary',
      universalSkills: false,
      configMarkers: (ctx) => [path.join(ctx.home, '.trae-cn')],
      bins: [],
      apps: ['Trae CN.app'],
      activeSkillDirs: (ctx) => [path.join(ctx.home, '.trae-cn', 'skills')],
      legacySkillDirs: () => [],
      ruleFiles: () => [],
      ruleDirs: (ctx) => [path.join(ctx.home, '.trae-cn', 'rules')],
      projectSkillDirs: (proj) => [path.join(proj, '.trae', 'skills')],
      projectRuleFiles: () => [],
      projectRuleDirs: (proj) => [path.join(proj, '.trae', 'rules')],
      logDirs: () => [],
    },
    {
      id: 'opencode',
      name: 'OpenCode',
      category: 'primary',
      universalSkills: true,
      configMarkers: (ctx) => [path.join(getConfigHome(ctx), 'opencode')],
      bins: ['opencode'],
      apps: [],
      activeSkillDirs: universalSkills,
      legacySkillDirs: (ctx) => [path.join(getConfigHome(ctx), 'opencode', 'skills')],
      ruleFiles: (ctx) => [path.join(getConfigHome(ctx), 'opencode', 'AGENTS.md')],
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectLegacySkillDirs: (proj) => [path.join(proj, '.opencode', 'skills')],
      projectRuleFiles: () => [],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
    {
      id: 'openclaw',
      name: 'OpenClaw',
      category: 'primary',
      universalSkills: false,
      configMarkers: (ctx) => [
        path.join(ctx.home, '.openclaw'),
        path.join(ctx.home, '.clawdbot'),
        path.join(ctx.home, '.moltbot'),
      ],
      bins: ['openclaw'],
      apps: [],
      activeSkillDirs: (ctx) => [resolveOpenClawSkillsDir(ctx)],
      legacySkillDirs: () => [],
      ruleFiles: (ctx) => {
        const root = ['.openclaw', '.clawdbot', '.moltbot']
          .map((d) => path.join(ctx.home, d))
          .find((p) => safeExists(p)) || path.join(ctx.home, '.openclaw');
        return [path.join(root, 'AGENTS.md'), path.join(root, 'SOUL.md')];
      },
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectRuleFiles: () => [],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
    {
      id: 'github-copilot',
      name: 'GitHub Copilot',
      category: 'primary',
      universalSkills: true,
      configMarkers: (ctx) => [path.join(ctx.home, '.copilot')],
      bins: ['copilot'],
      apps: [],
      activeSkillDirs: universalSkills,
      legacySkillDirs: (ctx) => [path.join(ctx.home, '.copilot', 'skills')],
      ruleFiles: () => [],
      ruleDirs: () => [],
      projectSkillDirs: projectUniversalSkills,
      projectLegacySkillDirs: (proj) => [path.join(proj, '.github', 'skills')],
      projectRuleFiles: (proj) => [path.join(proj, '.github', 'copilot-instructions.md')],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
    // Extended ecosystem (28 agents + Orca orchestrator)
    extAgent('cline', 'Cline', { marker: '.cline', legacy: '.cline/skills', projectLegacy: '.cline/skills' }),
    extAgent('roo', 'Roo Code', { marker: '.roo', legacy: '.roo/skills', projectLegacy: '.roo/skills' }),
    extAgent('kilo', 'Kilo Code', { markers: ['.kilo', '.kilocode'], legacyList: ['.kilo/skills', '.kilocode/skills'] }),
    extAgent('amp', 'Amp', { configSubdir: 'amp', configLegacy: 'agents/skills', bins: ['amp'] }),
    extAgent('goose', 'Goose', { configSubdir: 'goose', configLegacy: 'goose/skills', bins: ['goose'] }),
    extAgent('zed', 'Zed', { configSubdir: 'zed', apps: ['Zed.app'] }),
    extAgent('continue', 'Continue', { marker: '.continue', active: '.continue/skills', universal: false, projectActive: '.continue/skills' }),
    extAgent('augment', 'Augment', { marker: '.augment', legacy: '.augment/skills', projectLegacy: '.augment/skills' }),
    extAgent('kiro-cli', 'Kiro CLI', { marker: '.kiro', legacy: '.kiro/skills', projectLegacy: '.kiro/skills', bins: ['kiro'] }),
    extAgent('qoder', 'Qoder', { marker: '.qoder', legacy: '.qoder/skills', projectLegacy: '.qoder/skills' }),
    extAgent('qoder-cn', 'Qoder CN', { marker: '.qoder-cn', legacy: '.qoder-cn/skills', projectLegacy: '.qoder/skills' }),
    extAgent('qwen-code', 'Qwen Code', { marker: '.qwen', legacy: '.qwen/skills', projectLegacy: '.qwen/skills', bins: ['qwen'] }),
    extAgent('kimi-code-cli', 'Kimi Code CLI', { markers: ['.kimi-code', '.kimi'], bins: ['kimi'] }),
    extAgent('minimax-code', 'MiniMax Code', { marker: '.minimax', apps: ['MiniMax Code.app'], legacy: '.minimax/skills', projectLegacy: '.minimax/skills' }),
    extAgent('codebuddy', 'CodeBuddy', { marker: '.codebuddy', active: '.codebuddy/skills', universal: false, projectActive: '.codebuddy/skills' }),
    extAgent('lingma', 'Lingma', { marker: '.lingma', active: '.lingma/skills', universal: false, projectActive: '.lingma/skills' }),
    extAgent('droid', 'Droid', { marker: '.factory', legacy: '.factory/skills', projectLegacy: '.factory/skills' }),
    extAgent('warp', 'Warp', { marker: '.warp', apps: ['Warp.app'] }),
    extAgent('aider-desk', 'AiderDesk', { marker: '.aider-desk', active: '.aider-desk/skills', universal: false, projectActive: '.aider-desk/skills' }),
    extAgent('junie', 'Junie', { marker: '.junie', legacy: '.junie/skills', projectLegacy: '.junie/skills' }),
    extAgent('devin', 'Devin for Terminal', { configSubdir: 'devin', configLegacy: 'devin/skills', projectLegacy: '.devin/skills', bins: ['devin'] }),
    extAgent('pi', 'Pi', { marker: '.pi/agent', legacy: '.pi/agent/skills', projectLegacy: '.pi/skills', bins: ['pi'] }),
    extAgent('mistral-vibe', 'Mistral Vibe', { envVar: 'VIBE_HOME', marker: '.vibe', envLegacy: 'skills', projectLegacy: '.vibe/skills', bins: ['vibe'] }),
    extAgent('openhands', 'OpenHands', { marker: '.openhands', legacy: '.openhands/skills', projectLegacy: '.openhands/skills' }),
    extAgent('grok', 'Grok Build', { envVar: 'GROK_HOME', marker: '.grok', envLegacy: 'skills', projectLegacy: '.grok/skills', bins: ['grok'] }),
    extAgent('hermes-agent', 'Hermes Agent', { envVar: 'HERMES_HOME', marker: '.hermes', envActive: 'skills', universal: false, projectLegacy: '.hermes/skills' }),
    extAgent('zcode', 'ZCode', { marker: '.zcode', apps: ['ZCode.app'], legacy: '.zcode/skills', projectLegacy: '.zcode/skills' }),
    extAgent('autohand-code', 'Autohand Code CLI', { envVar: 'AUTOHAND_HOME', marker: '.autohand', envLegacy: 'skills', projectLegacy: '.autohand/skills' }),
    {
      id: 'orca',
      name: 'Orca (Orchestrator)',
      category: 'orchestrator',
      universalSkills: true,
      configMarkers: (ctx) => [
        path.join(ctx.home, '.agents', '.orca-skill-digests'),
        path.join(ctx.home, '.orca'),
        path.join(getConfigHome(ctx), 'orca'),
      ],
      bins: ['orca'],
      apps: ['Orca.app'],
      activeSkillDirs: () => [],
      legacySkillDirs: () => [],
      ruleFiles: () => [],
      ruleDirs: () => [],
      projectSkillDirs: () => [],
      projectRuleFiles: () => [],
      projectRuleDirs: () => [],
      logDirs: () => [],
    },
  ];
}

function extAgent(id, name, opts = {}) {
  const universal = opts.universal !== false;
  return {
    id,
    name,
    category: 'extended',
    universalSkills: universal,
    configMarkers: (ctx) => {
      const list = [];
      if (opts.envVar) list.push(getEnvDir(ctx, opts.envVar, opts.marker));
      if (opts.marker) list.push(path.join(ctx.home, opts.marker));
      if (opts.markers) list.push(...opts.markers.map((m) => path.join(ctx.home, m)));
      if (opts.configSubdir) list.push(path.join(getConfigHome(ctx), opts.configSubdir));
      return [...new Set(list)];
    },
    bins: opts.bins || [],
    apps: opts.apps || [],
    activeSkillDirs: (ctx) => {
      if (opts.envActive && opts.envVar) {
        return [path.join(getEnvDir(ctx, opts.envVar, opts.marker), opts.envActive)];
      }
      if (opts.active) return [path.join(ctx.home, opts.active)];
      return universal ? [path.join(ctx.home, '.agents', 'skills')] : [];
    },
    legacySkillDirs: (ctx) => {
      const list = [];
      if (opts.legacy) list.push(path.join(ctx.home, opts.legacy));
      if (opts.legacyList) list.push(...opts.legacyList.map((l) => path.join(ctx.home, l)));
      if (opts.configLegacy) list.push(path.join(getConfigHome(ctx), opts.configLegacy));
      if (opts.envLegacy && opts.envVar) {
        list.push(path.join(getEnvDir(ctx, opts.envVar, opts.marker), opts.envLegacy));
      }
      return [...new Set(list)];
    },
    ruleFiles: () => [],
    ruleDirs: () => [],
    projectSkillDirs: (proj) => {
      if (opts.projectActive) return [path.join(proj, opts.projectActive)];
      return universal ? [path.join(proj, '.agents', 'skills')] : [];
    },
    projectLegacySkillDirs: (proj) => (opts.projectLegacy ? [path.join(proj, opts.projectLegacy)] : []),
    projectRuleFiles: () => [],
    projectRuleDirs: () => [],
    logDirs: () => [],
  };
}

function safeExists(p) {
  try {
    fs.lstatSync(p);
    return true;
  } catch {
    return false;
  }
}

function safeLstat(p) {
  try {
    return fs.lstatSync(p);
  } catch {
    return null;
  }
}

function safeRealpath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return null;
  }
}

function isProtectedPath(p) {
  const norm = path.resolve(p).split(path.sep).join('/');
  return PROTECTED_SEGMENTS.some((seg) => norm.includes(`/${seg}/`) || norm.endsWith(`/${seg}`));
}

function visibleRealpath(file) {
  if (isProtectedPath(file)) return null;
  const real = safeRealpath(file);
  return real && !isProtectedPath(real) ? real : null;
}

function normalizeNewlines(text) {
  return String(text ?? '').replace(/\r\n?/g, '\n');
}

function countLines(text) {
  const norm = normalizeNewlines(text);
  if (norm === '') return 0;
  return (norm.endsWith('\n') ? norm.slice(0, -1) : norm).split('\n').length;
}

function estimateTokens(text) {
  if (!text) return 0;
  const str = String(text);
  const cjk = str.match(/[\u3400-\u9fff\uf900-\ufaff]/g);
  const cjkCount = cjk ? cjk.length : 0;
  return cjkCount + Math.ceil((str.length - cjkCount) / 4);
}

function sha256Normalized(text) {
  return crypto.createHash('sha256').update(normalizeNewlines(text).trim(), 'utf8').digest('hex').slice(0, 16);
}

function maskValue(raw) {
  const str = String(raw);
  if (str.length <= 6) return '***';
  return `${str.slice(0, 3)}***${str.slice(-2)}`;
}

function unquote(val) {
  const t = val.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function parseFrontmatter(raw) {
  const text = normalizeNewlines(raw);
  if (!text.startsWith('---\n')) {
    return { ok: false, data: {}, error: 'Missing opening frontmatter delimiter (---)' };
  }
  const closeIdx = text.indexOf('\n---', 4);
  if (closeIdx === -1) {
    return { ok: false, data: {}, error: 'Unclosed frontmatter delimiter (missing closing ---)' };
  }
  const after = closeIdx + 4;
  const lineEnd = text.indexOf('\n', after);
  const trailing = lineEnd === -1 ? text.slice(after) : text.slice(after, lineEnd);
  if (trailing.trim() !== '') {
    return { ok: false, data: {}, error: 'Malformed closing frontmatter delimiter' };
  }

  const lines = text.slice(4, closeIdx).split('\n');
  const data = {};
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim() === '' || line.trim().startsWith('#') || /^\s+/.test(line)) continue;
    const match = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!match) {
      return { ok: false, data, error: `Malformed YAML line ${i + 1}` };
    }
    const [, key, rawVal] = match;
    if (/^[>|][+-]?$/.test(rawVal)) {
      const block = [];
      let j = i + 1;
      while (j < lines.length && (lines[j].trim() === '' || /^\s+/.test(lines[j]))) {
        block.push(lines[j].trim());
        j += 1;
      }
      while (block.length > 0 && block[block.length - 1] === '') block.pop();
      data[key] = rawVal.startsWith('>') ? block.filter(Boolean).join(' ') : block.join('\n');
      i = j - 1;
    } else {
      data[key] = unquote(rawVal);
    }
  }
  return { ok: true, data, error: null };
}

function tokenize(text) {
  const tokens = new Set();
  if (!text) return tokens;
  const lower = String(text).toLowerCase();
  for (const w of lower.match(/[a-z0-9][a-z0-9_-]*/g) || []) {
    if (w.length >= 2 && !EN_STOPWORDS.has(w)) tokens.add(w);
  }
  for (const seq of lower.match(/[\u3400-\u9fff\uf900-\ufaff]+/g) || []) {
    for (let i = 0; i < seq.length - 1; i += 1) {
      const bg = seq.slice(i, i + 2);
      if (!CJK_STOP_BIGRAMS.has(bg)) tokens.add(bg);
    }
  }
  return tokens;
}

function overlapMetrics(a, b) {
  if (a.size === 0 || b.size === 0) return { sharedCount: 0, jaccard: 0, containment: 0, shared: [] };
  const [small, large] = a.size <= b.size ? [a, b] : [b, a];
  const shared = [];
  for (const t of small) {
    if (large.has(t)) shared.push(t);
  }
  const union = a.size + b.size - shared.length;
  return {
    sharedCount: shared.length,
    jaccard: union ? shared.length / union : 0,
    containment: small.size ? shared.length / small.size : 0,
    shared,
  };
}

function findBinaryOnPath(binName, pathEnv) {
  if (!binName || !pathEnv) return null;
  const dirs = pathEnv.split(path.delimiter).filter(Boolean);
  const exts = process.platform === 'win32' ? ['.exe', '.cmd', '.bat', ''] : [''];
  for (const dir of dirs) {
    for (const ext of exts) {
      const candidate = path.join(dir, binName + ext);
      try {
        const st = fs.statSync(candidate);
        if (st.isFile()) {
          if (process.platform !== 'win32') {
            fs.accessSync(candidate, fs.constants.X_OK);
          }
          return candidate;
        }
      } catch {
        continue;
      }
    }
  }
  return null;
}

function findAppBundle(appName, home) {
  if (process.platform !== 'darwin' || !appName) return null;
  for (const base of ['/Applications', path.join(home, 'Applications')]) {
    const candidate = path.join(base, appName);
    if (safeExists(candidate)) return candidate;
  }
  return null;
}

function extractLocalPathCandidates(content) {
  const candidates = [];
  const lines = normalizeNewlines(content).split('\n');
  let inFence = false;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    for (const m of line.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
      const target = m[1].split('#')[0];
      if (isCheckableLocalPath(target)) candidates.push({ line: i + 1, target });
    }
    const stripped = line.replace(/\[[^\]]*\]\([^)]*\)/g, ' ');
    for (const m of stripped.matchAll(/(?:^|[\s`"'(])((?:~\/|\.\/|\.\.\/)[A-Za-z0-9._\-\/]+)/g)) {
      const target = m[1].replace(/[.,;:!?)'"`]+$/, '');
      if (isCheckableLocalPath(target)) candidates.push({ line: i + 1, target });
    }
  }
  return candidates;
}

function isCheckableLocalPath(raw) {
  if (!raw || /^(https?:|mailto:|data:|#)/i.test(raw)) return false;
  if (/[<>*{}]/.test(raw)) return false;
  return raw.startsWith('~/') || raw.startsWith('./') || raw.startsWith('../');
}

function findDeadPaths(filePath, content, home, within = null) {
  const baseDir = path.dirname(filePath);
  const dead = [];
  const seen = new Set();
  for (const cand of extractLocalPathCandidates(content)) {
    const resolved = cand.target.startsWith('~/')
      ? path.join(home, cand.target.slice(2))
      : path.resolve(baseDir, cand.target);
    if (isProtectedPath(resolved)) continue;
    if (within) {
      if (!resolved.startsWith(within + path.sep)) continue;
      // Skip references that would probe through a link outside the vault.
      let parent = within;
      const linked = path.relative(within, resolved).split(path.sep).some((part) => {
        parent = path.join(parent, part);
        return safeLstat(parent)?.isSymbolicLink();
      });
      if (linked) continue;
    }
    if (!fs.existsSync(resolved)) {
      const key = `${cand.line}:${cand.target}`;
      if (!seen.has(key)) {
        seen.add(key);
        dead.push({ file: filePath, line: cand.line, target: cand.target });
      }
    }
  }
  return dead;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function scanPrivacyAlerts(filePath, content, patterns = PRIVACY_PATTERNS) {
  const alerts = [];
  const lines = normalizeNewlines(content).split('\n');
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    for (const pat of patterns) {
      pat.re.lastIndex = 0;
      const matches = line.match(pat.re);
      if (!matches) continue;
      for (const m of matches) {
        alerts.push({
          severity: pat.severity,
          rule: pat.id,
          label: pat.label,
          file: filePath,
          line: i + 1,
          masked: maskValue(m),
        });
      }
    }
  }
  return alerts;
}

// Detection runs on original text. Redact exported values too, including derived
// fields (overlap samples, dead links, names) and paths containing blocked terms.
function redactReport(value, patterns, key = '') {
  if (typeof value === 'string') {
    // A term such as "high" must not alter the diagnostic schema.
    if (!LOCATION_FIELDS.has(key) && !CONTENT_FIELDS.has(key)) return value;
    for (const pattern of patterns) {
      // Keep location metadata usable for local tools. Content is always masked.
      if (pattern.id === 'home-path' && LOCATION_FIELDS.has(key)) continue;
      value = value.replace(pattern.re, maskValue);
    }
    return value;
  }
  if (Array.isArray(value)) return value.map((item) => redactReport(item, patterns, key));
  if (value && typeof value === 'object') {
    for (const field of Object.keys(value)) value[field] = redactReport(value[field], patterns, field);
  }
  return value;
}

const CONTENT_FIELDS = new Set(['name', 'dirName', 'description', 'target', 'members', 'sharedSample']);
const LOCATION_FIELDS = new Set([
  'home', 'project', 'dir', 'realpath', 'realDir', 'path', 'paths', 'file', 'packDir',
  'activeSkillDirs', 'legacySkillDirs', 'config', 'cli', 'app',
]);

function readVaultConfig(dir) {
  const file = path.join(dir, 'vault.json');
  const stat = fs.lstatSync(file, { throwIfNoEntry: false });
  if (!stat) return { patterns: PRIVACY_PATTERNS, config: null };
  if (!stat.isFile()) throw new Error('vault.json must be a regular file');
  let config;
  try {
    config = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    // JSON.parse errors can include fragments of the sensitive input.
    throw new Error('Cannot read or parse vault.json');
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('vault.json must contain a JSON object');
  }
  const { blockedTerms = [], ...settings } = config;
  if (!Array.isArray(blockedTerms) || blockedTerms.some((term) => typeof term !== 'string' || !term.trim())) {
    throw new Error('vault.json blockedTerms must be an array of non-empty strings');
  }
  const patterns = blockedTerms.map((term, idx) => ({
    id: `blocked-term-${idx + 1}`,
    severity: 'high',
    label: 'Vault blocked term',
    re: new RegExp(escapeRegex(term.trim()), 'gi'),
  }));
  return { patterns: [...PRIVACY_PATTERNS, ...patterns], config: settings };
}

function scanVaultDirectory(vaultDir, recordRule, recordSkill, privacyAlerts) {
  const dir = visibleRealpath(vaultDir);
  if (!dir || !safeLstat(dir)?.isDirectory()) {
    throw new Error('Vault must be an accessible, unprotected directory');
  }
  const { patterns, config } = readVaultConfig(dir);
  const meta = {
    dir, rulesCount: 0, skillsCount: 0, blockedTermsCount: patterns.length - PRIVACY_PATTERNS.length,
    scannedFiles: 0, protectedSkipped: 0, skipped: ['rules/local.private.md'],
  };
  const stack = [dir];
  while (stack.length) {
    const current = stack.pop();
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const file = path.join(current, entry.name);
      const relative = path.relative(dir, file).split(path.sep).join('/');
      if (isProtectedPath(file)) {
        meta.protectedSkipped += 1;
        continue;
      }
      if (relative === 'rules/local.private.md') continue;
      if (entry.isDirectory()) {
        stack.push(file);
        continue;
      }

      let content;
      if (relative === 'vault.json') {
        // The blocklist itself would match every term. Check the other settings.
        content = JSON.stringify(config);
      } else if (entry.isSymbolicLink()) {
        // Git stores the target string. Never traverse an external directory or a loop.
        content = fs.readlinkSync(file);
      } else if (entry.isFile()) {
        const buf = fs.readFileSync(file);
        if (buf.includes(0)) continue;
        content = buf.toString('utf8');
      } else {
        continue;
      }

      meta.scannedFiles += 1;
      for (const alert of scanPrivacyAlerts(file, content, patterns)) privacyAlerts.push(alert);
      if (!entry.isFile()) continue;
      if (/^rules\/[^/]+\.(md|mdc|txt)$/i.test(relative)) {
        recordRule('vault', 'vault', file, file, content);
        meta.rulesCount += 1;
      } else if (/^skills\/[^/]+\/SKILL\.md$/.test(relative)) {
        recordSkill('vault', 'vault', file, current, file, path.basename(current), content);
        meta.skillsCount += 1;
      }
    }
  }
  return { meta, patterns };
}

function listRuleFilesInDir(dirPath) {
  if (!visibleRealpath(dirPath)) return [];
  try {
    return fs
      .readdirSync(dirPath, { withFileTypes: true })
      .filter((e) => e.isFile() && /\.(md|mdc|txt)$/i.test(e.name))
      .map((e) => path.join(dirPath, e.name));
  } catch {
    return [];
  }
}

function listFilesRecursive(dirPath, maxFiles, minMtimeMs) {
  const results = [];
  const root = visibleRealpath(dirPath);
  if (!root) return [];
  const stack = [root];
  while (stack.length > 0 && results.length < maxFiles) {
    const current = stack.pop();
    let entries;
    try {
      entries = fs.readdirSync(current, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (results.length >= maxFiles) break;
      const full = path.join(current, entry.name);
      if (isProtectedPath(full)) continue;
      if (entry.isDirectory()) {
        stack.push(full);
      } else if (entry.isFile() && /\.(jsonl|log|json)$/i.test(entry.name)) {
        try {
          if (minMtimeMs > 0 && fs.statSync(full).mtimeMs < minMtimeMs) continue;
          results.push(full);
        } catch {
          continue;
        }
      }
    }
  }
  return results;
}

function scanMachine({ home, homeExplicit, project, days, probeSystem, vaultDir, vaultOnly }) {
  const ctx = { home, env: homeExplicit ? {} : process.env };
  const registry = vaultOnly ? [] : buildAgentRegistry();
  const pathEnv = probeSystem ? process.env.PATH || '' : '';

  const skillByRealpath = new Map();
  const ruleByRealpath = new Map();
  const detectedAgents = [];
  const brokenSymlinks = [];
  const frontmatterIssues = [];
  const oversized = [];
  const deadPaths = [];
  const privacyAlerts = [];
  const legacyLeftovers = [];
  const legacySeen = new Set();
  const symlinkPackGroups = new Map();
  const logRoots = new Set();
  let protectedSkipped = 0;

  function registerSkillEntry(agentId, scope, entryPath, dirName, isLegacy, universalActive) {
    if (isProtectedPath(entryPath)) {
      protectedSkipped += 1;
      return false;
    }
    const lst = safeLstat(entryPath);
    if (!lst) return false;

    if (lst.isSymbolicLink()) {
      const target = (() => {
        try {
          return fs.readlinkSync(entryPath);
        } catch {
          return null;
        }
      })();
      const real = safeRealpath(entryPath);
      if (!real) {
        brokenSymlinks.push({ agent: agentId, scope, name: dirName, path: entryPath, target });
        return false;
      }
      // Track symlinked sub-skills pointing inside a shared pack dir (namespace crowding)
      if (!isLegacy && scope === 'user') {
        const packParent = path.dirname(real);
        if (!symlinkPackGroups.has(packParent)) symlinkPackGroups.set(packParent, new Set());
        symlinkPackGroups.get(packParent).add(real);
      }
    }

    const realDir = safeRealpath(entryPath);
    if (!realDir || isProtectedPath(realDir)) {
      if (realDir && isProtectedPath(realDir)) protectedSkipped += 1;
      return false;
    }
    const realStat = safeLstat(realDir);
    if (!realStat || !realStat.isDirectory()) return false;

    const skillFile = path.join(realDir, 'SKILL.md');
    if (!fs.existsSync(skillFile)) return false;
    const realFile = visibleRealpath(skillFile);
    if (!realFile || !safeLstat(realFile)?.isFile()) return false;

    // Flag non-symlink (or distinct) legacy leftovers when universal hub is active
    if (isLegacy && universalActive) {
      const key = `${agentId}:${realFile}`;
      if (!lst.isSymbolicLink() && !legacySeen.has(key)) {
        legacySeen.add(key);
        legacyLeftovers.push({ agent: agentId, scope, name: dirName, path: entryPath, realpath: realFile });
      }
    }

    return recordSkill(agentId, scope, entryPath, realDir, realFile, dirName);
  }

  function recordSkill(agentId, scope, entryPath, realDir, realFile, dirName, content) {
    if (skillByRealpath.has(realFile)) {
      const existing = skillByRealpath.get(realFile);
      if (!existing.agents.includes(agentId)) existing.agents.push(agentId);
      if (!existing.paths.includes(entryPath)) existing.paths.push(entryPath);
      if (!existing.scopes.includes(scope)) existing.scopes.push(scope);
      return true;
    }

    if (content === undefined) {
      try {
        content = fs.readFileSync(realFile, 'utf8');
      } catch {
        return false;
      }
      privacyAlerts.push(...scanPrivacyAlerts(realFile, content));
    }
    const fm = parseFrontmatter(content);
    const name = fm.ok && fm.data.name ? String(fm.data.name).trim() : dirName;
    const description = fm.ok && fm.data.description ? String(fm.data.description).trim() : '';
    const lineCount = countLines(content);
    const totalTokens = estimateTokens(content);
    const indexTokens = estimateTokens(`${name}: ${description}`);
    const frontmatterOk = fm.ok && Boolean(fm.data.name) && Boolean(fm.data.description);
    const frontmatterError = !fm.ok
      ? fm.error
      : !fm.data.name
        ? 'Missing name field'
        : !fm.data.description
          ? 'Missing description field'
          : null;

    skillByRealpath.set(realFile, {
      name,
      dirName,
      description,
      realpath: realFile,
      realDir,
      paths: [entryPath],
      agents: [agentId],
      scopes: [scope],
      lineCount,
      totalTokens,
      indexTokens,
      contentHash: sha256Normalized(content),
      frontmatterOk,
      frontmatterError,
      usage: { seen: false, hits: 0, lastSeenAt: null, advisory: true },
    });

    if (!frontmatterOk) frontmatterIssues.push({ name, path: realFile, error: frontmatterError });
    if (lineCount > THRESHOLDS.skillMaxLines) {
      oversized.push({ kind: 'skill', name, path: realFile, value: lineCount, limit: THRESHOLDS.skillMaxLines });
    }
    if (description.length > THRESHOLDS.descriptionMaxChars) {
      oversized.push({ kind: 'description', name, path: realFile, value: description.length, limit: THRESHOLDS.descriptionMaxChars });
    }
    return true;
  }

  function scanSkillDir(agentId, scope, dirPath, isLegacy, universalActive) {
    if (!visibleRealpath(dirPath)) return 0;
    let entries;
    try {
      entries = fs.readdirSync(dirPath, { withFileTypes: true });
    } catch {
      return 0;
    }
    let count = 0;
    for (const entry of entries) {
      if (entry.name.startsWith('.')) {
        if (entry.name === '.system' || entry.name === '.orca-skill-digests') protectedSkipped += 1;
        continue;
      }
      if (registerSkillEntry(agentId, scope, path.join(dirPath, entry.name), entry.name, isLegacy, universalActive)) {
        count += 1;
      }
    }
    return count;
  }

  function registerRuleFile(agentId, scope, filePath) {
    if (isProtectedPath(filePath)) return false;
    const lst = safeLstat(filePath);
    if (!lst) return false;
    if (lst.isSymbolicLink() && !safeRealpath(filePath)) {
      brokenSymlinks.push({
        agent: agentId,
        scope,
        name: path.basename(filePath),
        path: filePath,
        target: (() => {
          try {
            return fs.readlinkSync(filePath);
          } catch {
            return null;
          }
        })(),
      });
      return false;
    }
    const realFile = visibleRealpath(filePath);
    if (!realFile || !safeLstat(realFile)?.isFile()) return false;
    return recordRule(agentId, scope, filePath, realFile);
  }

  function recordRule(agentId, scope, filePath, realFile, content) {
    if (ruleByRealpath.has(realFile)) {
      const existing = ruleByRealpath.get(realFile);
      if (!existing.agents.includes(agentId)) existing.agents.push(agentId);
      if (!existing.paths.includes(filePath)) existing.paths.push(filePath);
      if (!existing.scopes.includes(scope)) existing.scopes.push(scope);
      return true;
    }
    if (content === undefined) {
      try {
        content = fs.readFileSync(realFile, 'utf8');
      } catch {
        return false;
      }
      privacyAlerts.push(...scanPrivacyAlerts(realFile, content));
    }
    const lineCount = countLines(content);
    const tokens = estimateTokens(content);
    ruleByRealpath.set(realFile, {
      name: path.basename(filePath),
      realpath: realFile,
      paths: [filePath],
      agents: [agentId],
      scopes: [scope],
      lineCount,
      tokens,
      contentHash: sha256Normalized(content),
    });
    if (lineCount > THRESHOLDS.ruleMaxLines) {
      oversized.push({ kind: 'rule', name: path.basename(filePath), path: realFile, value: lineCount, limit: THRESHOLDS.ruleMaxLines });
    }
    deadPaths.push(...findDeadPaths(realFile, content, home, vaultOnly ? path.dirname(path.dirname(realFile)) : null));
    return true;
  }

  function scanSkillRoots(agent, scope, active, legacy) {
    const activeRoots = new Set(active.map(visibleRealpath).filter((dir) => dir && safeLstat(dir)?.isDirectory()));
    const distinctLegacy = legacy.filter((dir) => !activeRoots.has(visibleRealpath(dir)));
    const hubActive = agent.universalSkills && activeRoots.size > 0;
    const count = (dirs, isLegacy) => dirs.reduce((sum, dir) =>
      sum + scanSkillDir(agent.id, scope, dir, isLegacy, hubActive), 0);
    return { active: count(active, false), legacy: count(distinctLegacy, true), distinctLegacy };
  }

  for (const agent of registry) {
    const configHits = agent.configMarkers(ctx).filter((p) => safeExists(p));
    const cliHit = probeSystem ? agent.bins.map((b) => findBinaryOnPath(b, pathEnv)).find(Boolean) || null : null;
    const appHit = probeSystem ? agent.apps.map((a) => findAppBundle(a, home)).find(Boolean) || null : null;

    const projectActive = project ? agent.projectSkillDirs(project) : [];
    const projectLegacy = project ? agent.projectLegacySkillDirs?.(project) ?? [] : [];
    // Shared project skills identify the hub, not every client that can consume it.
    const projectHit = project && [
      ...agent.projectRuleFiles(project), ...agent.projectRuleDirs(project), ...projectLegacy,
      ...projectActive.filter((dir) =>
        agent.category === 'hub' || dir !== path.join(project, '.agents', 'skills')),
    ].some(safeExists);

    const signals = [];
    if (configHits.length > 0) signals.push('config');
    if (cliHit) signals.push('cli');
    if (appHit) signals.push('app');
    if (signals.length === 0 && projectHit) signals.push('project');
    if (signals.length === 0) continue;

    for (const lr of agent.logDirs(ctx)) {
      if (fs.existsSync(lr)) logRoots.add(lr);
    }

    const activeDirs = [...new Set(agent.activeSkillDirs(ctx))];
    const legacyDirs = [...new Set(agent.legacySkillDirs(ctx))];
    const userCounts = scanSkillRoots(agent, 'user', activeDirs, legacyDirs);
    let activeSkillCount = userCounts.active;
    let legacySkillCount = userCounts.legacy;
    let ruleCount = 0;

    for (const rf of agent.ruleFiles(ctx)) {
      if (registerRuleFile(agent.id, 'user', rf)) ruleCount += 1;
    }
    for (const rd of agent.ruleDirs(ctx)) {
      for (const rf of listRuleFilesInDir(rd)) {
        if (registerRuleFile(agent.id, 'user', rf)) ruleCount += 1;
      }
    }

    if (project) {
      const projectCounts = scanSkillRoots(agent, 'project', projectActive, projectLegacy);
      activeSkillCount += projectCounts.active;
      legacySkillCount += projectCounts.legacy;
      for (const rf of agent.projectRuleFiles(project)) {
        if (registerRuleFile(agent.id, 'project', rf)) ruleCount += 1;
      }
      for (const rd of agent.projectRuleDirs(project)) {
        for (const rf of listRuleFilesInDir(rd)) {
          if (registerRuleFile(agent.id, 'project', rf)) ruleCount += 1;
        }
      }
    }

    detectedAgents.push({
      id: agent.id,
      name: agent.name,
      category: agent.category,
      signals,
      universalSkills: agent.universalSkills,
      activeSkillCount,
      legacySkillCount,
      ruleCount,
      resolvedPaths: {
        config: configHits,
        cli: cliHit,
        app: appHit,
        activeSkillDirs: activeDirs.filter((d) => safeExists(d)),
        legacySkillDirs: userCounts.distinctLegacy.filter(safeExists),
      },
    });
  }

  const vaultScan = vaultDir ? scanVaultDirectory(vaultDir, recordRule, recordSkill, privacyAlerts) : null;

  const skills = Array.from(skillByRealpath.values()).sort((a, b) => a.name.localeCompare(b.name));
  const rules = Array.from(ruleByRealpath.values()).sort((a, b) => a.realpath.localeCompare(b.realpath));

  // Exact duplicates (distinct realpaths with identical content hash)
  const byHash = new Map();
  for (const s of skills) {
    if (!byHash.has(s.contentHash)) byHash.set(s.contentHash, []);
    byHash.get(s.contentHash).push(s);
  }
  const exactDuplicates = [];
  for (const [hash, group] of byHash.entries()) {
    if (group.length > 1) {
      exactDuplicates.push({
        hash,
        items: group.map((s) => ({ name: s.name, path: s.realpath, agents: s.agents })),
      });
    }
  }

  // Name collisions (distinct realpaths sharing the same skill name)
  const byName = new Map();
  for (const s of skills) {
    if (!byName.has(s.name)) byName.set(s.name, []);
    byName.get(s.name).push(s);
  }
  const nameCollisions = [];
  for (const [name, group] of byName.entries()) {
    if (group.length > 1) {
      nameCollisions.push({
        name,
        items: group.map((s) => ({ path: s.realpath, agents: s.agents, contentHash: s.contentHash })),
      });
    }
  }

  // Namespace crowding (many symlinked top-level skills pointing into one parent pack)
  const namespaceCrowding = [];
  const hubReal = vaultOnly ? null : safeRealpath(path.join(home, '.agents', 'skills'));
  for (const [packParent, targets] of symlinkPackGroups.entries()) {
    if (hubReal && path.resolve(packParent) === path.resolve(hubReal)) continue;
    if (targets.size >= THRESHOLDS.namespaceCrowdMin) {
      const members = [...targets].map((t) => path.basename(t)).sort();
      namespaceCrowding.push({ packDir: packParent, count: targets.size, members });
    }
  }
  namespaceCrowding.sort((a, b) => b.count - a.count);

  // Description overlaps (EN words + CJK 2-char bigrams)
  const descTokens = skills.map((s) => tokenize(s.description));
  const descriptionOverlaps = [];
  for (let i = 0; i < skills.length; i += 1) {
    for (let j = i + 1; j < skills.length; j += 1) {
      if (skills[i].contentHash === skills[j].contentHash || skills[i].name === skills[j].name) continue;
      const m = overlapMetrics(descTokens[i], descTokens[j]);
      if (m.sharedCount >= THRESHOLDS.overlapMinShared && (m.jaccard >= THRESHOLDS.overlapJaccard || m.containment >= THRESHOLDS.overlapContainment)) {
        descriptionOverlaps.push({
          a: { name: skills[i].name, path: skills[i].realpath },
          b: { name: skills[j].name, path: skills[j].realpath },
          sharedCount: m.sharedCount,
          jaccard: Number(m.jaccard.toFixed(3)),
          containment: Number(m.containment.toFixed(3)),
          sharedSample: m.shared.slice(0, 8),
        });
      }
    }
  }
  descriptionOverlaps.sort((a, b) => b.jaccard - a.jaccard);

  // Best-effort advisory usage hints from Claude Code / Codex session logs
  const minMtimeMs = days > 0 ? Date.now() - days * 86400 * 1000 : 0;
  const usageCounts = new Map(skills.map((s) => [s.name, 0]));
  const lastSeen = new Map();
  const patterns = logRoots.size === 0 ? [] : [...usageCounts.keys()].map((name) => {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return { name, re: new RegExp(`(?:Using|Invoked|Loaded|skill)\\s+[\`'"]?${escaped}[\`'"]?(?![A-Za-z0-9_-])`, 'i') };
  });
  let scannedLogFiles = 0;
  for (const root of logRoots) {
    const remaining = THRESHOLDS.usageMaxFiles - scannedLogFiles;
    if (remaining <= 0) break;
    const files = listFilesRecursive(root, remaining, minMtimeMs);
    for (const file of files) {
      scannedLogFiles += 1;
      try {
        const st = fs.statSync(file);
        if (st.size > THRESHOLDS.usageMaxBytesPerFile) continue;
        const text = fs.readFileSync(file, 'utf8');
        for (const { name, re } of patterns) {
          if (re.test(text)) {
            usageCounts.set(name, (usageCounts.get(name) || 0) + 1);
            if (!lastSeen.has(name) || st.mtimeMs > lastSeen.get(name)) lastSeen.set(name, st.mtimeMs);
          }
        }
      } catch {
        continue;
      }
    }
  }
  for (const s of skills) {
    const hits = usageCounts.get(s.name) || 0;
    const ts = lastSeen.get(s.name);
    s.usage = { seen: hits > 0, hits, lastSeenAt: ts ? new Date(ts).toISOString() : null, advisory: true };
  }

  // Deduplicate privacy alerts by file:line:rule:masked
  const alertSeen = new Set();
  const dedupedAlerts = [];
  for (const a of privacyAlerts) {
    const key = `${a.file}:${a.line}:${a.rule}:${a.masked}`;
    if (!alertSeen.has(key)) {
      alertSeen.add(key);
      dedupedAlerts.push(a);
    }
  }

  const ruleTokens = rules.reduce((sum, r) => sum + r.tokens, 0);
  const skillIndexTokens = skills.reduce((sum, s) => sum + s.indexTokens, 0);
  const alwaysOnTokens = ruleTokens + skillIndexTokens;

  const checkReasons = [];
  if (brokenSymlinks.length > 0) checkReasons.push(`brokenSymlinks=${brokenSymlinks.length}`);
  if (frontmatterIssues.length > 0) checkReasons.push(`frontmatterIssues=${frontmatterIssues.length}`);
  if (exactDuplicates.length > 0) checkReasons.push(`exactDuplicates=${exactDuplicates.length}`);
  if (nameCollisions.length > 0) checkReasons.push(`nameCollisions=${nameCollisions.length}`);
  if (legacyLeftovers.length > 0) checkReasons.push(`legacyLeftovers=${legacyLeftovers.length}`);
  if (namespaceCrowding.length > 0) checkReasons.push(`namespaceCrowding=${namespaceCrowding.length}`);
  if (oversized.length > 0) checkReasons.push(`oversized=${oversized.length}`);
  if (deadPaths.length > 0) checkReasons.push(`deadPaths=${deadPaths.length}`);
  if (dedupedAlerts.some((a) => a.severity === 'high')) {
    checkReasons.push(`highPrivacyAlerts=${dedupedAlerts.filter((a) => a.severity === 'high').length}`);
  }
  if (alwaysOnTokens > THRESHOLDS.alwaysOnTokenBudget) {
    checkReasons.push(`alwaysOnTokens=${alwaysOnTokens}>${THRESHOLDS.alwaysOnTokenBudget}`);
  }

  return redactReport({
    home: vaultOnly ? null : home,
    project,
    vault: vaultScan ? vaultScan.meta : null,
    probeSystem,
    scannedAt: new Date().toISOString(),
    alwaysOnTokens,
    tokenNote: 'Estimated (~1 token per CJK char, ~1 token per 4 non-CJK chars) for relative comparison.',
    tokenBreakdown: { rules: ruleTokens, skillIndex: skillIndexTokens },
    tokenBudget: THRESHOLDS.alwaysOnTokenBudget,
    detectedAgents,
    protectedSkipped: protectedSkipped + (vaultScan?.meta.protectedSkipped ?? 0),
    skills,
    rules,
    diagnostics: {
      exactDuplicates,
      nameCollisions,
      legacyLeftovers,
      namespaceCrowding,
      descriptionOverlaps,
      oversized,
      frontmatterIssues,
      brokenSymlinks,
      deadPaths,
      privacyAlerts: dedupedAlerts,
    },
    usageMeta: {
      windowDays: days,
      scannedLogFiles,
      note: 'Usage signals are best-effort advisory hints only; never delete based on zero log hits alone.',
    },
    checkExceeded: checkReasons.length > 0,
    checkReasons,
  }, vaultScan?.patterns ?? PRIVACY_PATTERNS);
}

function makeAnsi(enabled) {
  const wrap = (code) => (s) => (enabled ? `\x1b[${code}m${s}\x1b[0m` : String(s));
  return {
    bold: wrap('1'),
    dim: wrap('2'),
    green: wrap('32'),
    yellow: wrap('33'),
    red: wrap('31'),
    cyan: wrap('36'),
  };
}

function renderBudgetBar(used, budget, width = 20) {
  const ratio = budget > 0 ? Math.min(1, used / budget) : 0;
  const filled = Math.round(ratio * width);
  const empty = Math.max(0, width - filled);
  return `[${'█'.repeat(filled)}${'░'.repeat(empty)}]`;
}

function padRight(str, len) {
  const s = String(str);
  return s.length >= len ? s : s + ' '.repeat(len - s.length);
}

function padLeft(str, len) {
  const s = String(str);
  return s.length >= len ? s : ' '.repeat(len - s.length) + s;
}

function shortPath(p, home) {
  if (!p) return '';
  if (home && p.startsWith(home + path.sep)) {
    return `~/${p.slice(home.length + 1)}`;
  }
  return p;
}

function formatReport(report) {
  const color = Boolean(process.stdout.isTTY && !process.env.NO_COLOR);
  const c = makeAnsi(color);
  const d = report.diagnostics;
  const pct = report.tokenBudget > 0 ? Math.round((report.alwaysOnTokens / report.tokenBudget) * 100) : 0;
  const bar = renderBudgetBar(report.alwaysOnTokens, report.tokenBudget);
  const highPrivacy = d.privacyAlerts.filter((x) => x.severity === 'high').length;
  const lines = [];

  lines.push(c.bold(report.home ? 'ZeroBloat · Full-Machine Agent Audit' : 'ZeroBloat · Vault Audit'));
  lines.push(c.dim('─'.repeat(56)));
  if (report.home) lines.push(`Home       ${report.home}`);
  if (report.project) lines.push(`Project    ${report.project}`);
  if (report.vault) {
    lines.push(
      `Vault      ${report.vault.dir} (files=${report.vault.scannedFiles}, rules=${report.vault.rulesCount}, skills=${report.vault.skillsCount}, blockedTerms=${report.vault.blockedTermsCount})`,
    );
  }
  const barColor = report.alwaysOnTokens > report.tokenBudget ? c.red : pct >= 75 ? c.yellow : c.green;
  lines.push(
    `Tokens     ${barColor(bar)} ${report.alwaysOnTokens.toLocaleString('en-US')} / ${report.tokenBudget.toLocaleString('en-US')} est. (${pct}%)`,
  );
  lines.push(
    `Inventory  ${report.skills.length} unique skill${report.skills.length === 1 ? '' : 's'} · ${report.rules.length} rule${report.rules.length === 1 ? '' : 's'} · ${report.protectedSkipped} protected skipped`,
  );
  const logSummary = report.home ? `  logs=${report.usageMeta.scannedLogFiles} files/${report.usageMeta.windowDays}d` : '';
  lines.push(c.dim(`           rules=${report.tokenBreakdown.rules.toLocaleString('en-US')}  skillIndex=${report.tokenBreakdown.skillIndex.toLocaleString('en-US')}${logSummary}`));

  if (report.home) {
    lines.push('');
    lines.push(c.bold(`Detected Agents (${report.detectedAgents.length})`));
    if (report.detectedAgents.length === 0) {
      lines.push(c.dim('  (none detected)'));
    } else {
      const nameW = Math.min(24, Math.max(12, ...report.detectedAgents.map((a) => a.name.length)));
      const sigW = Math.max(7, ...report.detectedAgents.map((a) => a.signals.join('+').length));
      lines.push(
        c.dim(`  ${padRight('Agent', nameW)}  ${padRight('Signals', sigW)}  ${padRight('Mode', 9)}  ${padLeft('Active', 6)}  ${padLeft('Legacy', 6)}  ${padLeft('Rules', 5)}`),
      );
      for (const a of report.detectedAgents) {
        const mode = a.universalSkills ? 'universal' : 'siloed';
        const leg = a.legacySkillCount > 0 ? c.yellow(padLeft(a.legacySkillCount, 6)) : padLeft(a.legacySkillCount, 6);
        lines.push(
          `  ${padRight(a.name.slice(0, nameW), nameW)}  ${padRight(a.signals.join('+'), sigW)}  ${padRight(mode, 9)}  ${padLeft(a.activeSkillCount, 6)}  ${leg}  ${padLeft(a.ruleCount, 5)}`,
        );
      }
    }
  }

  lines.push('');
  lines.push(c.bold('Diagnostics'));
  const rows = [
    ['Exact duplicates', d.exactDuplicates.length, d.exactDuplicates.slice(0, 3).map((x) => `${x.items[0].name} (${x.items.length} copies)`)],
    ['Name collisions', d.nameCollisions.length, d.nameCollisions.slice(0, 3).map((x) => `${x.name} (${x.items.length} paths)`)],
    ['Legacy leftovers', d.legacyLeftovers.length, d.legacyLeftovers.slice(0, 3).map((x) => `${x.name} @ ${shortPath(x.path, report.home)}`)],
    ['Namespace crowding', d.namespaceCrowding.length, d.namespaceCrowding.slice(0, 3).map((x) => `${x.count} links -> ${shortPath(x.packDir, report.home)}`)],
    ['Description overlaps', d.descriptionOverlaps.length, d.descriptionOverlaps.slice(0, 3).map((x) => `${x.a.name} <-> ${x.b.name} (${x.jaccard})`)],
    ['Oversized files/desc', d.oversized.length, d.oversized.slice(0, 3).map((x) => `${x.name} (${x.kind}: ${x.value} > ${x.limit})`)],
    ['Frontmatter issues', d.frontmatterIssues.length, d.frontmatterIssues.slice(0, 3).map((x) => `${x.name}: ${x.error}`)],
    ['Broken symlinks', d.brokenSymlinks.length, d.brokenSymlinks.slice(0, 3).map((x) => `${x.name} -> ${x.target}`)],
    ['Dead local paths', d.deadPaths.length, d.deadPaths.slice(0, 3).map((x) => `${shortPath(x.file, report.home)}:${x.line} -> ${x.target}`)],
    ['Privacy alerts', d.privacyAlerts.length, d.privacyAlerts.slice(0, 3).map((x) => `[${x.severity}] ${x.label} (${x.masked}) @ ${shortPath(x.file, report.home)}:${x.line}`)],
  ];

  for (const [label, count, samples] of rows) {
    const badge = count === 0 ? c.green(padLeft(0, 3)) : c.yellow(padLeft(count, 3));
    const suffix = label === 'Privacy alerts' && highPrivacy > 0 ? c.red(` (high=${highPrivacy})`) : '';
    lines.push(`  ${badge}  ${label}${suffix}`);
    for (const s of samples) {
      lines.push(c.dim(`         · ${s}`));
    }
  }

  lines.push('');
  lines.push(c.dim('─'.repeat(56)));
  if (report.checkExceeded) {
    lines.push(`${c.yellow(c.bold('Status: BLOATED'))}  ${report.checkReasons.join(' · ')}`);
    lines.push(c.cyan(highPrivacy
      ? 'Next:   Review high-severity privacy alerts before sharing or pushing.'
      : 'Next:   Review the flagged items with ZeroBloat slim before changing files.'));
  } else {
    lines.push(`${c.green(c.bold('Status: HEALTHY'))}  No threshold exceeded.`);
  }
  lines.push(c.dim(report.home
    ? 'Note:   Read-only scan. Session-log usage hints are advisory only.'
    : 'Note:   Read-only vault scan. Review staged changes and outgoing commits separately.'));
  return lines.join('\n');
}

function printHelp() {
  process.stdout.write(`ZeroBloat read-only full-machine scanner

Usage:
  node scan.mjs [options]

Options:
  --home <dir>       Home directory to scan (default: os.homedir()).
                     Ignores agent environment overrides. Skips PATH/app
                     probes unless --probe-system is set.
  --project <dir>    Project directory to scan (default: process.cwd()).
  --vault <dir>      Include a vault alongside the machine audit.
  --vault-only <dir> Audit just the vault. No agent, project or log discovery.
                     Both skip rules/local.private.md and use vault.json blockedTerms.
  --no-project       Skip project-level scan.
  --probe-system     Probe PATH binaries and macOS /Applications even with --home.
  --days <n>         Advisory session-log lookback in days (default: 30).
  --check            Exit 0 if healthy, 1 on error, 2 on findings.
  --json             Print structured JSON output.
  --help             Show this help message.
`);
}

function parseArgs(argv) {
  const opts = {
    home: os.homedir(),
    homeExplicit: false,
    project: process.cwd(),
    vaultDir: null,
    vaultOnly: false,
    noProject: false,
    probeSystem: true,
    probeExplicit: false,
    days: THRESHOLDS.usageLogDefaultDays,
    check: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (['--home', '--project', '--vault', '--vault-only', '--days'].includes(arg) &&
        (!argv[i + 1] || argv[i + 1].startsWith('-'))) {
      throw new Error(`Missing value for ${arg}`);
    }
    if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--check') opts.check = true;
    else if (arg === '--no-project') opts.noProject = true;
    else if (arg === '--probe-system') {
      opts.probeSystem = true;
      opts.probeExplicit = true;
    } else if (arg === '--home') {
      opts.home = path.resolve(argv[++i]);
      opts.homeExplicit = true;
    } else if (arg === '--project') {
      opts.project = path.resolve(argv[++i]);
    } else if (arg === '--vault' || arg === '--vault-only') {
      if (opts.vaultDir) throw new Error('Specify exactly one vault');
      opts.vaultDir = path.resolve(argv[++i]);
      opts.vaultOnly = arg === '--vault-only';
    } else if (arg === '--days') {
      const days = argv[++i];
      if (!/^\d+$/.test(days) || !Number.isSafeInteger(Number(days))) {
        throw new Error('--days must be a non-negative integer');
      }
      opts.days = Number(days);
    } else {
      throw new Error(`Unknown or incomplete argument: ${arg}`);
    }
  }

  if (opts.vaultOnly) {
    if (opts.probeExplicit || opts.homeExplicit || argv.includes('--project')) {
      throw new Error('--vault-only cannot be combined with --home, --project or --probe-system');
    }
    opts.probeSystem = false;
    opts.noProject = true;
  }
  if (opts.homeExplicit && !opts.probeExplicit) {
    opts.probeSystem = false;
  }
  if (opts.noProject) opts.project = null;
  if (opts.homeExplicit && !safeLstat(safeRealpath(opts.home))?.isDirectory()) {
    throw new Error('--home must be an existing directory');
  }
  if (opts.project && !safeLstat(safeRealpath(opts.project))?.isDirectory()) {
    throw new Error('--project must be an existing directory');
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }
  const report = scanMachine(opts);

  if (opts.json) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    process.stdout.write(`${formatReport(report)}\n`);
  }

  if (opts.check && report.checkExceeded) {
    process.exitCode = 2;
  }
}

try {
  main();
} catch (err) {
  const message = err.syscall ? `Filesystem operation failed (${err.syscall}, ${err.code})` : err.message;
  process.stderr.write(`Error: ${message}\n`);
  process.exitCode = 1;
}
