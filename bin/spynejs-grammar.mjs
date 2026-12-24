#!/usr/bin/env node
// spynejs-grammar check [folder]   check a SpyneJS project's code against the
//                                  Grammar's checkable rules (default: here)
// spynejs-grammar check --json     the same, as JSON

import { checkConformance, formatConformance } from '../lib/check-conformance.mjs';

const [command, ...rest] = process.argv.slice(2);

if (command !== 'check') {
  console.error('Usage: spynejs-grammar check [folder] [--json]');
  process.exit(2);
}

const json = rest.includes('--json');
const folder = rest.find((arg) => !arg.startsWith('--')) || process.cwd();
const result = checkConformance(folder);

console.log(json ? JSON.stringify(result, null, 2) : formatConformance(result));
process.exit(result.ok ? 0 : 1);
