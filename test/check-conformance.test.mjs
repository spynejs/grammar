// Proves each rule of checks.json fires on code that breaks it, that a
// declared exception is honored and printed, and that correct code passes.
//
//   node test/check-conformance.test.mjs

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const script = path.join(here, '..', 'bin', 'spynejs-grammar.mjs');

const run = (files) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'conformance-'));
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  const out = spawnSync(process.execPath, [script, 'check', dir], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  return { status: out.status, text: out.stdout };
};

const good = {
  'package.json': '{"dependencies":{"spyne":"1.0.0"}}',
  'src/index.js': "import './scss/app.scss';\n",
  'src/app/traits/card-traits.js':
    "import { SpyneTrait } from 'spyne';\nexport class CardTraits extends SpyneTrait {\n  constructor(context) {\n    super(context, 'card$');\n  }\n  static card$Open(e) {\n    return e.event.target.querySelector('h2');\n  }\n}\n",
  'src/app/components/card-view.js':
    "import { ViewStream } from 'spyne';\nimport { CardTraits } from 'traits/card-traits.js';\nexport class CardView extends ViewStream {\n  constructor(props = {}) {\n    props.traits = [CardTraits];\n    props.channels = ['CHANNEL_UI'];\n    super(props);\n  }\n  addActionListeners() {\n    return [['CHANNEL_UI_CLICK_EVENT', 'card$Open']];\n  }\n  broadcastEvents() {\n    return [['button', 'click']];\n  }\n  onRendered() {}\n}\n",
  'src/app/channels/channel-cards.js':
    "import { Channel } from 'spyne';\nimport { CardTraits } from 'traits/card-traits.js';\nexport class ChannelCards extends Channel {\n  constructor(name, props = {}) {\n    props.traits = [CardTraits];\n    super(name, props);\n  }\n}\n",
  'src/app/components/templates/card.tmpl.html':
    '<a href="/about" data-channel="ROUTE" data-page-id="about">{{title}}</a>\n',
};

const view = (body) =>
  `import { ViewStream } from 'spyne';\nexport class BadView extends ViewStream {\n  constructor(props = {}) {\n    super(props);\n  }\n${body}\n}\n`;
const loose = (line) => ({
  'src/app/traits/utils/loose.js': `export const loose = (e, props) => {\n  ${line}\n};\n`,
});

const cases = [
  [
    'wiring-surface-only-on-viewstream',
    { 'src/app/components/bad-view.js': view('  openCard() {}') },
  ],
  [
    'declare-broadcast-events',
    loose("e.el.addEventListener('click', () => {});"),
  ],
  ['declare-broadcast-events', loose('window.onresize = () => {};')],
  ['recognize-never-emit', loose('return { propFilters: { a: 1 } };')],
  ['recognize-never-emit', loose('e.addChannel("CHANNEL_UI");')],
  [
    'recognize-never-emit',
    {
      'src/app/components/templates/bad.tmpl.html':
        '{{#items}}<li>{{.*}}</li>{{/items}}\n',
    },
  ],
  ['compose-trait-for-capability', loose('props.traits = props.traits || [];')],
  [
    'name-trait-prefixes-by-composer',
    {
      'src/app/traits/bad-traits.js':
        "import { SpyneTrait } from 'spyne';\nexport class BadTraits extends SpyneTrait {\n  constructor(context) {\n    super(context, 'bad$');\n  }\n  static open() {}\n}\n",
    },
  ],
  [
    'bridge-channel-output-to-transmit',
    {
      'src/app/channels/channel-bad.js':
        "import { Channel } from 'spyne';\nexport class ChannelBad extends Channel {\n  onRegistered() {\n    this.sendInfoToChannel('CHANNEL_OTHER', {});\n  }\n}\n",
    },
  ],
  [
    'channel-reads-dom-from-payload',
    {
      'src/app/channels/channel-bad.js':
        "import { Channel } from 'spyne';\nexport class ChannelBad extends Channel {\n  onRegistered() {\n    return document.querySelector('main');\n  }\n}\n",
    },
  ],
  [
    'declare-action-listeners',
    {
      'src/app/components/bad-view.js': view(
        "  addActionListeners() {\n    return [['CHANNEL_UI_CLICK_EVENT', 'card$Missing']];\n  }",
      ),
    },
  ],
  [
    'declare-action-listeners',
    {
      'src/app/components/bad-view.js': view(
        "  addActionListeners() {\n    return [\n      ['CHANNEL_UI_CLICK_EVENT', 'card$Open'],\n      ['CHANNEL_UI_CLICK_EVENT', 'card$Open'],\n    ];\n  }",
      ),
    },
  ],
  ['read-route-context-from-payload', loose('return location.pathname;')],
  ['read-route-context-from-payload', loose('history.pushState = () => {};')],
  [
    'shape-data-for-logicless-template',
    {
      'src/app/components/templates/bad.tmpl.html':
        '<li {{#on}}class="on"{{/on}}>x</li>\n',
    },
  ],
  [
    'author-navigation-as-dataset-links',
    {
      'src/app/components/templates/bad.tmpl.html':
        '<a href="/about">About</a>\n',
    },
  ],
  [
    'one-application-framework',
    { 'package.json': '{"dependencies":{"spyne":"1.0.0","react":"19.0.0"}}' },
  ],
  [
    'one-style-entry',
    { 'src/app/components/extra.js': "import '../../scss/extra.scss';\n" },
  ],
  ['source-in-its-place', { 'src/feature.js': 'export const feature = 1;\n' }],
];

let failed = 0;
const say = (ok, name) => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`);
};

const clean = run(good);
say(
  clean.status === 0 && !/^FAIL/m.test(clean.text),
  'correct code passes every rule',
);

for (const [rule, files] of cases) {
  const out = run({ ...good, ...files });
  const fired = new RegExp(`^FAIL  ${rule} `, 'm').test(out.text);
  const others = (out.text.match(/^FAIL  ([\w-]+)/gm) || []).filter(
    (line) => !line.endsWith(rule),
  );
  say(
    out.status === 1 && fired && others.length === 0,
    `${rule} fires on ${Object.keys(files)[0]}${others.length ? ` (also ${others.join(', ')})` : ''}`,
  );
}

const excused = run({
  ...good,
  'src/app/traits/utils/loose.js':
    "export const loose = (el) => {\n  // conformance-allow declare-broadcast-events: paint-cycle capture, removed on dispose\n  el.addEventListener('pointermove', () => {});\n};\n",
});
say(
  excused.status === 0 &&
    /1 declared exception/.test(excused.text) &&
    /paint-cycle capture/.test(excused.text),
  'a declared exception passes, and is printed with its reason',
);

console.log(`\n${cases.length + 2 - failed}/${cases.length + 2} passed`);
process.exit(failed ? 1 : 0);
