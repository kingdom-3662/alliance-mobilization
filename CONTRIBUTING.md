# Contributing and validation

## Before changing code

1. Identify affected components, data contracts, semantic tokens, interaction states, assets, tests and documentation.
2. Read the relevant existing tests and design/methodology guidance before editing.
3. Search the repository for affected selectors, literal colors, asset paths, token aliases and expectations; update implementation and tests together.
4. For appearance changes, check actual text/background combinations including tinted indicators, hover and selection states. Keep large-text and normal-text thresholds distinct. Use both appearances and relevant viewport sizes.
5. Keep palette assertions independent and explicit in the appearance contract. Component color assertions should use `expectSemanticColor` with the intended token, not duplicated RGB literals. Preserve literal geometry and behavior assertions when meaningful.
6. Review the complete diff, parse changed source and test files, and update README, DESIGN, METHODOLOGY and AUDIT as applicable.

## Validation

- Local full browser suite: `npm test`. Performance: `npm run test:performance` (serial).
- Staged suite: `npm run test:staged`. Set `VALIDATION_CHANGED_FILES` to newline-separated repository-relative changed paths to prioritize relevant tests. Without it, the universal smoke tests run first.
- CI checks source syntax and manifests, rebuilds and validates data and share previews once, and verifies that the five browser projects cover every non-performance test/project identity exactly once. Each independent browser job downloads the verified build, installs its required browser, and runs its staged suite with `VALIDATION_PROJECT`. Enumeration verifies the targeted and remaining stages partition that project's tests. An empty remainder is valid; a targeted failure stops that project's remainder, never substitutes for successful full validation. Local `npm run test:staged` remains available for all projects.
- Retain all five browser projects, existing accessibility gates, diagnostics and the separate serial performance run on an isolated runner. The aggregate `Website validation` check fails unless build, all browser jobs and performance succeed; skipped or cancelled jobs cannot satisfy it. Upload accessibility, screenshots and Playwright diagnostics per project. No automatic retries for failed assertions. Superseded runs are cancelled.
- Caches accelerate dependency/browser downloads, not test results. A cache miss must still perform the complete installation.
- On failure, identify the exact rule/assertion and cause; fix the defect or demonstrably stale expectation. Never weaken a quality gate merely to pass. Retain the failed evidence in AUDIT and record the successful rerun and merge as separate facts.
- Merge only after all required gates pass for the exact proposed revision. Verify production deployment and manual review separately; do not infer them from CI.

## Follow-up

Measure first-pass success, preflight failure latency and successful end-to-end duration over comparable runs; don't claim savings before observing them. Compare the parallel workflow's wall-clock duration, total runner minutes, complete test/project identities, artifact integrity and performance isolation against the preceding workflow. Evaluate a committed npm lockfile, finer sharding, worker counts and documentation-only fast paths separately; do not skip production tests without an explicit conservative gate.

## Analytical parity

Every PR must preserve the target commit's existing analytical fingerprints when both implementations are evaluated with identical regenerated `data.js`. The preflight first runs the proposed analytical validator, then runs the target commit's validator against both implementations in separate temporary directories. This permits legitimate workbook updates while detecting changes to established calculations. No historical data-dependent digest is hardcoded. Missing or duplicate fingerprint outputs and comparison mismatches fail validation. Changes to the validator in the PR do not replace the target contract for this comparison. The check is not an adversarial security sandbox; keep normal code review and read-only workflow permissions. A manually dispatched workflow has no PR target and runs only the ordinary analytical validation and parity-gate self-test. Local verification: regenerate data, run `node tests/validate-analytical-parity.cjs`, then `node tests/check-analytical-parity.cjs <full-base-commit-sha>`. Intentional methodology changes require prior agreement and an explicit parity-contract migration rather than bypassing the gate.

## Duplicate-only stylesheet consolidation

Use branch names beginning `refactor/css-parity-` for strictly duplicate-only CSS consolidation. The PR validation matrix will require the opt-in CSS parity suite with the exact base SHA. It verifies the ordered browser-parsed stylesheet, permitting only earlier identical style rules to disappear when a later identical copy remains in the same CSSOM-normalized media chain (including root scope), preserving media group boundaries and opaque non-media at-rules; it also compares computed properties and bounding rectangles in representative route/theme states. Use fresh matched documents with normal stylesheet loading and equivalent interaction state, including open/closed native disclosures; do not compare live stylesheet replacements because browser-native hidden layout caches can differ. Activate each document before interactions, park the pointer at an identical noninteractive viewport position, blur focus and assert neutral hover state before comparing. Do not mix intentional style changes, different media conditions, group removal or reordering into this contract. Structural proof self-tests must reject these cases. For local validation, set `CSS_PARITY_BASE_SHA` to the full target commit SHA and run `npx playwright test css-parity.spec.js`. Other PRs retain the existing full validation matrix; no current gates are relaxed.

Shared chart presentation is initialized once through `initializeChartUI(app)` in `app.js`; keep tooltip state and resize/scroll-hint observers within `chart-ui.js`. Page controllers own DOM replacement and when they rebind the shared observers. When changing a redraw path, preserve tooltip dismissal, focus and scroll behaviour and verify the replacement chart's normalized geometry. New runtime assets must be versioned in HTML, included in deployment triggers and packaging, syntax preflight and runtime resource evidence.

The Events workspace owns its overview/detail renderers and independent per-event listing/distribution state in `events.js`. Keep shared pagination, generic table controls and route orchestration in `app.js`; event-specific code may resolve shared helpers at call time, not during module initialization. Preserve state isolation between events and overview when adding controls, with navigation regression coverage.

The Players workspace owns directory and profile presentation, directory filter/sort state, and independent per-player assessment periods in `players.js`. Shared assessment caches/adapters, classification and radar labels, generic pagination and route orchestration remain in `app.js`. Preserve existing inline control handlers and comparison deep links, and verify independent assessment-period settings when navigating between player profiles. Initialize data-dependent lookups from the already-loaded workbook data, not an uninitialized application-controller binding.
