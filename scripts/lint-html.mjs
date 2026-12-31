/**
 * Lints HTML files with the HTMLHint library.
 *
 * Usage: node scripts/lint-html.mjs [file...]
 *
 * Without arguments it lints the project's HTML files. lint-staged passes the
 * staged files.
 *
 * This replaces the htmlhint command line tool, which needs globStream from
 * glob. The only glob versions that have it are covered by security advisories,
 * and package.json overrides htmlhint's glob with a fixed version without it,
 * so the htmlhint command does not run here. The library does not use glob.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { isEntryPoint } from './is-entry-point.mjs';

const require = createRequire(import.meta.url);
const { HTMLHint } = require('htmlhint');

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RULES_DIR = join(ROOT, 'scripts/htmlhint-rules');

const TARGETS = [
  { directory: 'site/templates', recursive: false },
  { directory: 'site/partials', recursive: false },
  { directory: 'src', recursive: true },
  { directory: 'public', recursive: true }
];

export function findHtmlFiles(root = ROOT) {
  return TARGETS.flatMap(({ directory, recursive }) =>
    readdirSync(join(root, directory), { recursive })
      .filter((name) => name.endsWith('.html'))
      .sort()
      .map((name) => join(root, directory, name))
  );
}

// A rule that cannot be loaded throws, so it is never skipped without a word
function loadCustomRules() {
  for (const name of readdirSync(RULES_DIR).filter((file) => file.endsWith('.js'))) {
    require(join(RULES_DIR, name))(HTMLHint);
  }
}

/**
 * @param {string[]} files - HTML files to lint
 * @returns {{file: string, messages: Object[]}[]} The files that have problems
 */
export function lintFiles(files) {
  const ruleset = JSON.parse(readFileSync(join(ROOT, '.htmlhintrc'), 'utf8'));
  loadCustomRules();

  return files
    .map((file) => ({ file, messages: HTMLHint.verify(readFileSync(file, 'utf8'), { ...ruleset }) }))
    .filter(({ messages }) => messages.length > 0);
}

function runCli() {
  const args = process.argv.slice(2);
  const files = args.length > 0 ? args : findHtmlFiles();

  if (files.length === 0) {
    console.error('No HTML files found.');
    process.exit(1);
  }

  const problems = lintFiles(files);

  for (const { file, messages } of problems) {
    for (const { line, col, message, rule } of messages) {
      console.error(`${relative(ROOT, resolve(file))}:${line}:${col} ${message} (${rule.id})`);
    }
  }

  const errorCount = problems.reduce((total, { messages }) => total + messages.length, 0);
  process.stdout.write(`Scanned ${files.length} files, ${errorCount} problems found.\n`);
  process.exitCode = errorCount > 0 ? 1 : 0;
}

if (isEntryPoint(import.meta.url)) {
  runCli();
}
