import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readFile, access } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { compare, markdown, resolveRevision, classify, compareReleases, headings, text } from './docs-delta.mjs';

const script = new URL('./docs-delta.mjs', import.meta.url).pathname;
const manifest = { schemaVersion: 1, release: 'v0.1.0', revision: 'a'.repeat(40), sources: [
  { path: 'docs/commands.md', status: 'covered', pages: ['src/pages/docs/commands.md'] },
  { path: 'internal/wtc/defaults/setup.md', status: 'covered', pages: ['src/pages/docs/getting-started.md'] },
  { path: 'docs/development.md', status: 'upstream-only', pages: [] },
] };

// A synthetic CLI history: v0.1.0 uses internal/wtc, v0.2.0-rc.1 moved to internal/taba.
async function cli(t) {
  const root = await mkdtemp(join(tmpdir(), 'docs-delta-')); t.after(() => rm(root, { recursive: true, force: true }));
  const env = { ...process.env, GIT_AUTHOR_NAME: 'Example', GIT_AUTHOR_EMAIL: 'example@example.invalid', GIT_COMMITTER_NAME: 'Example', GIT_COMMITTER_EMAIL: 'example@example.invalid' };
  const git = (...args) => execFileSync('git', ['-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-C', root, ...args], { env, encoding: 'utf8' }).trim();
  const put = async (path, content) => { await mkdir(join(root, path, '..'), { recursive: true }); await writeFile(join(root, path), content); };
  const commit = message => { git('add', '-A'); git('commit', '-q', '--allow-empty', '-m', message); return git('rev-parse', 'HEAD'); };
  git('init', '-q', '-b', 'main');
  await put('README.md', '# Example\n');
  await put('docs/commands.md', '# Commands\n## List\n');
  await put('docs/development.md', '# Development\n');
  await put('docs/removed.md', '# Removed\n');
  await put('internal/wtc/defaults/setup.md', '# Setup\n');
  await put('internal/wtc/release-notes/0.1.0.md', '# 0.1.0\n');
  await put('main.go', 'package main\n');
  const first = commit('first');
  git('tag', '-a', 'v0.1.0', '-m', 'v0.1.0');
  await rm(join(root, 'internal/wtc'), { recursive: true });
  await rm(join(root, 'docs/removed.md'));
  await put('internal/taba/defaults/setup.md', '# Setup\n');
  await put('internal/taba/release-notes/0.1.0.md', '# 0.1.0\n');
  await put('internal/taba/release-notes/0.2.0-rc.1.md', '# 0.2.0-rc.1\n## Services\nRuntime changes\n');
  await put('internal/taba/release-notes/0.2.0-rc.10.md', '# 0.2.0-rc.10\n');
  await put('internal/taba/release-notes/unreleased/README.md', 'Format\n');
  await put('internal/taba/release-notes/unreleased/9-tunnels.md', '## Services\nTunnel labels\n');
  await put('docs/commands.md', '# Commands\n## Status\n```sh\n# not a heading\n```\n');
  await put('docs/new.md', '# New\nInstall with mise\n');
  await put('docs/notes.txt', 'not markdown');
  await put('internal/taba/other.md', 'out of scope');
  const second = commit('second');
  git('tag', 'v0.2.0-rc.1');
  return { root, git, put, commit, first, second };
}

test('classifies sources, release candidates and fragments', () => {
  assert.equal(classify('README.md').kind, 'readme');
  assert.equal(classify('docs/a/b.md').kind, 'docs');
  assert.deepEqual(classify('internal/taba/release-notes/0.2.12-rc.9.md'), { kind: 'release-candidate-note', version: '0.2.12-rc.9' });
  assert.deepEqual(classify('internal/taba/release-notes/0.2.12.md'), { kind: 'release-note', version: '0.2.12' });
  assert.equal(classify('internal/taba/release-notes/unreleased/1-x.md').kind, 'unreleased-fragment');
  assert.equal(classify('internal/taba/release-notes/unreleased/README.md').kind, 'release-notes-other');
  for (const path of ['docs/a.txt', 'sub/README.md', 'internal/wtc/defaults/a.md', 'internal/taba/x.md']) assert.equal(classify(path), undefined);
  assert.deepEqual(['0.2.12', '0.2.12-rc.10', '0.2.11', '0.2.12-rc.9'].sort(compareReleases), ['0.2.11', '0.2.12-rc.9', '0.2.12-rc.10', '0.2.12']);
});

