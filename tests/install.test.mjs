import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

function fixture(t) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'zerobloat-install-')));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, 'home: with spaces');
  const source = join(root, 'local: checkout');
  const repo = join(home, '.zerobloat/repo');
  const target = 'skills/zerobloat';
  const skill = join(source, target);
  const hub = join(home, '.agents/skills');
  const link = join(hub, 'zerobloat');
  const env = {
    HOME: home, PATH: process.env.PATH, TMPDIR: root,
    GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null', GIT_ALLOW_PROTOCOL: 'file',
    ZEROBLOAT_REPO_URL: pathToFileURL(source).href,
  };
  mkdirSync(home);
  mkdirSync(join(skill, 'scripts'), { recursive: true });
  copyFileSync(new URL('../install.sh', import.meta.url), join(root, 'install.sh'));
  writeFileSync(join(skill, 'SKILL.md'), 'fixture');
  writeFileSync(join(skill, 'scripts/scan.mjs'), 'console.log(JSON.stringify(process.argv.slice(2)))');
  function run(cmd, args, success = true) {
    const { status, stdout, stderr } = spawnSync(cmd, args, { cwd: root, env, encoding: 'utf8' });
    assert.equal(status === 0, success, [cmd, ...args, stdout, stderr].join(' '));
    return stdout + stderr;
  }
  const install = (...args) => run('bash', ['install.sh', ...args]);
  const reject = (...args) => run('bash', ['install.sh', ...args], false);
  const git = (dir, ...args) => run('git', ['-C', dir, '-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', ...args]).trim();
  return { home, source, repo, skill, hub, link, run, install, reject, git };
}

test('invalid paths are refused and dry runs create no files', (t) => {
  const { home, source, hub, install, reject } = fixture(t);
  for (const path of ['', '/', '--no-scan']) assert.match(reject('--home', path), /Error/);
  assert.match(reject('--local', ''), /Error/);
  assert.match(reject('--local', '/'), /Error/);
  assert.match(install('--dry-run'), /dry-run.*clone/);
  assert.match(install('--dry-run', '--local', source), /dry-run.*link/);
  assert.ok(!existsSync(dirname(hub)) && !existsSync(join(home, '.zerobloat')));
});

test('a missing home can be previewed and created with a relative path', (t) => {
  const { home, source, skill, install } = fixture(t);
  const args = ['--home', './new home', '--local', source, '--no-scan'];
  const newHome = join(dirname(home), 'new home');
  install(...args, '--dry-run');
  assert.ok(!existsSync(newHome));
  install(...args);
  assert.equal(readlinkSync(join(newHome, '.agents/skills/zerobloat')), skill);
});

test('install is idempotent, preserves conflicts and isolates only explicit homes', (t) => {
  const { home, source, skill, hub, link, install } = fixture(t);
  const claude = join(home, '.claude/skills');
  const trae = join(home, '.trae/skills/zerobloat');
  const custom = join(home, '.openclaw/skills/zerobloat');
  mkdirSync(dirname(claude));
  symlinkSync(hub, claude);
  mkdirSync(trae, { recursive: true });
  mkdirSync(dirname(custom), { recursive: true });
  symlinkSync(join(source, 'other/zerobloat'), custom);
  const first = install('--local', source);
  assert.ok(first.includes('["--no-project"]'));
  assert.match(first, /already shares/);
  const second = install('--local', source, '--home', home);
  assert.ok(second.includes(JSON.stringify(['--no-project', '--home', home])));
  assert.doesNotMatch(second, /linked   /);
  assert.equal(readlinkSync(link), skill);
  assert.ok(existsSync(trae));
  assert.equal(readlinkSync(custom), join(source, 'other/zerobloat'));
});

