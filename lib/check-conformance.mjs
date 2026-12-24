// Conformance check: reads a SpyneJS application's own source and reports where
// it departs from the rules of the Grammar that a script can decide.
//
// The rules are data, in ../checks.json: each names the card that states it, and
// either the patterns that find a departure or the detector here that does.
//
//   import { checkConformance } from '@spynejs/grammar/check';
//   const result = checkConformance('/path/to/project');
//
// A deliberate exception is written where it happens, in a script, on the
// finding's line or the line above, and is counted and returned, never hidden:
//
//   // conformance-allow <id>: <the reason>

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

const here = path.dirname(fileURLToPath(import.meta.url));
export const CHECKS_FILE = path.join(here, '..', 'checks.json');

const filesUnder = (dir, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) filesUnder(full, out);
    else out.push(full);
  }
  return out;
};
const lineAt = (text, index) => text.slice(0, index).split('\n').length;
const visit = (node, fn) => {
  if (!node || typeof node.type !== 'string') return;
  fn(node);
  for (const key of Object.keys(node)) {
    const value = node[key];
    if (Array.isArray(value)) value.forEach((child) => visit(child, fn));
    else if (value && typeof value.type === 'string') visit(value, fn);
  }
};
const baseOf = (node) =>
  node.superClass && (node.superClass.name || node.superClass.property?.name);
const methodsOf = (node) =>
  node.body.body.filter((member) => member.type === 'MethodDefinition');
const nameOf = (member) => member.key.name ?? member.key.value;

/**
 * @param {string} root The project's folder.
 * @param {object} [options]
 * @param {object} [options.rules] In place of checks.json, for tests.
 * @returns {{checks: Array, exceptions: Array, parseErrors: Array, counts: object, ok: boolean}}
 */
