import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const scanner = fileURLToPath(new URL('../skills/zerobloat/scripts/scan.mjs', import.meta.url));
const skill = (name) => `---\nname: ${name}\ndescription: Run ${name}\n---\n`;

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'zerobloat-discovery-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, 'sandbox');
  mkdirSync(home);

  function put(relative, content) {
    const file = join(root, relative);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
  function link(relative, target) {
    const file = join(root, relative);
    mkdirSync(dirname(file), { recursive: true });
    symlinkSync(join(root, target), file);
  }
  function scan({ project = false, env = {}, status = 0 } = {}) {
    const args = [scanner, '--home', home, '--check', '--json'];
    if (!project) args.push('--no-project');
    const result = spawnSync(process.execPath, args, {
      cwd: root, encoding: 'utf8', env: { HOME: home, PATH: process.env.PATH, ...env },
    });
    assert.equal(result.status, status, result.stderr || result.stdout);
    return JSON.parse(result.stdout);
  }
  return { root, put, link, scan };
}

test('--home ignores inherited agent directories and uses the target home', (t) => {
  const { root, put, scan } = fixture(t);
  put('sandbox/.codex/AGENTS.md', 'local');
  put('outside/codex/AGENTS.md', 'outside');
  put('outside/claude/CLAUDE.md', 'outside');
  put('outside/xdg/opencode/AGENTS.md', 'outside');
  const report = scan({ env: {
    CODEX_HOME: join(root, 'outside/codex'),
    CLAUDE_CONFIG_DIR: join(root, 'outside/claude'),
    XDG_CONFIG_HOME: join(root, 'outside/xdg'),
  } });
  assert.deepEqual(report.detectedAgents.map((a) => a.id), ['codex']);
  assert.equal(report.rules.length, 1);
  assert.ok(report.rules[0].realpath.endsWith(join('sandbox', '.codex', 'AGENTS.md')));
});

test('project skills alone identify their owners without inferring every universal agent', (t) => {
  const { put, scan } = fixture(t);
  put('.agents/skills/shared/SKILL.md', skill('shared'));
  put('.claude/skills/private/SKILL.md', skill('private'));
  const report = scan({ project: true });
  assert.deepEqual(report.detectedAgents.map((a) => a.id).sort(), ['agents-shared', 'claude-code']);
  assert.deepEqual(report.skills.map((s) => s.name).sort(), ['private', 'shared']);
  assert.equal(scan().skills.length, 0);
});

test('a link to the active hub is not a legacy directory', (t) => {
  const { put, link, scan } = fixture(t);
  put('sandbox/.agents/skills/demo/SKILL.md', skill('demo'));
  link('sandbox/.codex/skills', 'sandbox/.agents/skills');
  const shared = scan();
  assert.equal(shared.skills.length, 1);
  assert.equal(shared.detectedAgents.find((a) => a.id === 'codex').legacySkillCount, 0);
  assert.deepEqual(shared.diagnostics.legacyLeftovers, []);
});

test('without a hub, a legacy directory is inventoried without a cleanup warning', (t) => {
  const { put, scan } = fixture(t);
  put('sandbox/.codex/skills/demo/SKILL.md', skill('demo'));
  const report = scan();
  assert.equal(report.skills.length, 1);
  assert.deepEqual(report.diagnostics.legacyLeftovers, []);
});

test('protected paths stay excluded for linked skills, rules and session logs', (t) => {
  const { put, link, scan } = fixture(t);
  put('sandbox/.agents/skills/public/SKILL.md', skill('public'));
  put('sandbox/.system/hidden.md', skill('hidden'));
  link('sandbox/.agents/skills/hidden/SKILL.md', 'sandbox/.system/hidden.md');
  link('sandbox/.codex/AGENTS.md', 'sandbox/.system/hidden.md');
  put('sandbox/.codex/sessions/node_modules/log.jsonl', 'Using public');
  put('sandbox/.git/history/log.jsonl', 'Using public');
  link('sandbox/.codex/archived_sessions', 'sandbox/.git/history');
  const report = scan();
  assert.deepEqual(report.skills.map((s) => s.name), ['public']);
  assert.equal(report.rules.length, 0);
  assert.equal(report.usageMeta.scannedLogFiles, 0);
  assert.equal(report.skills[0].usage.seen, false);
});

test('shared links count once, while real copies and conflicting names trip --check', (t) => {
  const { put, link, scan } = fixture(t);
  put('sandbox/.agents/skills/demo/SKILL.md', skill('demo'));
  link('sandbox/.claude/skills/demo', 'sandbox/.agents/skills/demo');
  assert.equal(scan().skills.length, 1);
  put('sandbox/.claude/skills/copy/SKILL.md', skill('demo'));
  put('sandbox/.codex/skills/variant/SKILL.md', skill('demo') + 'Different body');
  const report = scan({ status: 2 });
  assert.equal(report.skills.length, 3);
  assert.deepEqual(report.diagnostics.exactDuplicates.map((d) => d.items.length), [2]);
  assert.deepEqual(report.diagnostics.nameCollisions.map((d) => d.items.length), [3]);
  assert.equal(report.diagnostics.legacyLeftovers.length, 1);
});

test('log hits count files once per skill name even with duplicate entries', (t) => {
  const { put, scan } = fixture(t);
  put('sandbox/.agents/skills/a/SKILL.md', skill('shared'));
  put('sandbox/.agents/skills/b/SKILL.md', skill('shared'));
  put('sandbox/.codex/sessions/log.jsonl', 'Using shared');
  assert.deepEqual(scan({ status: 2 }).skills.map((s) => s.usage.hits), [1, 1]);
});
