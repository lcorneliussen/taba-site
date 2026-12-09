import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const scanned = ['README.md', 'AGENTS.md', 'src', 'public', 'docs'];
const extensions = new Set(['.md', '.mdx', '.astro', '.mjs', '.js', '.ts', '.html', '.json', '.txt', '.yml', '.yaml']);
const globalInstall = /mise use (?:-g|--global) (github:lcorneliussen\/(?:taba|wtc-cli))@([^\s\\`'"<]+)/g;

export function exactGlobalInstalls(text) {
  return [...text.matchAll(globalInstall)]
    .filter(([, tool, version]) => tool !== 'github:lcorneliussen/taba' || version !== 'latest')
    .map(([match]) => match);
}

async function* files(path) {
  let entries;
  try { entries = await readdir(path, { withFileTypes: true }); } catch (error) {
    if (error.code === 'ENOTDIR') { yield path; return; }
    if (error.code === 'ENOENT') return;
    throw error;
  }
  for (const entry of entries) yield* files(join(path, entry.name));
}

test('exact global installs are recognised', () => {
  assert.deepEqual(exactGlobalInstalls('mise use -g github:lcorneliussen/taba@latest'), []);
  assert.deepEqual(exactGlobalInstalls('mise use --global github:lcorneliussen/taba@latest\n'), []);
  assert.deepEqual(exactGlobalInstalls('mise use github:lcorneliussen/taba@0.2.0 in a project'), []);
  assert.deepEqual(exactGlobalInstalls("'mise use -g github:lcorneliussen/taba@latest\\ntaba --version'"), []);
  assert.equal(exactGlobalInstalls('mise use -g github:lcorneliussen/taba@0.2.0').length, 1);
  assert.equal(exactGlobalInstalls('`mise use -g github:lcorneliussen/taba@${release.tag.slice(1)}`').length, 1);
  assert.equal(exactGlobalInstalls('mise use -g github:lcorneliussen/wtc-cli@latest').length, 1);
});

test('install instructions use @latest for the global mise entry', async () => {
  const bad = [];
  for (const start of scanned) {
    for await (const file of files(join(root, start))) {
      if (!extensions.has(extname(file))) continue;
      for (const match of exactGlobalInstalls(await readFile(file, 'utf8'))) bad.push(`${relative(root, file)}: ${match}`);
    }
  }
  assert.deepEqual(bad, [], 'use `mise use -g github:lcorneliussen/taba@latest`; exact versions belong in project pins');
});