export const checkConformance = (root, { rules } = {}) => {
  root = path.resolve(root);
  const spec = rules || JSON.parse(fs.readFileSync(CHECKS_FILE, 'utf8'));
  const pkgFile = path.join(root, 'package.json');
  const pkg = fs.existsSync(pkgFile)
    ? JSON.parse(fs.readFileSync(pkgFile, 'utf8'))
    : {};
  const project = { ...spec.project, ...(pkg.spynejs?.conformance || {}) };
  const all = [...spec.checks, ...spec.project.checks];

  const found = Object.fromEntries(all.map(({ id }) => [id, []]));
  const exceptions = [];
  const parseErrors = [];
  const rel = (file) => path.relative(root, file).split(path.sep).join('/');

  const report = (id, file, line, detail, allows) => {
    const reason = allows && (allows.get(line) || allows.get(line - 1) || {})[id];
    const where = `${rel(file)}${line ? `:${line}` : ''}`;
    if (reason !== undefined) {
      exceptions.push({ id, where, reason: reason || 'no reason given' });
    } else {
      found[id].push(`${where}${detail ? `  ${detail}` : ''}`);
    }
  };

  const source = filesUnder(path.join(root, 'src')).filter(
    (file) => !project.skip.some((skip) => rel(file).startsWith(skip)),
  );
  const scripts = source.filter((file) => file.endsWith('.js'));
  const templates = source.filter((file) => file.endsWith('.html'));

  // ---- parse, and learn the app's classes -----------------------------------

  const parsed = [];
  const traits = new Map(); // class name -> { file, prefix, methods }
  const channelFiles = new Set();

  for (const file of scripts) {
    const raw = fs.readFileSync(file, 'utf8');
    const comments = [];
    let ast;
    try {
      ast = acorn.parse(raw, {
        ecmaVersion: 'latest',
        sourceType: 'module',
        onComment: comments,
      });
    } catch (error) {
      parseErrors.push(`${rel(file)}  ${error.message}`);
      continue;
    }

    // Comments are blanked, keeping every position, so a rule named in a
    // comment is not a finding; the exceptions they declare are kept by line.
    let code = raw;
    const allows = new Map();
    for (const comment of comments) {
      code =
        code.slice(0, comment.start) +
        raw.slice(comment.start, comment.end).replace(/[^\n]/g, ' ') +
        code.slice(comment.end);
      const match = comment.value.match(/conformance-allow\s+([\w-]+)\s*:?\s*(.*)/);
      if (match) {
        const line = lineAt(raw, comment.end);
        allows.set(line, { ...allows.get(line), [match[1]]: match[2].trim() });
      }
    }

    const classes = [];
    const imports = new Set();
    visit(ast, (node) => {
      if (node.type === 'ImportDeclaration') {
        node.specifiers.forEach((specifier) => imports.add(specifier.local.name));
      }
      if (node.type !== 'ClassDeclaration' && node.type !== 'ClassExpression') return;
      const base = baseOf(node);
      const name = node.id?.name ?? '(anonymous)';
      classes.push({ node, base, name });
      if (base === 'SpyneTrait') {
        const body = code.slice(node.start, node.end);
        const prefix = (body.match(/traitPrefix\s*=\s*['"`]([\w$]+)['"`]/) ||
          body.match(/super\s*\(\s*\w+\s*,\s*['"`]([\w$]+)['"`]/) ||
          [])[1];
        traits.set(name, { file, prefix, methods: methodsOf(node).map(nameOf) });
      }
      if (base === 'Channel' || base === 'ChannelFetch') channelFiles.add(file);
    });
    parsed.push({ file, raw, code, allows, classes, imports });
  }

  const traitMethods = new Set([...traits.values()].flatMap((trait) => trait.methods));
  // A channel's code is its own file and the files of the traits it imports.
  const channelCode = new Set(channelFiles);
  for (const { file, imports } of parsed) {
    if (!channelFiles.has(file)) continue;
    for (const name of imports) {
      if (traits.has(name)) channelCode.add(traits.get(name).file);
    }
  }

  const templateText = templates.map((file) => ({
    file,
    text: fs
      .readFileSync(file, 'utf8')
      .replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ' ')),
  }));

  // ---- the detectors ---------------------------------------------------------

  const detectors = {
    pattern(check) {
      const inScripts = check.in !== 'templates';
      const inTemplates = check.in === 'templates' || check.in === 'scripts-and-templates';
      for (const { match, finding: says } of check.patterns) {
        const pattern = new RegExp(match, 'g');
        // {match} in a finding is what was found, up to its bracket or equals.
        const finding = (hit) =>
          says.replace('{match}', hit[0].replace(/\s*[(=][\s\S]*$/, ''));
        if (inScripts) {
          for (const { file, code, allows } of parsed) {
            if (check.in === 'channel-scripts' && !channelCode.has(file)) continue;
            for (const hit of code.matchAll(pattern)) {
              report(check.id, file, lineAt(code, hit.index), finding(hit), allows);
            }
          }
        }
        if (inTemplates) {
          for (const { file, text } of templateText) {
            for (const hit of text.matchAll(pattern)) {
              report(check.id, file, lineAt(text, hit.index), finding(hit));
            }
          }
        }
      }
    },

    'viewstream-methods'(check) {
      const allow = new Set(check.allow);
      for (const { file, raw, allows, classes } of parsed) {
        for (const { node, base, name } of classes) {
          if (base !== 'ViewStream') continue;
          for (const member of methodsOf(node)) {
            if (allow.has(nameOf(member))) continue;
            report(check.id, file, lineAt(raw, member.start), `${name}.${nameOf(member)}: move it to a trait`, allows);
          }
        }
      }
    },

    'trait-prefix'(check) {
      for (const { file, raw, allows, classes } of parsed) {
        for (const { node, base, name } of classes) {
          if (base !== 'SpyneTrait') continue;
          const { prefix } = traits.get(name);
          if (!prefix) {
            report(check.id, file, lineAt(raw, node.start), `${name}: its prefix is not written as a string`, allows);
            continue;
          }
          for (const member of methodsOf(node)) {
            const method = nameOf(member);
            if (method === 'constructor' || method.startsWith(prefix)) continue;
            report(check.id, file, lineAt(raw, member.start), `${name}.${method} does not begin ${prefix}`, allows);
          }
        }
      }
    },

    'channel-transmit'(check) {
      for (const { file, raw, code, allows, classes } of parsed) {
        for (const { node, base, name } of classes) {
          if (base !== 'Channel' && base !== 'ChannelFetch') continue;
          const body = code.slice(node.start, node.end);
          const from = lineAt(raw, node.start) - 1;
          for (const hit of body.matchAll(/\.sendInfoToChannel\s*\(/g)) {
            report(check.id, file, from + lineAt(body, hit.index), `${name}: send through a null view`, allows);
          }
        }
      }
    },

    'action-listeners'(check) {
      for (const { file, raw, allows, classes } of parsed) {
        for (const { node, base, name } of classes) {
          if (base !== 'ViewStream') continue;
          const listeners = methodsOf(node).find((member) => nameOf(member) === 'addActionListeners');
          if (!listeners) continue;
          const actions = new Set();
          visit(listeners.value.body, (inner) => {
            if (inner.type !== 'ArrayExpression') return;
            const [action, method] = inner.elements;
            if (action?.type !== 'Literal' || method?.type !== 'Literal') return;
            if (typeof action.value !== 'string' || typeof method.value !== 'string') return;
            const line = lineAt(raw, inner.start);
            if (actions.has(action.value)) {
              report(check.id, file, line, `${name} listens to ${action.value} twice: the second replaces the first`, allows);
            }
            actions.add(action.value);
            if (method.value.includes('$') && !traitMethods.has(method.value)) {
              report(check.id, file, line, `${name}: no trait has ${method.value}`, allows);
            }
          });
        }
      }
    },

    'route-anchors'(check) {
      for (const { file, text } of templateText) {
        for (const hit of text.matchAll(/<a\b[^>]*>/g)) {
          const href = (hit[0].match(/\bhref\s*=\s*"([^"]*)"/) || [])[1];
          if (href === undefined || !/^\/(?!\/|assets\/)/.test(href)) continue;
          if (/data-channel\s*=\s*"ROUTE"/.test(hit[0])) continue;
          report(check.id, file, lineAt(text, hit.index), `href="${href}" without data-channel="ROUTE"`);
        }
      }
    },

    dependencies(check) {
      const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
      for (const { match } of check.patterns) {
        const pattern = new RegExp(match);
        for (const name of names) {
          if (pattern.test(name)) report(check.id, pkgFile, 0, name);
        }
      }
    },

    'style-entry'(check) {
      for (const { file, code, allows } of parsed) {
        const imports = [
          ...code.matchAll(/^\s*import\s+(?:[^'"]*\sfrom\s+)?['"]([^'"]+\.s?css)['"]/gm),
        ];
        const isEntry = rel(file) === project.styleImporter;
        imports.forEach((hit, index) => {
          if (isEntry && index === 0) return;
          report(check.id, file, lineAt(code, hit.index), `imports ${hit[1]}`, allows);
        });
      }
    },

    'src-entries'(check) {
      const srcDir = path.join(root, 'src');
      if (!fs.existsSync(srcDir)) return;
      const allow = new Set(project.srcEntries);
      for (const entry of fs.readdirSync(srcDir)) {
        if (allow.has(entry) || entry.startsWith('.')) continue;
        report(check.id, path.join(srcDir, entry), 0, 'not one of the entry files');
      }
    },
  };

  for (const check of all) {
    const detector = detectors[check.detector];
    if (!detector) throw new Error(`checks.json: no detector "${check.detector}" (${check.id})`);
    detector(check);
  }

  const checks = all.map((check) => ({
    id: check.id,
    card: check.card ?? null,
    says: check.says,
    ok: found[check.id].length === 0,
    findings: found[check.id],
  }));
  return {
    checks,
    exceptions,
    parseErrors,
    counts: { scripts: scripts.length, templates: templates.length },
    ok: parseErrors.length === 0 && checks.every((check) => check.ok),
  };
};

/** The result as the lines the command prints. */
export const formatConformance = (result) => {
  const lines = [];
  for (const check of result.checks) {
    lines.push(`${check.ok ? 'PASS' : 'FAIL'}  ${check.id} — ${check.says}`);
    check.findings.forEach((finding) => lines.push(`        ${finding}`));
    if (!check.ok && check.card) lines.push(`        read: node_modules/@spynejs/grammar/${check.card}`);
  }
  if (result.parseErrors.length) {
    lines.push('FAIL  every source file parses');
    result.parseErrors.forEach((line) => lines.push(`        ${line}`));
  }
  if (result.exceptions.length) {
    const count = result.exceptions.length;
    lines.push('', `${count} declared exception${count === 1 ? '' : 's'}:`);
    result.exceptions.forEach(({ id, where, reason }) => lines.push(`        ${where}  ${id}: ${reason}`));
  }
  const held = result.checks.filter((check) => check.ok).length;
  lines.push(
    '',
    `conformance: ${held}/${result.checks.length} rules hold across ${result.counts.scripts} scripts and ${result.counts.templates} templates`,
  );
  return lines.join('\n');
};