test('uninstall quarantines only matching links and prints a working undo', (t) => {
  const { home, source, skill, repo, link, install, run } = fixture(t);
  const custom = join(home, '.claude/skills/zerobloat');
  mkdirSync(dirname(custom), { recursive: true });
  symlinkSync(join(source, 'other-zerobloat'), custom);
  mkdirSync(repo, { recursive: true });
  writeFileSync(join(repo, 'notes'), 'do not remove');
  install('--local', source, '--no-scan');
  install('--uninstall');
  const args = ['--uninstall', '--local', source];
  assert.match(install(...args, '--dry-run'), /dry-run.*quarantine/);
  assert.equal(readlinkSync(link), skill);
  assert.ok(!existsSync(join(home, '.zerobloat/quarantine')));
  const undo = install(...args).match(/^Undo: (.*)$/m)[1];
  assert.throws(() => readlinkSync(link), { code: 'ENOENT' });
  assert.equal(readlinkSync(custom), join(source, 'other-zerobloat'));
  assert.equal(readFileSync(join(repo, 'notes'), 'utf8'), 'do not remove');
  run('bash', ['-c', undo]);
  assert.equal(readlinkSync(link), skill);
});

test('redirected skills directories cannot link inside the source or outside the home', (t) => {
  const { home, source, skill, hub, reject } = fixture(t);
  mkdirSync(dirname(hub));
  symlinkSync(skill, hub);
  assert.match(reject('--local', source), /no links/);
  assert.ok(!existsSync(join(skill, 'zerobloat')));
  assert.ok(!existsSync(join(home, '.zerobloat')));
});

test('clean main updates fast-forward, roll back and reject local changes or foreign origins', (t) => {
  const { source, repo, skill, link, install, reject, git, run } = fixture(t);
  git(source, 'init', '-b', 'main');
  git(source, 'add', '.');
  git(source, 'commit', '-m', 'fixture');
  const original = git(source, 'rev-parse', 'HEAD');
  install('--no-scan');
  writeFileSync(join(skill, 'SKILL.md'), 'version 2');
  git(source, 'commit', '-am', 'version 2');
  assert.match(install('--dry-run'), /fast-forward/);
  assert.equal(git(repo, 'rev-parse', 'HEAD'), original);
  const undo = install().match(/^Undo update: (.*)$/m)[1];
  assert.equal(readFileSync(join(link, 'SKILL.md'), 'utf8'), 'version 2');
  run('bash', ['-c', undo]);
  assert.equal(git(repo, 'rev-parse', 'HEAD'), original);
  writeFileSync(join(repo, 'notes'), 'mine');
  assert.match(reject(), /local changes/);
  git(repo, 'remote', 'set-url', 'origin', source + '-other');
  assert.match(reject(), /origin does not match/);
  install('--uninstall');
  assert.ok(!existsSync(link));
  assert.equal(readFileSync(join(repo, 'notes'), 'utf8'), 'mine');
});

test('a scanner hidden from git status is never run', (t) => {
  const { source, repo, link, install, reject, git } = fixture(t);
  git(source, 'init', '-b', 'main');
  git(source, 'add', '.');
  git(source, 'commit', '-m', 'fixture');
  install('--no-scan');
  const scan = 'skills/zerobloat/scripts/scan.mjs';
  git(repo, 'update-index', '--assume-unchanged', scan);
  writeFileSync(join(repo, scan), 'console.log("unexpected execution")');
  const result = reject();
  assert.match(result, /checkout differs/);
  assert.doesNotMatch(result, /unexpected execution/);
  assert.ok(existsSync(link));
});

test('never write through a hub redirected into a vault or through a linked state directory', (t) => {
  const { home, source, hub, reject } = fixture(t);
  const state = join(home, '.zerobloat');
  const vault = join(state, 'vault/skills');
  mkdirSync(dirname(hub));
  mkdirSync(vault, { recursive: true });
  symlinkSync(vault, hub);
  assert.match(reject('--local', source), /unsafe directory/);
  assert.ok(!existsSync(join(vault, 'zerobloat')));

  const second = fixture(t);
  symlinkSync(source, join(second.home, '.zerobloat'));
  assert.match(second.reject(), /unsafe installer directory/);
  assert.ok(!existsSync(join(source, 'repo')));
});