test('reports adds, removals and changes with legacy paths mapped', async t => {
  const f = await cli(t);
  const report = compare(f.root, 'v0.1.0', f.second, manifest);
  assert.equal(report.from.commit, f.first);
  assert.equal(report.to.commit, f.second);
  const by = Object.fromEntries(report.changes.map(c => [c.path, c]));
  assert.deepEqual(Object.keys(by), ['docs/commands.md', 'docs/new.md', 'docs/removed.md', 'internal/taba/release-notes/0.2.0-rc.1.md', 'internal/taba/release-notes/0.2.0-rc.10.md', 'internal/taba/release-notes/unreleased/9-tunnels.md', 'internal/taba/release-notes/unreleased/README.md']);
  // Moved from internal/wtc with identical content: not a change.
  assert(!by['internal/taba/defaults/setup.md'] && !by['internal/taba/release-notes/0.1.0.md']);
  assert.equal(by['docs/removed.md'].status, 'removed');
  assert.deepEqual([by['docs/commands.md'].status, by['docs/commands.md'].headingsAdded, by['docs/commands.md'].headingsRemoved], ['changed', ['Status'], ['List']]);
  assert.deepEqual(by['docs/commands.md'].suggestedPages, ['src/pages/docs/commands.md']);
  assert.equal(by['internal/taba/release-notes/0.2.0-rc.1.md'].kind, 'release-candidate-note');
  assert.deepEqual(by['internal/taba/release-notes/0.2.0-rc.1.md'].suggestedPages, ['src/pages/docs/services.md', 'src/pages/docs/upgrades.md']);
  assert.deepEqual(by['docs/new.md'], { ...by['docs/new.md'], suggestionBasis: 'not-in-baseline', suggestedPages: ['src/pages/docs/getting-started.md'] });
  assert.deepEqual(report.totals, { added: 5, removed: 1, changed: 1 });
  assert.deepEqual(report.summary['release-candidate-note'], { added: 2, removed: 0, changed: 0 });
});

test('an edited legacy source is reported under its current name and links its real path', async t => {
  const f = await cli(t);
  await f.put('internal/taba/defaults/setup.md', '# Setup\n## Mise\n');
  const third = f.commit('third');
  const report = compare(f.root, f.first, third, manifest);
  const setup = report.changes.find(c => c.path === 'internal/taba/defaults/setup.md');
  assert.deepEqual([setup.status, setup.fromPath, setup.toPath, setup.suggestedPages], ['changed', 'internal/wtc/defaults/setup.md', 'internal/taba/defaults/setup.md', ['src/pages/docs/getting-started.md']]);
  assert(markdown(compare(f.root, third, f.first, manifest)).includes('/blob/' + f.first + '/internal/wtc/defaults/setup.md'));
});

test('equal revisions report nothing to review', async t => {
  const f = await cli(t);
  const report = compare(f.root, 'v0.2.0-rc.1', f.second, manifest);
  assert.equal(report.identical, true);
  assert.deepEqual(report.changes, []);
  assert(markdown(report).includes('same commit'));
});

test('missing, malformed and arbitrary revisions fail explicitly', async t => {
  const f = await cli(t);
  assert.throws(() => resolveRevision(f.root, 'v9.9.9'), /Unknown revision v9\.9\.9/);
  assert.throws(() => resolveRevision(f.root, 'b'.repeat(40)), /Unknown revision b{40}/);
  for (const bad of ['main', 'HEAD', 'HEAD~1', f.first.slice(0, 12), 'v0.1.0^', '--output=/tmp/x', 'v1.2.3;touch x', 'v1.2.3-beta.1', '', undefined]) {
    assert.throws(() => resolveRevision(f.root, bad), /Invalid revision/, String(bad));
  }
  const run = (...args) => spawnSync(process.execPath, [script, ...args], { cwd: join(import.meta.dirname, '..'), encoding: 'utf8' });
  for (const [args, message] of [[[f.root, 'v0.1.0'], /Usage/], [[f.root, 'v0.1.0', 'v9.9.9'], /Unknown revision/], [[join(f.root, 'missing'), 'v0.1.0', 'v0.1.0'], /Not a Git repository/], [[f.root, 'v0.1.0', 'v0.1.0', '--json'], /Missing file/], [[f.root, 'v0.1.0', 'v0.1.0', '--ref=main'], /Unknown option/]]) {
    const result = run(...args);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stderr, message);
  }
});

test('reads commits only: ignores the worktree and never runs configured commands', async t => {
  const f = await cli(t);
  const marker = join(f.root, '..', 'docs-delta-ran-' + Date.now());
  t.after(() => rm(marker, { force: true }));
  f.git('config', 'core.fsmonitor', 'touch ' + marker);
  f.git('config', 'diff.evil.textconv', 'touch ' + marker);
  await writeFile(join(f.root, '.gitattributes'), '*.md diff=evil\n');
  await writeFile(join(f.root, 'docs/commands.md'), 'dirty worktree\n');
  await mkdir(join(f.root, '.git/hooks'), { recursive: true });
  await writeFile(join(f.root, '.git/hooks/post-checkout'), '#!/bin/sh\ntouch ' + marker + '\n', { mode: 0o755 });
  const report = compare(f.root, 'v0.1.0', 'v0.2.0-rc.1', manifest);
  assert.deepEqual(report.changes.find(c => c.path === 'docs/commands.md').headingsAdded, ['Status']);
  await assert.rejects(access(marker));
});

