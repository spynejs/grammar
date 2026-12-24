# Changelog

All notable changes to the SpyneJS Generative Grammar package (`@spynejs/grammar`). Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning policy: **minor is a corpus round or a package capability, patch is package-owned corrections.** Every release records the knowledge-stack round it renders (`generatedFrom` in `manifest.json`).

## [Unreleased]

## [0.6.0] — 2026-12-24

- Rendered from knowledge-stack round v50-r14 (hash-pinned in `manifest.json`)
- Added: the card `channel-reads-dom-from-payload` — the rule that shipped cardless in 0.5.0 now has its card, `checks.json` names it, and it joins the ambient rules
- Content round v50-r14: one caveat on each of seven cards (a bare root-level CMS token, replay on request-emitting channels, read-before-hide measurement, keyboard-mode focus, CMS live links, the pageItem-tier replacement form, the fullscreen null-view specimen), and the ambient rules in AGENTS.md now point at their card files
- Framework compatibility: spynejs >=0.25

## [0.5.0] — 2026-12-23

- Rendered from knowledge-stack round v50-r13 (hash-pinned in `manifest.json`)
- Added: the conformance check — `spynejs-grammar check [folder] [--json]`, rules as data in `checks.json` (each rule naming its card), importable as `@spynejs/grammar/check`; `acorn` is the one dependency; a declared exception (`// conformance-allow <rule>: <reason>`) is honored and printed
- Content round v50-r13: one caveat on each of the ten checked cards, naming the check that covers it
- Framework compatibility: spynejs >=0.25

## [0.4.0] — 2026-11-22

- Rendered from knowledge-stack round v50-r12 (hash-pinned in `manifest.json`)
- Content round — 2 caveats on 1 card, author-navigation-as-dataset-links (application-shell audit 2026-11-22 §1/§2: a bare in-app anchor reloads the app
- `author-navigation-as-dataset-links`: +2 caveats
- Framework compatibility: spynejs >=0.25

## [0.3.1] — 2026-09-10

- Rendered from knowledge-stack round v50-r11 (hash-pinned in `manifest.json`)
- exports: the ./kb/* alias added in 0.3.0 is removed — @spynejs/kb is deprecated on npm and the old subpath had no consumers; import @spynejs/grammar/grammar/*
- Content unchanged: same v50-r11 render
- Framework compatibility: spynejs >=0.25

## [0.3.0] — 2026-09-10

- Rendered from knowledge-stack round v50-r11 (hash-pinned in `manifest.json`)
- BREAKING (structure only): payload directory renamed kb/ → grammar/ (ruled 2026-09-10). manifest.json → entry and files[] paths follow; consumers that locate files through the manifest need no change. package.json exports keeps ./kb/* as an alias of ./grammar/* for one transition window
- Content unchanged: same v50-r11 render as 0.2.x
- Framework compatibility: spynejs >=0.25

## [0.2.1] — 2026-09-10

- Rendered from knowledge-stack round v50-r11 (hash-pinned in `manifest.json`)
- Package wording: agents are pointed at the SpyneJS Grammar by its ratified name (the Grammar / the SpyneJS Grammar / Generative Grammar) — AGENTS.md package section, README, manifest envelope description
- Content unchanged: same v50-r11 render as 0.2.0
- Framework compatibility: spynejs >=0.25

## [0.2.0] — 2026-09-10

- Rendered from knowledge-stack round v50-r11 (hash-pinned in `manifest.json`)
- Content round — 8 caveats across 6 cards (deck 2026-08-30 §1/§2/§5, crm-tracker 2026-09-02 §1/§2/§3, packaging 2026-08-11 §1a, data-is-custom-event rule per spyne 0.26.7)
- `skip-replayed-birth-event`: +1 caveat
- `safeclone-for-proxified-data`: +2 caveats
- `declare-action-listeners`: +1 caveat
- `declare-broadcast-events`: +1 caveat
- `author-template-bound-surface`: +1 caveat
- `register-channel-action-vocabulary`: +2 caveats
- Framework compatibility: spynejs >=0.25

## [0.1.0] — 2026-08-11

Initial release.

- Rendered from knowledge-stack round v50-r10 (hash-pinned in `manifest.json`)
- 91 operation cards, 32 feature records, mental model, task-routing trees
- Framework compatibility: spynejs >=0.25
