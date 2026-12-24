### recognize-never-emit
`op:recognize-never-emit` · core · FORM

The legacy-alias registry: forms a generating agent must RECOGNIZE when reading existing SpyneJS code and must NEVER EMIT. sendCachedPayload → replay (SCRUB ON SIGHT: never document, never emit — remove from any repo it appears in; ruled out of the public reference entirely). addChannel() → props.channels arrays (older, undocumented). ViewStream.getChannel (raw subject access) → unsanctioned; no replacement — restructure. el$.toggle → toggleClass (thin alias). {{.*}} → {{.}} (interchangeable; canonical wins). String-form props.channels / props.traits → always arrays. propFilters wrapper → bare payload keys on the filter (deprecated early API for payload-tier specs). Unmarked patterns in older source are history, not sanction.

**Prior override:** An agent's strongest instinct is to imitate neighboring code. This registry is the standing correction: these seven forms work, appear in real code, and are never the emitted answer.

**Example:** _none by design — this op is the banned-forms registry; a worked example would plant those forms as precedent._

**Checked by:** `spynejs-grammar check`, rule `recognize-never-emit`. A project's `npm test` fails where this rule is broken; a deliberate exception is declared in a comment, `// conformance-allow recognize-never-emit: <the reason>`.