test('malicious source text and paths are escaped in the report', async t => {
  const f = await cli(t);
  await f.put('docs/commands.md', '# <script>alert(1)</script>\n## [click](javascript:alert(1)) | col\n## ![img](https://example.invalid/x.png)\n## \u202eevil `code` *b* @someone ::error::x\n');
  await f.put('docs/<img src=x onerror=alert(1)>.md', '# Title\n');
  await f.put('docs/a)](https:/x.md', '# Title\n');
  const bad = f.commit('bad');
  const report = compare(f.root, f.second, bad, manifest);
  const out = markdown(report);
  assert(!out.includes('<script') && !out.includes('<img'), out);
  assert(!/\[click\]\(/.test(out) && !/!\[img\]\(/.test(out), out);
  assert(!out.includes('\u202e'));
  for (const line of out.split('\n').filter(l => l.startsWith('| '))) assert.equal(line.split(/(?<!\\)\|/).length, 6, line);
  assert(out.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert(out.includes('/docs/a%29%5D%28https%3A/x.md'), out);
  // JSON keeps the raw data for machine consumers.
  assert(report.changes.some(c => c.path === 'docs/<img src=x onerror=alert(1)>.md'));
  assert.equal(text('a\nb\tc'), 'a b c');
  assert.equal(text('x'.repeat(200), 10).length, 10);
});

test('headings ignore fenced code and closing hashes', () => {
  assert.deepEqual(headings('# A #\n```\n# B\n```\n~~~\n## C\n~~~\n#### D\n   ### E\n#F\n'), ['A', 'E']);
  // A fence closes only on the same character, at least as long, without an info string.
  assert.deepEqual(headings('````md\n```\n# B\n~~~~\n```sh\n````\n# C\n'), ['C']);
  assert.deepEqual(headings('```\n```~\n# B\n```\n# C\n'), ['C']);
});

test('release kinds keep one heading each and baseline status labels unmapped sources', async t => {
  const f = await cli(t);
  await f.put('internal/taba/release-notes/0.2.0.md', '# 0.2.0\n');
  await f.put('internal/taba/release-notes/0.2.1-rc.1.md', '# 0.2.1-rc.1\n');
  await f.put('internal/taba/release-notes/0.2.2.md', '# 0.2.2\n');
  await f.put('internal/taba/release-notes/0.1.0.md', '# 0.1.0\nEdited history\n');
  const third = f.commit('third');
  const baseline = { ...manifest, sources: [...manifest.sources, { path: 'internal/wtc/release-notes/0.1.0.md', status: 'upstream-only', pages: [] }] };
  const report = compare(f.root, f.second, third, baseline);
  assert.deepEqual(report.changes.map(c => c.path.split('/').pop()), ['0.1.0.md', '0.2.0.md', '0.2.2.md', '0.2.1-rc.1.md']);
  const out = markdown(report);
  for (const heading of ['### Release notes', '### Release candidate notes']) assert.equal(out.split(heading + '\n').length, 2, out);
  const history = report.changes.find(c => c.path.endsWith('/0.1.0.md'));
  assert.deepEqual([history.baselineStatus, history.suggestedPages], ['upstream-only', []]);
  assert(out.includes('`internal/taba/release-notes/0.1.0.md` (upstream-only in baseline)'), out);
});

test('CLI output is deterministic and leaves the baseline unchanged', async t => {
  const f = await cli(t);
  const site = join(import.meta.dirname, '..');
  const before = await readFile(join(site, 'docs/coverage.json'), 'utf8');
  const outputs = [];
  for (const i of [1, 2]) {
    const json = join(f.root, '..', 'delta-' + i + '.json'), md = join(f.root, '..', 'delta-' + i + '.md');
    t.after(() => Promise.all([rm(json, { force: true }), rm(md, { force: true })]));
    const result = spawnSync(process.execPath, [script, f.root, 'v0.1.0', 'v0.2.0-rc.1', '--json', json, '--markdown', md], { cwd: site, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    outputs.push([await readFile(json, 'utf8'), await readFile(md, 'utf8')]);
  }
  assert.deepEqual(outputs[0], outputs[1]);
  const report = JSON.parse(outputs[0][0]);
  assert.equal(report.schemaVersion, 1);
  assert.equal(report.from.input, 'v0.1.0');
  assert.equal(report.to.commit, f.second);
  assert(outputs[0][1].includes('`' + f.first + '`') && outputs[0][1].includes('`' + f.second + '`'));
  assert.equal(await readFile(join(site, 'docs/coverage.json'), 'utf8'), before);
});
