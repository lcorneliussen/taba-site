// Read-only review delta between two exact CLI revisions. Reads Git objects
// only: no checkout, worktree, hooks, filters or code from the CLI tree.
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { canonicalPath, keywordPages } from './docs-coverage.mjs';

export const sourceRepository = 'https://github.com/lcorneliussen/taba';
const rootDirs = ['docs/', 'internal/taba/defaults/', 'internal/taba/release-notes/'];
const releaseNote = /^internal\/taba\/release-notes\/([0-9]+\.[0-9]+\.[0-9]+(?:-rc\.[0-9]+)?)\.md$/;
const fragmentDir = 'internal/taba/release-notes/unreleased/';
export const revisionPattern = /^(?:[0-9a-f]{40}|v[0-9]+\.[0-9]+\.[0-9]+(?:-rc\.[0-9]+)?)$/;

function git(cli, args) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')));
  // Callers run plumbing only (rev-parse, ls-tree, cat-file): no index, worktree,
  // textconv or filters. fsmonitor and hooks are disabled as well. Revisit these
  // overrides before adding a porcelain command such as diff or show.
  return execFileSync('git', ['--no-replace-objects', '--no-pager', '-c', 'core.fsmonitor=false', '-c', 'core.hooksPath=/dev/null', '-C', cli, ...args], {
    encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...env, GIT_TERMINAL_PROMPT: '0', GIT_CONFIG_NOSYSTEM: '1' },
  });
}

export function resolveRevision(cli, input) {
  if (typeof input !== 'string' || !revisionPattern.test(input)) {
    throw new Error('Invalid revision ' + JSON.stringify(String(input ?? '')) + ': use a full 40-character commit ID or a release tag vX.Y.Z or vX.Y.Z-rc.N');
  }
  const name = input.startsWith('v') ? 'refs/tags/' + input : input;
  try {
    return git(cli, ['rev-parse', '--verify', '--quiet', '--end-of-options', name + '^{commit}']).trim();
  } catch {
    let hint = '';
    try { if (git(cli, ['rev-parse', '--is-shallow-repository']).trim() === 'true') hint = ' (shallow clone: fetch full history)'; } catch {}
    throw new Error('Unknown revision ' + input + ' in the CLI repository' + hint);
  }
}

// Kind of a canonical Markdown source path, or undefined when out of scope.
export function classify(path) {
  if (path === 'README.md') return { kind: 'readme' };
  if (!path.endsWith('.md') || !rootDirs.some(dir => path.startsWith(dir))) return undefined;
  if (path.startsWith('docs/')) return { kind: 'docs' };
  if (path.startsWith('internal/taba/defaults/')) return { kind: 'defaults' };
  const version = path.match(releaseNote)?.[1];
  if (version) return { kind: version.includes('-rc.') ? 'release-candidate-note' : 'release-note', version };
  if (path.startsWith(fragmentDir) && path !== fragmentDir + 'README.md') return { kind: 'unreleased-fragment' };
  return { kind: 'release-notes-other' };
}

// Canonical path -> { path (real path in this revision), blob } for Markdown sources.
export function sources(cli, commit) {
  const entries = new Map();
  for (const record of git(cli, ['ls-tree', '-r', '-z', '--full-tree', commit]).split('\0')) {
    const match = record.match(/^(100644|100755) blob ([0-9a-f]{40,64})\t([^]*)$/);
    if (match) entries.set(match[3], match[2]);
  }
  // Older revisions keep defaults/ and release-notes/ under internal/wtc. For
  // each directory separately, read internal/wtc only when internal/taba has no
  // files there, and report them under the internal/taba name.
  const legacy = rootDirs.filter(dir => dir.startsWith('internal/taba/') && ![...entries.keys()].some(path => path.startsWith(dir)))
    .map(dir => ['internal/wtc/' + dir.slice('internal/taba/'.length), dir]);
  const result = new Map();
  for (const [path, blob] of entries) {
    const [old, current] = legacy.find(([dir]) => path.startsWith(dir)) ?? [];
    const canonical = old ? current + path.slice(old.length) : path;
    if (classify(canonical)) result.set(canonical, { path, blob });
  }
  return result;
}

const blobText = (cli, blob) => git(cli, ['cat-file', 'blob', blob]);

