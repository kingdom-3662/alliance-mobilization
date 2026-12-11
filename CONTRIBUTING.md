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
- CI checks source syntax and manifests, rebuilds and validates data and share previews, installs pinned test dependencies, then runs the staged suite. Test/project identity enumeration proves the two stages partition every non-performance test exactly once. Targeted failure stops the expensive remainder; a successful preflight never replaces the full suite.
- Retain all five browser projects, existing accessibility gates, diagnostics and the separate serial performance run. No automatic retries for failed assertions. Superseded runs are cancelled.
- Caches accelerate dependency/browser downloads, not test results. A cache miss must still perform the complete installation.
- On failure, identify the exact rule/assertion and cause; fix the defect or demonstrably stale expectation. Never weaken a quality gate merely to pass. Retain the failed evidence in AUDIT and record the successful rerun and merge as separate facts.
- Merge only after all required gates pass for the exact proposed revision. Verify production deployment and manual review separately; do not infer them from CI.

## Follow-up

Measure first-pass success, preflight failure latency and successful end-to-end duration over comparable runs; don't claim savings before observing them. Evaluate a committed npm lockfile and dependency installation via npm ci, browser-job sharding, and increased worker counts only after establishing reproducible baseline and verifying artifact integrity and performance isolation.
