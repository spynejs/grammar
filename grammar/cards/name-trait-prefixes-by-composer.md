### name-trait-prefixes-by-composer
`op:name-trait-prefixes-by-composer` · standard · FORM

A trait's prefix carries its COMPOSER'S identity: which class family it composes into and which host specifically — channelServerReconcile$ (a channel's trait), not reconcile$; channelServerTests$, not serverTests$. File names follow (channel-server-optimistic-reconcile-traits.js). Prefixes are API surface — every method name carries them — so the prefix is where a method self-locates.

**Prior override:** Naive prefixes name the CONCERN only (reconcile$, serverTests$): correct-looking, and a bare concern-prefix in a stack trace, search result, or generated citation requires forensics to place. The composer-qualified prefix answers 'whose method is this, channel or view, which host' at first glance.

**Example** _(from canonical-app)_:
```js
export class ChannelMenuDrawerTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelMenuDrawer$';
    super(context, traitPrefix);
  }
}
// the prefix carries the composer — channel + which host — so every method
// self-locates in a stack trace, search hit, or citation
```
**Refs:** ref:SpyneTrait.constructor, 01:the-dom-is-meaningful-structure

**Caveats:**
- CHECKED BY A SCRIPT. `spynejs-grammar check` (rule `name-trait-prefixes-by-composer`) reads a project's own source for the forms of this that a script can decide, and a project's `npm test` fails where one is found. It does not check the rest of this card. A deliberate exception is declared in a comment on the line or the line above, `// conformance-allow name-trait-prefixes-by-composer: <the reason>`, and is printed on every run.

