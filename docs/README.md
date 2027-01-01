# Directory Maps — documentation

Directory Maps is a multi-tenant SaaS for building **Google Maps–based location directories**: clients manage maps and listings in a portal, visitors use embeddable public maps with search, groups, and contact forms.

**Stack:** Vite + React (BrowserRouter, clean paths) · Supabase (Auth, Postgres, Edge Functions) · Google Maps / Geocoding / Sheets · Resend · Stripe (partial)

---

## Discover benchmark design decisions

[Discover Benchmarks — Functional Specification and Technical Architecture v1.0](./DISCOVER_BENCHMARKS.md) is the implementation planning baseline. It covers customer workspaces, local organisation copies, editions, research budgets, evidence, review and private reports. Authentication changes and paid participation are deferred.

- [Benchmark technical design](DISCOVER_BENCHMARKS_DESIGN.md)
- [Benchmark delivery backlog](DISCOVER_BENCHMARKS_BACKLOG.md)

## Documentation index

| Document | Audience | Contents |
|----------|----------|----------|
| [**PR_COMPLIANCE.md**](./PR_COMPLIANCE.md) | Contributors and agents | PR evidence, automated checks and branch protection status |
| [**FEATURES.md**](./FEATURES.md) | Product, engineering, beta planning | Full feature inventory across app, API, and integrations |
| [**FRONTEND_ARCHITECTURE.md**](./FRONTEND_ARCHITECTURE.md) | Engineering | App shell, routing, state management, styling, `src/` layout reference |
| [**DIRECTORIES.md**](./DIRECTORIES.md) | Product, engineering | Draft spec: Directories feature — epics, user stories, data model, existing-patterns audit |
| [**DIRECTORY_PUBLISHING_V2.md**](./DIRECTORY_PUBLISHING_V2.md) | Product, engineering, QA | Proposed publishing upgrade with epics, user stories, acceptance criteria and rollout gates |
| [**USER_GUIDE.md**](./USER_GUIDE.md) | Client users | Sign-up, maps, data import, publish, embed, team |
| [**BETA_READINESS.md**](./BETA_READINESS.md) | Launch team | Pre-launch checklist and known gaps |
| [**INTEGRATION_ARCHITECTURE.md**](./INTEGRATION_ARCHITECTURE.md) | Ops / security | System integrations, dependencies, vault secrets inventory |
| [**DEPLOY.md**](./DEPLOY.md) | Ops | Vercel deploy, env vars, custom domain |
| [**ENVIRONMENTS_SETUP.md**](./ENVIRONMENTS_SETUP.md) | Ops | Test + production Supabase/Vercel |
| [**DATABASE_MIGRATIONS.md**](./DATABASE_MIGRATIONS.md) | Engineering / Ops | Migration policy, rollback, dry-run, integrity checks |
| [**DEPLOYMENTS.md**](./DEPLOYMENTS.md) | Everyone | Plain-English record of every deployment — what changed and why |
| [**GOOGLE_SHEETS_SYNC.md**](./GOOGLE_SHEETS_SYNC.md) | Ops / support | Google OAuth, sheet sync, cron |
| [**MAP_ENGAGEMENT.md**](./MAP_ENGAGEMENT.md) | Engineering / analytics | Map + directory event schema, RLS, querying |
| [**RESEND_EMAIL.md**](./RESEND_EMAIL.md) | Ops | Contact form + custom client domains |
| [**CONTACTS_TABLE.md**](./CONTACTS_TABLE.md) | Ops | Manual `contacts` table setup if needed |
| [**MARKDOWN/Layercake_Maps_Terms_and_Conditions.md**](./MARKDOWN/Layercake_Maps_Terms_and_Conditions.md) | Legal | Terms source for `/terms` |

**Scripts:** [`scripts/test-geocode.md`](../scripts/test-geocode.md) — geocode edge function testing.

**Agents:** [`AGENTS.md`](../AGENTS.md) · [`CLAUDE.md`](../CLAUDE.md) · [`GROK.md`](../GROK.md) · [`.cursor/rules/user-guide-documentation.mdc`](../.cursor/rules/user-guide-documentation.mdc) — keep `USER_GUIDE.md` updated when changing features.

---

## Quick links (routes)

| Area | Hash route | Gate |
|------|------------|------|
| Marketing home | `/` | Public |
| Pricing | `/pricing` | Public |
| Sign up / login | `/signup`, `/login` | Public |
| Client portal | `/client/*` | Authenticated + verified email |
| Public embed | `/embed?map=<id>` | Published map only |
| Admin console | `/admin/*` | `profiles.role = admin` |

---

## Repository layout

| Path | Role |
|------|------|
| `src/pages/` | Route pages (public, client, admin) |
| `src/components/` | Shared UI (`DirectoryMap`, `PublishedMapView`, gates) |
| `src/lib/` | Auth, Supabase helpers, engagement, publication |
| `supabase/migrations/` | Postgres schema, RLS, RPCs |
| `supabase/functions/` | Edge functions (geocode, Google, Stripe, email) |
| `docs/` | Documentation (this folder) |

For environment variables, see [`.env.example`](../.env.example). For **secrets vault planning**, see [**INTEGRATION_ARCHITECTURE.md**](./INTEGRATION_ARCHITECTURE.md) §7.
