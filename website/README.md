# Static publishing engine

Node.js 22; run npm install for the initial lock bootstrap, then npm ci once the reviewed lock is committed. Run npm run build from website/. Default origin and base target GitHub Pages project hosting. Set ORIGIN and BASE for portable builds. Generated dist is not source; inventory and evidence stay outside dist.

The existing public Markdown is canonical. The generator discovers the current published domains 01–16; domain 17 requires explicit publication review. Candidate routes are not a final migration contract. Metadata entries keyed by public source path require editorial approval; preview fallback excerpts are not approved descriptions. RELEASE=1 rejects missing approved descriptions. No deployment workflow is enabled until release gates and remaining design decisions are approved.

Modules: inventory (identity/routes/source hash), content (AST rendering), template (semantic page shell), build (artifact orchestration), validator (graph/HTML/browser checks). No private inputs. Search and structured data remain separate implementation decisions. See noted.md for hosting migration.

Validation: set ORIGIN and BASE, run npm run build, then node validate.mjs custom pages after installing Chromium. Review validation.json and source-evidence.json. Automated checks are not comprehensive accessibility or content fidelity certification.
