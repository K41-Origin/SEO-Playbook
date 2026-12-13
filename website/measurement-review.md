# Measurement integration review

The SSG browser adapter is integrated in opt-in candidate builds. Default production builds remain free of Google loaders and measurement assets. The provider-test transport uses GTM only, with O4_CANDIDATE=1, O4_PROVIDER_TEST=1 and O4_TEST_CONTAINER_ID identifying a separately authorized test container. The production container GTM-WGLH96J6 is rejected by this mode. The production GA4 destination G-WQZDC3Y7QN must not be connected to the test container; verify the published test configuration before use. No production activation mode is implemented.

## Configuration reconciliation

Owner-supplied version 1 export (2026-12-13) shows six enabled automatic event settings, enabled automatic user-provided data detection (email, phone and address), and additional consent status NOT_SET. Published status and actual collection are not established. Disable unapproved automatic events and user-provided data collection before activation. Verify GA4 enhanced measurement, advertising features and consent behavior independently.

The adapter queues default denied consent, grants analytics only after explicit opt-in, loads a single GTM script, and pushes validated event objects with sanitized page location and empty referrer. GTM must map only approved events and parameters to the isolated destination; disable automatic page views and duplicate dispatch. Data layer objects are not proof of actual provider payload. Withdrawal suppresses adapter events but does not establish cessation of all provider requests or cookie removal.

Before activation: verify published container and dedicated stream, actual network payload including automatic provider events, denied and withdrawn behavior, privacy disclosure, consent persistence and shared-origin cookie scope. Compare active transport against baseline on the same runner and corpus. Verify production DebugView and reporting only after authorized activation. Local CI is not provider acceptance.