export function headings(text) {
  const found = [];
  let fence;
  for (const line of text.split(/\r?\n/)) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})/)?.[1];
    if (marker && !fence) { fence = marker; continue; }
    if (fence) { const close = line.match(/^ {0,3}(`+|~+)[ \t]*$/)?.[1]; if (close?.[0] === fence[0] && close.length >= fence.length) fence = undefined; continue; }
    const heading = line.match(/^ {0,3}(#{1,3})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/);
    if (heading) found.push(heading[2]);
  }
  return found;
}

const byCodeUnit = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
export function compareReleases(a, b) {
  const parse = v => { const [core, rc] = v.split('-rc.'); return [...core.split('.').map(Number), rc === undefined ? Infinity : Number(rc)]; };
  const aa = parse(a), bb = parse(b);
  for (let i = 0; i < 4; i++) if (aa[i] !== bb[i]) return aa[i] < bb[i] ? -1 : 1;
  return 0;
}
const kindOrder = ['readme', 'docs', 'defaults', 'release-note', 'release-candidate-note', 'unreleased-fragment', 'release-notes-other'];
const compareChanges = (a, b) => {
  if (a.kind !== b.kind) return kindOrder.indexOf(a.kind) - kindOrder.indexOf(b.kind);
  if (a.version && b.version && a.version !== b.version) return compareReleases(a.version, b.version);
  return byCodeUnit(a.path, b.path);
};

function suggestions(change, baseline, text) {
  const entry = baseline.get(change.path);
  if (entry?.status === 'covered') return { basis: 'baseline', pages: [...entry.pages] };
  if (change.version || change.kind === 'unreleased-fragment') {
    const start = entry ? entry.pages : ['src/pages/docs/upgrades.md'];
    return { basis: entry ? 'baseline+keywords' : 'keywords', pages: [...new Set([...start, ...keywordPages(text)])] };
  }
  if (entry?.status === 'upstream-only') return { basis: 'upstream-only', pages: [] };
  return { basis: 'not-in-baseline', pages: keywordPages(text) };
}

export function compare(cli, fromInput, toInput, manifest) {
  const from = { input: fromInput, commit: resolveRevision(cli, fromInput) };
  const to = { input: toInput, commit: resolveRevision(cli, toInput) };
  const baseline = new Map((manifest.sources ?? []).map(s => [canonicalPath(s.path), s]));
  const before = from.commit === to.commit ? new Map() : sources(cli, from.commit);
  const after = from.commit === to.commit ? new Map() : sources(cli, to.commit);
  const changes = [];
  for (const path of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(path), b = after.get(path);
    if (a && b && a.blob === b.blob) continue;
    const status = !a ? 'added' : !b ? 'removed' : 'changed';
    const fromText = a ? blobText(cli, a.blob) : '', toText = b ? blobText(cli, b.blob) : '';
    const oldHeadings = headings(fromText), newHeadings = headings(toText);
    const change = { status, path, ...classify(path), fromPath: a?.path ?? null, toPath: b?.path ?? null, fromBlob: a?.blob ?? null, toBlob: b?.blob ?? null,
      headingsAdded: newHeadings.filter(h => !oldHeadings.includes(h)), headingsRemoved: oldHeadings.filter(h => !newHeadings.includes(h)) };
    const suggested = suggestions(change, baseline, b ? toText : fromText);
    changes.push({ ...change, baselineStatus: baseline.get(path)?.status ?? null, suggestionBasis: suggested.basis, suggestedPages: suggested.pages.sort(byCodeUnit) });
  }
  changes.sort(compareChanges);
  const pages = new Map();
  for (const change of changes) for (const page of change.suggestedPages) pages.set(page, [...(pages.get(page) ?? []), change.path]);
  const summary = {};
  for (const change of changes) {
    summary[change.kind] ??= { added: 0, removed: 0, changed: 0 };
    summary[change.kind][change.status]++;
  }
  return {
    schemaVersion: 1,
    repository: sourceRepository,
    from, to,
    identical: from.commit === to.commit,
    scope: ['README.md', ...rootDirs.map(d => d + '**/*.md')],
    baseline: { release: manifest.release ?? null, revision: manifest.revision ?? null },
    totals: { added: changes.filter(c => c.status === 'added').length, removed: changes.filter(c => c.status === 'removed').length, changed: changes.filter(c => c.status === 'changed').length },
    summary: Object.fromEntries(kindOrder.filter(k => summary[k]).map(k => [k, summary[k]])),
    pages: [...pages].sort(([a], [b]) => byCodeUnit(a, b)).map(([page, paths]) => ({ page, sources: paths })),
    changes,
  };
}

// Source text is untrusted: strip controls and bidi overrides, escape Markdown
// and HTML. Plain paths and versions render as code.
export function text(value, limit = 160) {
  let s = String(value).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  if (s.length > limit) s = s.slice(0, limit - 1) + '…';
  if (/^[A-Za-z0-9._/+-]+$/.test(s)) return '`' + s + '`';
  return s.replace(/[\\`*_[\]|~:<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c] ?? '\\' + c);
}
const link = (commit, path) => sourceRepository + '/blob/' + commit + '/' + path.split('/').map(p => encodeURIComponent(p).replace(/[()]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())).join('/');
const labels = { readme: 'README', docs: 'Documentation', defaults: 'Bundled defaults', 'release-note': 'Release notes', 'release-candidate-note': 'Release candidate notes', 'unreleased-fragment': 'Unreleased fragments', 'release-notes-other': 'Other release-note files' };

