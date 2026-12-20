import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../skills/zerobloat/scripts/scan.mjs', import.meta.url));
const term = 'Example.Deep+Blue';
const token = 'sk-' + 'x'.repeat(24);

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'zb-vault-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  function write(name, text) {
    const file = path.join(root, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return file;
  }
  write('vault/vault.json', JSON.stringify({ blockedTerms: [term] }));
  function run(status, ...args) {
    const result = spawnSync(process.execPath, [script, '--check', ...args], {
      cwd: root, encoding: 'utf8', env: { HOME: root },
    });
    assert.equal(result.status, status, result.stderr || result.stdout);
    return result;
  }
  return { root, write, run };
}

test('vault-only ignores machine, project, logs, private rules and protected directories', (t) => {
  const { root, write, run } = fixture(t);
  write('AGENTS.md', token);
  write('.codex/AGENTS.md', token);
  write('.codex/sessions/log.jsonl', 'skill fixture');
  write('vault/rules/local.private.md', term);
  write('vault/.git/HEAD', term);
  write('vault/skills/fixture/node_modules/example.txt', term);
  write('vault/skills/fixture/SKILL.md', '---\nname: fixture\ndescription: A clean skill\n---\n');
  write('vault/rules/global.md', 'One clean rule');
  write('vault/image.bin', '\0' + token);
  fs.symlinkSync('../.codex', path.join(root, 'vault', 'external'));
  const before = fs.readdirSync(root, { recursive: true });
  const report = JSON.parse(run(0, '--vault-only', 'vault', '--json').stdout);
  assert.deepEqual(report.detectedAgents, []);
  assert.equal(report.usageMeta.scannedLogFiles, 0);
  assert.equal(report.vault.rulesCount, 1);
  assert.equal(report.vault.skillsCount, 1);
  assert.equal(report.vault.blockedTermsCount, 1);
  assert.equal(report.diagnostics.privacyAlerts.length, 0);
  assert.deepEqual(fs.readdirSync(root, { recursive: true }), before);
  assert.equal(fs.readFileSync(path.join(root, 'vault/rules/global.md'), 'utf8'), 'One clean rule');
  const combined = JSON.parse(run(2, '--home', '.', '--vault', 'vault', '--no-project', '--json').stdout);
  assert.equal(combined.rules.length, 2);
  assert.equal(combined.diagnostics.privacyAlerts.length, 1);
});

test('scan all vault text including root, dotfiles, nested rules, config and link targets', (t) => {
  const { root, write, run } = fixture(t);
  write('vault/vault.json', JSON.stringify({ blockedTerms: [term], url: term }));
  write('vault/README.md', 'Test\n' + term.toLowerCase());
  write('vault/.github/workflows/test.yml', token);
  write('vault/rules/subdir/global.md', term);
  write('vault/skills/demo/scripts/run.sh', token);
  fs.symlinkSync(path.posix.join('/home', 'example', 'secret'), path.join(root, 'vault', 'link'));
  const { stdout } = run(2, '--vault-only', 'vault', '--json');
  const alerts = JSON.parse(stdout).diagnostics.privacyAlerts;
  assert.equal(alerts.length, 6);
  assert.ok(alerts.some((a) => a.file.endsWith('/README.md') && a.line === 2));
  assert.ok(alerts.some((a) => a.file.endsWith('/link') && a.rule === 'home-path'));
});

test('redact matches in descriptions, names, paths, overlap samples and diagnostics', (t) => {
  const { write, run } = fixture(t);
  for (const name of ['one', 'two']) {
    write('vault/skills/' + name + '/SKILL.md',
      ['---', 'name: ' + term + name, 'description: scan rules safely ' + token + ' ' + term, '---'].join('\n'));
  }
  write('vault/rules/' + term + '.md', '[link](./' + term + '/missing)');
  for (const opts of [['--vault-only', 'vault'], ['--vault', 'vault', '--home', '.', '--no-project']]) {
    for (const format of [[], ['--json']]) {
      const { stdout, stderr } = run(2, ...opts, ...format);
      for (const secret of [token, term]) {
        assert.ok(!(stdout + stderr).toLowerCase().includes(secret.toLowerCase()));
      }
      if (format.length) {
        const report = JSON.parse(stdout);
        assert.ok(report.diagnostics.privacyAlerts.length >= 5);
        assert.match(report.skills[0].description, /scan rules safely/);
      }
    }
  }
});

test('invalid vaults and invalid arguments never silently pass or print config contents', (t) => {
  const { write, run } = fixture(t);
  for (const config of ['{"bad":"' + token, 'null', '[]', '{"blockedTerms":true}', '{"blockedTerms":[12]}']) {
    write('vault/vault.json', config);
    const { stdout, stderr } = run(1, '--vault', 'vault', '--json');
    assert.match(stderr, /vault.json/);
    assert.ok(!stderr.includes(token));
    assert.equal(stdout, '');
  }
  for (const args of [
    ['--vault', 'vault/vault.json'], ['--vault-only', 'missing'], ['--home', '--json'],
    ['--vault', '--json'], ['--home', 'missing'], ['--project', 'missing'], ['--days', '5d'], ['--vault-only', 'vault', '--project', '.'],
  ]) run(1, ...args);
});
