import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { findHtmlFiles, lintFiles } from './lint-html.mjs';

test('finds the project HTML files', () => {
  assert.ok(findHtmlFiles().length > 0);
});

test('reports built-in and custom rule violations', (context) => {
  const directory = mkdtempSync(join(tmpdir(), 'lint-html-'));
  context.after(() => rmSync(directory, { recursive: true, force: true }));
  const file = join(directory, 'bad.html');
  writeFileSync(file, `<html><head></head><body><P>${String.fromCodePoint(0x1F600)}</body></html>\n`);

  const rules = lintFiles([file])[0].messages.map((message) => message.rule.id);

  assert.ok(rules.includes('tag-pair'));
  assert.ok(rules.includes('no-emoji'));
});
