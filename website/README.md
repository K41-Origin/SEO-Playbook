# Static publishing engine

Node.js 22; run npm ci, then npx playwright install chromium (with OS dependencies where required). Run npm run build from website/. Default origin and base target GitHub Pages project hosting. Set ORIGIN and BASE for portable builds. Generated dist is not source; inventory and evidence stay outside dist.

The existing public Markdown is canonical. The generator discovers the current published domains 01–16; domain 17 requires explicit publication review. Candidate routes are not a final migration contract. Metadata entries are keyed by stable public resource IDs. Every knowledge resource requires a nonblank reviewed description; no preview exemption remains. Deployment uses the existing manually dispatched workflow after release acceptance.

Modules: inventory (identity/routes/source hash), content (AST rendering), template (semantic page shell), build (artifact orchestration), validator (graph/HTML/browser checks). No private inputs. Search and structured data are implemented in the public engine. See noted.md for hosting migration.

Validation: set ORIGIN and BASE, run npm run build, then node validate.mjs custom pages after installing Chromium. Review validation.json and source-evidence.json. Automated checks are not comprehensive accessibility or content fidelity certification.

Sitemap generation uses a deterministic UTF-8 XML serializer and exact inventory validation. Production delivery checks HTTP status, XML media type and parsed URL set. Modification dates are omitted until reliable substantive-change provenance exists; do not use build timestamps.

### Sitemap lifecycle
The stable sitemap.xml index references a core partition (root and domain hubs) and one topic partition per domain. Only eligible canonical inventory records are emitted. The public sitemap-lastmod.json registry preserves resource-ID keyed date, fingerprint, commit and reason records with explicit candidate or certified reviewStatus; only certified records with complete review evidence and matching history heads may emit lastmod. Never infer dates from build time. Review meaningful changes and update the registry with evidence; all 173 historical records remain candidates until substantive certification. Build evidence reports partition counts, hashes and date coverage for search observability. No private build inputs.

History assessment enumerates source-path commit candidates for every resource (including renames where Git detects them). These are not certified substantive dates. Review actual changes before certifying a registry record; the build checks commit/date membership, identity and fingerprint. Source fingerprints exclude deployment origin and rendered template changes; Markdown edits may conservatively invalidate a date. Full Git history is required for release and CI. Origin robots observations are recorded without changing shared-origin policy.

Certification requires a nonempty public-safe evidence reference, current sourceHead and metadataHead (null only if no metadata history), substantive materiality, and explicit laterChangesReviewed and effectiveMetadataReviewed attestations. The gate validates attestations and history bindings, not human semantic judgment. Candidates and stale records omit lastmod; invalid certification fails the build. No content or metadata rewrite is required. Index lastmod remains omitted.

### Social previews
Knowledge pages reuse the existing public title, description, canonical identity and stable resource ID for Open Graph and X/Twitter-compatible metadata. A neutral, text-only 1200×630 PNG per resource is generated locally using the existing Chromium toolchain, without fetching remote assets or modifying the knowledge body. The same card path works in portable builds; absolute metadata URLs follow ORIGIN and BASE. Utility pages omit social metadata. No account handles, author, publisher organization, logo, favicon, or dates are inferred. Card rendering and file validation are build-time only; images are not loaded by the normal page body. Actual platform preview behavior requires separate post-release verification. The existing release workflow remains manual.
