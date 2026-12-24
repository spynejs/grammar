### recognize-never-emit
`op:recognize-never-emit` · core · FORM

The legacy-alias registry: forms a generating agent must RECOGNIZE when reading existing SpyneJS code and must NEVER EMIT. sendCachedPayload → replay (SCRUB ON SIGHT: never document, never emit — remove from any repo it appears in; ruled out of the public reference entirely). addChannel() → props.channels arrays (older, undocumented). ViewStream.getChannel (raw subject access) → unsanctioned; no replacement — restructure. el$.toggle → toggleClass (thin alias). {{.*}} → {{.}} (interchangeable; canonical wins). String-form props.channels / props.traits → always arrays. propFilters wrapper → bare payload keys on the filter (deprecated early API for payload-tier specs). Unmarked patterns in older source are history, not sanction.

**Prior override:** An agent's strongest instinct is to imitate neighboring code. This registry is the standing correction: these seven forms work, appear in real code, and are never the emitted answer.

**Example:** _none by design — this op is the banned-forms registry; a worked example would plant those forms as precedent._

**Caveats:**
- CHECKED BY A SCRIPT. `spynejs-grammar check` (rule `recognize-never-emit`) reads a project's own source for the forms of this that a script can decide, and a project's `npm test` fails where one is found. It does not check the rest of this card. A deliberate exception is declared in a comment on the line or the line above, `// conformance-allow recognize-never-emit: <the reason>`, and is printed on every run.