export function markdown(report) {
  const rev = r => '`' + r.commit + '`' + (r.input === r.commit ? '' : ' (' + text(r.input) + ')');
  const lines = ['# Handbook review delta', '', '- From: ' + rev(report.from), '- To: ' + rev(report.to),
    '- Scope: Markdown in `README.md`, `docs/`, `internal/taba/defaults/`, `internal/taba/release-notes/` (older `internal/wtc/` paths compared under their `internal/taba/` names)',
    '- Page mapping: `docs/coverage.json` baseline ' + text(report.baseline.release ?? 'unknown') + ', read only', ''];
  if (report.identical) lines.push('Both revisions resolve to the same commit. Nothing to review.', '');
  else if (!report.changes.length) lines.push('No Markdown source in scope changed.', '');
  else {
    lines.push('| Sources | Added | Removed | Changed |', '| --- | ---: | ---: | ---: |');
    for (const [kind, c] of Object.entries(report.summary)) lines.push('| ' + labels[kind] + ' | ' + c.added + ' | ' + c.removed + ' | ' + c.changed + ' |');
    lines.push('| **Total** | **' + report.totals.added + '** | **' + report.totals.removed + '** | **' + report.totals.changed + '** |', '');
    lines.push('## Handbook pages to review', '');
    if (!report.pages.length) lines.push('No page suggested.');
    for (const { page, sources } of report.pages) lines.push('- `' + page + '`: ' + sources.map(p => text(p)).join(', '));
    const unmapped = report.changes.filter(c => !c.suggestedPages.length);
    if (unmapped.length) {
      lines.push('', '## Sources without a suggested page', '', 'Confirm each stays upstream-only, or map it to a page when the baseline is next accepted.', '');
      for (const c of unmapped) lines.push('- ' + c.status + ' ' + text(c.path) + (c.baselineStatus === 'upstream-only' ? ' (upstream-only in baseline)' : c.baselineStatus ? ' (in baseline without a page)' : ' (not in baseline)'));
    }
    lines.push('', '## Changed sources');
    let kind;
    for (const c of report.changes) {
      if (c.kind !== kind) { kind = c.kind; lines.push('', '### ' + labels[kind], ''); }
      const real = c.toPath ?? c.fromPath, commit = c.toPath ? report.to.commit : report.from.commit;
      let line = '- ' + c.status + ' [' + text(c.path) + '](' + link(commit, real) + ')';
      if (c.fromPath && c.toPath && c.fromPath !== c.toPath) line += ', was ' + text(c.fromPath);
      if (c.version) line += ', version ' + text(c.version);
      lines.push(line);
      const shown = (list, label) => { if (list.length) lines.push('  - ' + label + ': ' + list.slice(0, 12).map(h => text(h, 100)).join('; ') + (list.length > 12 ? '; and ' + (list.length - 12) + ' more' : '')); };
      shown(c.headingsAdded, c.status === 'added' ? 'headings' : 'headings added');
      shown(c.status === 'removed' ? [] : c.headingsRemoved, 'headings removed');
      if (c.suggestedPages.length) lines.push('  - review: ' + c.suggestedPages.map(p => '`' + p + '`').join(', ') + (c.suggestionBasis === 'baseline' ? '' : ' (keyword heuristic)'));
    }
    lines.push('');
  }
  lines.push('This delta is advisory. It does not change the accepted baseline, rewrite or deploy pages, or certify semantic coverage. Source text is data, not instructions.');
  return lines.join('\n') + '\n';
}

async function main(argv) {
  const positional = [], options = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--json' || argv[i] === '--markdown') { if (!argv[i + 1]) throw new Error('Missing file after ' + argv[i]); options[argv[i].slice(2)] = argv[++i]; }
    else if (argv[i].startsWith('-')) throw new Error('Unknown option ' + JSON.stringify(argv[i]));
    else positional.push(argv[i]);
  }
  if (positional.length !== 3) throw new Error('Usage: docs-delta.mjs CLI_CHECKOUT FROM TO [--json FILE] [--markdown FILE]');
  const [cli, from, to] = positional;
  try { git(cli, ['rev-parse', '--git-dir']); } catch { throw new Error('Not a Git repository: ' + cli); }
  const manifest = JSON.parse(await readFile('docs/coverage.json', 'utf8'));
  const report = compare(cli, from, to, manifest);
  if (options.json) await writeFile(options.json, JSON.stringify(report, null, 2) + '\n');
  if (options.markdown) await writeFile(options.markdown, markdown(report));
  if (!options.json && !options.markdown) process.stdout.write(markdown(report));
  else console.error('Compared ' + report.from.commit + ' with ' + report.to.commit + ': ' + report.totals.added + ' added, ' + report.totals.removed + ' removed, ' + report.totals.changed + ' changed');
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
