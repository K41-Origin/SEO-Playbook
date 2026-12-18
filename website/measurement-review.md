# Measurement integration review

The SSG browser adapter is integrated in opt-in candidate builds. Default production builds remain free of Google loaders and measurement assets. The provider-test transport uses GTM only, with O4_CANDIDATE=1, O4_PROVIDER_TEST=1 and O4_TEST_CONTAINER_ID identifying a separately authorized test container. The production container GTM-WGLH96J6 is rejected by this mode. The production GA4 destination G-WQZDC3Y7QN must not be connected to the test container; verify the published test configuration before use. Production deployment explicitly sets O4_PRODUCTION=1 following owner authorization. The production container is loaded only after visitor opt-in. Default local builds remain disabled. Provider configuration and actual payload acceptance remain outstanding; do not interpret installation as privacy acceptance.

## Configuration reconciliation

Owner-supplied version 1 export (2026-12-13) shows six enabled automatic event settings, enabled automatic user-provided data detection (email, phone and address), and additional consent status NOT_SET. Published status and actual collection are not established. Disable unapproved automatic events and user-provided data collection before activation. Verify GA4 enhanced measurement, advertising features and consent behavior independently.

The adapter queues default denied consent, grants analytics only after explicit opt-in, loads a single GTM script, and pushes validated event objects with sanitized page location and empty referrer. GTM must map only approved events and parameters to the isolated destination; disable automatic page views and duplicate dispatch. Data layer objects are not proof of actual provider payload. Withdrawal suppresses adapter events but does not establish cessation of all provider requests or cookie removal.

Before activation: verify published container and dedicated stream, actual network payload including automatic provider events, denied and withdrawn behavior, privacy disclosure, consent persistence and shared-origin cookie scope. Compare active transport against baseline on the same runner and corpus. Verify production DebugView and reporting only after authorized activation. Local CI is not provider acceptance.

## Automatic initialization candidate

Owner requests automatic production tag loading without an opt-in button. Candidate initializes GTM with all storage and advertising consent denied, adds a visible disclosure, and dispatches approved custom events to the data layer automatically while Google storage consent remains denied. Limited cookieless signals may occur; no claim of full analytics or legal compliance. Test and local modes retain their explicit opt-in. Do not publish or run CI until the consolidated remediation is ready.

Owner directs scoped implementation integration and defers provider administration, actual delivery validation and active comparative performance to Maintenance & Operations. Data layer dispatch is not proof of GA4 collection. No full analytics acceptance or legal compliance claim. Published configuration remains unverified and may emit unapproved automatic events. CI remains deferred until owner directs consolidated validation.

## Basic consent candidate (2026-12-18)
Owner supersedes automatic initialization with global opt-in. Production tags load only after accepted preference; reject and no choice block loading. Project-specific local storage preference expires after 180 days. Withdrawal disables adapter, updates consent and reloads when persistence succeeds; only project-path cookie deletion attempted. Provider cookie scope, retention, published export and actual network behavior remain acceptance blockers. Privacy page remains noindex pending factual and technical acceptance. No CI or deployment.
