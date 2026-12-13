# Release readiness

Release checklist for the maintained Custom SSG. A source merge is not deployment approval.

## Candidate resource contract

Retain the existing descriptive lowercase hyphenated domain/topic paths, omit source numbering in routes, use trailing slashes, preserve the GitHub Pages project base, and keep source paths distinct from route identity. Existing stable identities and route regression gates govern changes; no migration or redirect claims.

## Acceptance

- Source: preserve canonical Markdown, reconcile the published inventory, exclude unpublished resources.
- Build: reviewed committed lockfile and npm ci; dependency audit; no private inputs; repeat semantic validation.
- Output: native HTML, structural links, accurate editorial descriptions, schema validation, search utility excluded from sitemap, responsive and accessible content, measured initial transfer and search-index cost.
- Delivery: verify actual HTTPS, HTTP status, canonical and sitemap after authorized deployment.
- Observability: collect actual search evidence after launch.

Every knowledge resource requires a nonblank description; the temporary exemption mechanism is retired. No editorial approval is inferred from generation. Full automated browser coverage is not manual accessibility conformance. Candidate dependency overrides require compatibility and audit evidence before acceptance. Do not deploy until applicable gates and owner decisions are complete.
