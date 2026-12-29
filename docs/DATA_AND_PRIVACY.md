# Data & Privacy — Third-Party Systems

This document describes every external system that Layercake Maps sends data to, what personal data is involved, where it is processed, and what agreements govern it. It is written for the legal/compliance team to keep the **privacy policy** and any **DPAs** with clients accurate and up to date.

**Keep this document current** whenever an integration is added, changed, or removed.

**Audience:** Privacy officer, legal counsel, client DPO enquiries.  
**Technical detail:** [INTEGRATION_ARCHITECTURE.md](./INTEGRATION_ARCHITECTURE.md)

## Platform entitlement administration

The staff usage panel requests only the number of pending invitations per customer from Supabase. The count function returns no email addresses or invitation records.

The admin comparison uses the existing Supabase project. Customer names and usage counts appear in the impact preview for authorised staff. Plan default events include actor identifiers, the plan and feature keys, previous and new values and an affected count. They exclude the list of customer names. No new provider or retention rule is introduced.

## Directory font previews

Look & feel loads brand and site font previews from Google Fonts. The browser requests catalogue family names and weights from Google and downloads the font files. Google receives normal connection information such as the IP address and browser details. The stylesheet request suppresses the referrer. No directory name, palette labels, logo URLs or sample content are included in the request. Logo variants use the existing public directory media storage.

## Research library uploads

Single Markdown files, filenames, resource metadata, uploader account IDs and timestamps are held privately in Supabase for the owning customer. Authorised workspace authors and managers can read prior uploads, including archived resources. Archive retains all versions. Keep credentials, personal records and private research results out of instructions. Upload and download do not send files to research providers or public publishing. Events use identifiers, version numbers, resource types and error codes only.

## Benchmark configuration

A duplicate stays inside the same customer. Copying organisations creates independent local records including website, location, classification and source references. Research history, personal access grants and report contents stay with the source. Archiving retains data and authorised historical access. Managers can revoke access while archived. Configuration changes do not call a research provider or send new data to third parties. Admin events record identifiers, copy scope and counts, excluding purpose, research content and contact details.

## Benchmark research, review and delivery (Phases 3–5 staging)

Managers check a confirmed Supabase Auth email and account ID, record a short verification reference and grant a single version until expiry. Avoid identity documents or sensitive details in that reference. Restricted tables retain the account ID, issuer, grant dates, individual report, decisions and access events. The email is matched at grant time. The authenticated portal returns the approved summary and recommendations only. Downloads are generated locally as text from a fresh, private no-store response. Revocation and archiving prevent further retrieval. They cannot recall local files. Evidence expiry and deletion periods await D2. Use synthetic data in staging.

The worker can retain public text excerpts of up to 600 characters, source titles, URLs, timestamps and text hashes where available. Provider citations may lack excerpts. Review adds no external recipient. Assigned customer users inspect individual results for a recorded purpose. Supabase stores assignments, access events, source classifications, decision history, private calculation inputs, aggregate versions and approvals. Keep excerpts, scores and reviewer explanations out of operational analytics and static publishing. Individual data is restricted to service delivery and cannot be reused commercially.

Following explicit run approval, selected customer-connected OpenAI, Google Gemini or Anthropic models receive the question, skill instructions, evidence criteria, output schema, mapped organisation fields and selected preceding outputs. Public pages can contain personal information. When enabled, a bounded text extract goes to the selected provider. Hosted search uses Anthropic and can transmit queries to its search service. Public HTTPS websites see the worker's network address, user agent and requested path. Requests omit cookies and credentials and reject redirects.

Edition snapshots, results, source links, capture times, provider usage, charge references and actor IDs remain in restricted Supabase records. Operational event metadata excludes research text, credentials and receipts. Verify customer processing terms, search subprocessors, retention and approval roles before live use. Use synthetic data for staging exercises.


---

## People whose data this document covers

| Person | Who they are | How they interact |
|--------|--------------|-------------------|
| **Platform user** | A client organisation's staff member — owner, manager, or member | Logs in to the client portal to manage maps and listings |
| **Map visitor** | A member of the public viewing an embedded directory map | Browses the map; may submit a contact form |
| **Listing subject** | A business or individual whose details appear in a directory listing | Does not interact with the platform directly |
| **Platform admin** | Layercake Maps internal staff | Accesses the admin area |
| **Claim applicant / claim user** | An individual representing a listing subject's organisation, claiming and managing that one listing (Claimed Directory Listings epic) | Submits a work email to verify control of a listing, then authenticates via magic link at `/claim/login` — a separate auth surface from platform-user accounts, scoped to one directory item, never the wider platform |

---

## 1. Supabase

**Role:** Primary database, authentication, and serverless compute.

**What it is:** Supabase is a managed Postgres database platform. It handles all user accounts (auth) and stores all application data.

### Data stored

| Category | Examples | Who it belongs to |
|----------|----------|-------------------|
| Account credentials | Email address, bcrypt password hash | Platform users |
| Profile & contact records | Name, email, organisation, role, permissions | Platform users |
| Listing content | Business name, address, phone, email, website, notes | Listing subjects |
| Custom filter values | Client-defined tags/attributes attached to a listing (e.g. sector, languages) — content is chosen by the client | Listing subjects |
| Map contact form submissions | Visitor name, email, phone, message, timestamp | Map visitors |
| Map engagement events | Event type (pin click, search, message sent), approximate timestamp — **no IP address stored** | Map visitors (pseudonymous) |
| Map engagement search queries | Search text typed by visitor | Map visitors |
| Directory engagement events | Event type (page view, search, filter, listing CTA), path, listing id/name, session id — **no IP address stored** | Directory visitors (pseudonymous) |
| Directory engagement search queries | Search text typed by visitor on a published directory | Directory visitors |
| Google OAuth tokens | Refresh token for a connected Google Sheet (encrypted at rest by Supabase) | Platform users |
| Team invitations | Invitee email, invite status, expiry | Platform users |
| Admin audit events | User action type, metadata — no sensitive payloads | Platform users / admins |
| Claim verification & ownership data | Claimant email and (optional) name, derived listing domain, verification method (domain match or admin override + note), claim status history, claim user roles (owner/editor) and ownership-transfer history — no payment data (payment is deferred to a separate follow-up epic; today only a payment *status* string is recorded, no card/billing data) | Claim applicants / claimed-listing users |

### Processing location

Supabase projects are hosted on **AWS**. The region is chosen at project creation. Current environments:

| Environment | Region |
|-------------|--------|
| Staging | *[Record actual region — e.g. eu-west-1]* |
| Production | *[Record actual region — e.g. eu-west-2]* |

> **Action item:** Confirm and record your Supabase project region here. If EU data residency is required, ensure the project is in an AWS EU region.

### Legal basis & agreements

- Supabase is a **data processor** on behalf of Layercake Maps.
- When a directory custom domain becomes active, an Edge Function calls the Supabase Management API to add `https://<that-hostname>/login` to that project's Auth redirect allow list, and removes it when the domain is removed. The call sends the hostname only (no personal data). It uses the `MANAGEMENT_API_TOKEN` secret, an account access token that stays in the Edge Function environment. Edge Function secrets cannot use a `SUPABASE_` name. This is the same Supabase processor, not a new one.
- Supabase provides a **Data Processing Agreement (DPA)** at [supabase.com/legal/dpa](https://supabase.com/legal/dpa).
- Supabase is **SOC 2 Type II** certified.
- Data in transit: TLS. Data at rest: AES-256 encryption.

---

## 2. Resend

**Role:** Transactional email delivery.

**What it is:** Resend is an email API service used to send three types of email from the platform. Layercake Maps registers sending domains in Resend's **EU (Ireland) region**, meaning email relay infrastructure for both the platform default domain and client custom domains is hosted in the EU.

### Emails sent and data involved

| Email type | Trigger | Personal data in the email |
|------------|---------|---------------------------|
| **Manual claim request** | A visitor submits the claim dialog on an entry page of a directory set to manual claims | Requester name, requester email and optional message. Emailed via Resend to the directory's configured claims mailbox (or the test recipient while test mode is on), with the requester as Reply-To, and stored in `claim_requests` (Supabase), alongside a `claims` row (status `claim_started`, shown as Awaiting review) that an admin approves or revokes. No new third party. |
| **Claim sign-in link and invitation** | A claim user asks for a sign-in link on `/claim/login`, or an admin, listing owner or editor sends an invitation | Recipient email address, listing and directory name, and a one-time sign-in link. Sent via Resend (replacing Supabase Auth's generic email for claim users) with the directory's branding; the link is generated by Supabase Auth. Wording is stored per directory in `directory_email_templates` (no personal data). No new third party. |
| **Contact form message** | A map visitor submits Send message on a listing, or a directory visitor submits Make an Enquiry on an entry page | Visitor name, visitor email, visitor phone (optional), message body. Map messages go to the listing's email address. Directory enquiries go to the directory's contact email (or the organisation's test recipient while test mode is on). The visitor is CC'd. Directory submissions are also stored in `directory_contact_submissions`. |
| **Team invitation** | A client owner or manager invites a colleague | Invitee email address; invite link |
| **Custom domain verification** (internal) | Client sets up a custom sending domain | No personal data — only domain name and DNS record metadata |

### Processing location

| Domain type | Resend region | AWS region |
|-------------|--------------|------------|
| Platform default sending domain | EU (Ireland) | eu-west-1 |
| Client custom sending domains | EU (Ireland) | eu-west-1 (default; overrideable via `RESEND_DOMAIN_REGION` secret) |

- Email is relayed through Resend's infrastructure in **AWS eu-west-1 (Ireland)**.
- The MX bounce-handling endpoint is `feedback-smtp.eu-west-1.amazonses.com`.
- Email content is in transit through Resend's infrastructure. Resend does not persistently store email body content beyond delivery.

> **Note:** The `RESEND_DOMAIN_REGION` environment secret controls which Resend region new client domains are registered in. It defaults to `eu-west-1`. If this is changed, update this document and assess the impact on EU data residency commitments.

### Legal basis & agreements

- Resend is a **data processor** on behalf of Layercake Maps.
- Resend provides a **DPA** — request via [resend.com/security](https://resend.com/security).
- Transfer mechanism for EU personal data: email is processed within the EU (eu-west-1), so no cross-border transfer applies for relay. Resend's corporate entity is US-based; SCCs via Resend's DPA cover any residual processing outside the EU.
- API keys: one **sending-only** key (`RESEND_API_KEY`) and one **full-access** key (`RESEND_ADMIN_API_KEY`) for domain management. Neither is stored in the browser.

### Client-facing note

When a client configures a **custom sending domain**, Resend registers that domain on its EU (Ireland) infrastructure. The domain name (not any personal data) is sent to Resend. DNS records are stored on Resend's servers for verification purposes.

---

## 3. Google Maps JavaScript API

**Role:** Rendering interactive maps in the browser.

**What it is:** Google's browser-side mapping library. It is loaded directly in visitors' browsers when they view an embedded map.

### Data involved

When the Google Maps JS library loads, Google receives:

- The visitor's **IP address** (standard HTTP request)
- The **referrer URL** (the page the map is embedded on)
- Usage metered against Layercake Maps' **API key**

**Layercake Maps does not send any user-supplied personal data to Google Maps.** Map coordinates, marker positions, and listing data are held in our own database and passed to the Google Maps library for rendering only.

**Also covers the Google Static Maps API** (added 2026-09-14, directory browse/entry redesign, Phase 3): a directory entry's published page can show a small non-interactive location thumbnail as a plain `<img>` requesting `maps.googleapis.com/maps/api/staticmap` directly from the visitor's browser — same provider, same key, same "IP address + referrer, no personal data sent beyond the entry's own business location coordinates" shape as the interactive embed above, just a different Google Maps Platform product (a static image endpoint vs. the JS library). Gracefully omitted (falls back to address text only) if no key is configured, so it never blocks entry page generation.

### Processing location

Google Maps is a global service operated by **Google LLC (US)**. Data is processed under Google's standard infrastructure, which spans multiple regions including the EU.

### Legal basis & agreements

- Google is an **independent data controller** for usage data it collects from API requests.
- Governed by [Google Maps Platform Terms of Service](https://cloud.google.com/maps-platform/terms).
- Google is certified under the **EU-US Data Privacy Framework**.

### Google Analytics 4 and Google Tag Manager (directory sites)

**Role:** Optional, client-configured web analytics on **published directory pages only** (not map embeds).

**What it is:** If a directory owner saves a GA4 Measurement ID and/or GTM Container ID on Directory → Settings → Analytics & Tracking and republishes, those Google tags are included in the generated HTML. They load **only after** the visitor accepts analytics cookies (banner + Google Consent Mode defaults denied). Rejecting analytics does not load Google tags.

### Data involved (only after consent)

- Standard GA4/GTM browser collection (IP, user-agent, page URL, client id cookies) — processed by **Google on behalf of the directory owner**, using **that owner's** GA/GTM account, not a Layercake-owned property.
- Platform event names and non-PII parameters (directory id, listing id, search term, path, CTA type) may be forwarded to the data layer / `gtag` after consent.
- Layercake does **not** receive GA4 reports. First-party `map_engagement_events` stay in Supabase regardless of consent.

### Processing location

Google Analytics / Tag Manager are global Google services (typically US processing). Each client is responsible for their own GA/GTM DPA and privacy notice covering visitors to their directory.

---

## 4. Google Geocoding API

**Role:** Converting a text address into latitude/longitude coordinates.

**What it is:** A server-side Google API called from Supabase Edge Functions (never from the browser). Used when a client imports listings via CSV or Google Sheets and addresses need to be geocoded.

### Data involved

Each geocoding request sends:

- A **street address string** from a listing (e.g. `"10 Downing Street, London"`)
- No name, email, or personal identifier is included in the request

If listing addresses belong to identifiable individuals (residential addresses), this constitutes processing personal data. For business directories, addresses are typically non-personal.

### Processing location

Google Geocoding API is operated by **Google LLC (US)**. Requests are made server-side from Supabase Edge Functions (not from visitor browsers).

When a directory has **Location search** on, a place a visitor types into **Distance from** (or that the search box recognises, such as “near Stroud”) is resolved in the page from a built-in list of UK towns when possible. Place names in that list come from GeoNames (CC-BY 4.0). If the place is not in the list, `resolve_directory_place` sends that place string to Google Geocoding and caches the coordinates. A successful result is reused for later visitors, so the same town is not sent to Google again. **Use my location** uses the browser’s location permission only. Those coordinates stay in the page to measure distance. They are not stored and not sent to Google.

### Legal basis & agreements

- Google is a **data processor** for geocoding requests under the [Google Maps Platform Terms](https://cloud.google.com/maps-platform/terms) and Google's DPA (available via Google Cloud Console).
- The API key used is server-side only (restricted by IP / Supabase function environment).

---

## 5. Google OAuth & Google Sheets

**Role:** Reading listing data from a client's connected Google Sheet for live sync.

**What it is:** An optional integration. A client can connect a Google Sheet as a data source for their directory. Layercake Maps obtains an OAuth access token and stores a refresh token to periodically re-sync the sheet.

### Data involved

| Data | What it is | Where stored |
|------|------------|--------------|
| **OAuth refresh token** | Long-lived credential allowing Layercake Maps to read the connected Sheet | Supabase database (`map_data_sources.refresh_token`); encrypted at rest |
| **Sheet content** | Listing data rows (name, address, phone, email, etc.) | Read at sync time; written into Supabase `listings` table |

The **client authorises** Layercake Maps to read their specific sheet. As of 2026-07-03, the Drive OAuth scope is `drive.file` (per-file access, granted only to the file the client explicitly picks via Google's own Picker widget) rather than a Drive-wide read scope; Sheets content is read via the `spreadsheets.readonly` scope. No Google account personal data (name, profile picture, etc.) is stored beyond what is needed to identify the connected file.

### Processing location

Google OAuth and Sheets API requests are processed by **Google LLC (US)**, with infrastructure in multiple regions.

### Legal basis & agreements

- The **client is the data controller** for listing data in their Google Sheet.
- Layercake Maps acts as a **data processor** reading that data under the client's instruction.
- Governed by [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy).
- The refresh token must be treated as a credential. It is stored encrypted and is scoped only to the files the client explicitly authorised.

---

## 6. Stripe

**Role:** Subscription billing and checkout.

**What it is:** Stripe is used to initiate subscription checkout sessions. The billing flow is partially implemented.

### Data involved

When a client initiates checkout:

- Layercake Maps creates a **Stripe Checkout Session** server-side
- The client's browser is redirected to a **Stripe-hosted checkout page**
- Payment card data is entered directly on Stripe's page — **Layercake Maps never sees card numbers**
- Stripe returns a session result (success / cancel) to Layercake Maps

Stripe may collect: cardholder name, billing email, billing address, card details, and IP address — all governed directly by Stripe's privacy policy.

### Processing location

Stripe, Inc. is a **US company** with EU operations via Stripe Payments Europe, Ltd (Ireland). European card transactions are typically processed within the EU.

### Legal basis & agreements

- Stripe is an **independent data controller** for payment data.
- Stripe is **PCI DSS Level 1** certified.
- Stripe provides a DPA at [stripe.com/legal/dpa](https://stripe.com/legal/dpa).
- Stripe is certified under the **EU-US Data Privacy Framework**.

---

## 7. Vercel / GitHub Pages

**Role:** Hosting the frontend application.

**What it is:** The React SPA (browser app) is served as a static build from either Vercel or GitHub Pages. No application logic or user data is processed by the host — they serve static files.

### Data involved

The hosting provider receives:

- Visitor **IP addresses** (standard HTTP server logs)
- **User-agent** strings
- **Request paths** and **referrer URLs**

Layercake Maps does not have access to these server logs on GitHub Pages. On Vercel, logs are available in the Vercel dashboard and are governed by Vercel's data retention policy.

**No personal data submitted by users (forms, logins) passes through Vercel/GitHub Pages** — those requests go directly to Supabase.

**New as of the Bring Your Own Domain epic (Phase 2):** the `manage_client_domain` Edge Function calls Vercel's Domains API (server-side, `VERCEL_API_TOKEN`) to register a client's verified custom domain against the project, and to check its DNS configuration status. This sends the **hostname itself** (e.g. `directory.theirdomain.com` — configuration data the client entered, not personal data about an individual) to Vercel; no additional visitor or account personal data is involved beyond what's already described above for hosting traffic on that domain once live.

### Processing location

- **Vercel:** Edge network, globally distributed including EU PoPs. HQ: San Francisco, USA. DPA available at [vercel.com/legal/dpa](https://vercel.com/legal/dpa).
- **GitHub Pages:** GitHub Inc. (US). Static file serving only. GitHub Privacy Statement applies.

---

## 8. Supabase Auth (email verification & password reset)

**Role:** Sending account verification and password reset emails.

**What it is:** Supabase Auth sends transactional emails (email verification link, password reset link) using either its built-in mailer or a configured custom SMTP provider.

### Data involved

- User **email address** is sent to the mail provider to deliver the verification or reset email.
- The email contains a **one-time token link** (no password).

### Processing location

Depends on the SMTP configuration in Supabase Auth settings:

| Config | Provider | Location |
|--------|----------|----------|
| Default (Supabase built-in) | Supabase's mail service | US |
| Custom SMTP | *[Record your SMTP provider here]* | *[Record region]* |

> **Action item:** Document your Auth SMTP configuration here.

---

## 9. HubSpot Forms

**Role:** Capturing "Founding Partner" enquiries submitted on the public landing page.

**What it is:** HubSpot's embedded forms product (`js-eu1.hsforms.net`). The public homepage (`/`) loads HubSpot's form-embed script, which renders an iframe and submits the form directly to HubSpot — Layercake Maps' own backend is not involved in this submission.

### Data involved

- First name, last name, work email, organisation name, and free-text message entered by the prospective client.
- Submission no longer reaches Supabase — the `beta_signups` table only holds historical leads captured before this integration replaced the custom form (2026-07-07). See `docs/DEPLOYMENTS.md` for the change record.

### Processing location

- HubSpot's EU data hosting (`eu1` hub, reflected in the `js-eu1.hsforms.net` script domain and `data-region="eu1"` attribute).

### Legal basis & agreements

- HubSpot is a **data processor** on behalf of Layercake Maps for this form.
- HubSpot provides a **DPA** — see [legal.hubspot.com/dpa](https://legal.hubspot.com/dpa).
- Portal ID `148819421`, form ID `9ab8dd2b-9c9d-4b98-af17-cadbc978a3a7`.

---

## 10. Anthropic (Claude API)

**Role:** AI content generation for directory entries, and AI-powered Ask AI (previously "Help me choose") on published directories. The 2026-10-31 sidebar redesign sends the same data as before: the conversation, and the ids of the results being narrowed. Its visitor events record counts only, never message text.

**What it is:** Server-side calls from Supabase Edge Functions (never called from the browser) to the Anthropic Messages API. Two separate features share this integration:

- **AI content generation** — writes a directory entry's page content (`directory_entries.notes_html`) from an admin-authored directory-level prompt. Three trigger paths share the same underlying call: automatically when a new entry is created with no content yet (`process_entry_content_jobs`, via a job queue), on demand for a single entry (`generate_entry_content`, triggered by an admin/client clicking "Generate with AI"; `claim_listing_ai` does the same for a claimed listing's owner or editor in the Listing Manager, with the same data sent to the same provider and no draft stored), and a directory-wide regenerate-all (also via the job queue, gated behind a type-to-confirm admin action). This integration is **in development** — not yet live for clients.
- **Help me choose** (`directory_ai_search`, added 2026-09-18 as search-box AI; split from the search box 2026-09-21) — the directory-entry successor to the removed map-level "Ask AI" search below. When a directory has opted in (`directories.ai_search_prompt` set), an anonymous visitor can open Help me choose on the published site. Their conversation (and, if they started from a keyword search, that query plus the current matching listing ids) is sent to this function, which resolves it against Claude and returns listing ids and optional follow-up questions. The published search box itself is local keyword matching and does **not** send keystrokes to Anthropic. Unlike content generation, Help me choose is triggered by anonymous public traffic — a visitor-facing data flow. Per-directory, it can additionally be configured (`directories.ai_search_web_enabled`) to let Claude use Anthropic's server-side web-search tool for outside context; when enabled, this sends a Claude-generated query to Anthropic's web search, purely to inform the AI's reasoning — it can never cause an entry to appear that isn't already in the directory.

Previously (2026-08-21 to 2026-09-06) this integration was used for a map-level feature — AI search enrichment and an "Ask AI" intent-based search chat (`process_listing_enrichment`, `search_listings_by_intent`) — which was removed and superseded by the two directory-entry features described here. See `docs/FEATURES.md` §4.4d.

### Data involved

**AI content generation** requests send:

- **Entry content already stored in Supabase**: business/organisation name, address, city, postcode, country and website URL (existing free-text notes are no longer sent, as of 2026-11-15) — this is **listing subject** data (see People table above), not platform-user or visitor personal data.
- **Research (added 2026-11-15)**: before writing, the Edge Function fetches the supplier's own public website (the homepage plus up to three informative same-site pages, as text; public http(s) hosts only, with private/internal addresses blocked) and sends that text to the AI provider. Where the organisation's provider supports web search (currently Anthropic), the provider also runs web searches (queries it generates from the supplier's name and location) against third-party sites. The structured findings, including sources and unverified claims, are stored in `directory_entry_research` (internal only, never published).
- The client's own admin-authored content-generation prompt (`directories.ai_content_prompt`) describing what to write — this is Layercake/client configuration text, not personal data.
- No account credentials or payment data is ever included in a request to Anthropic.

The response (the generated page content) is written back into Supabase (`directory_entries.notes_html`, plus a version snapshot in `directory_entry_versions`, and the research findings in `directory_entry_research`) and is not retained by Layercake Maps outside those tables.

**Help me choose** requests send:

- **The anonymous visitor's conversation text** (and, if they started from a keyword search, that query plus the ids of the listings currently matching it) — this is the visitor-originated data in this integration; no visitor identifier (IP, cookie, account) is sent alongside it. The main search box does not send keystrokes to Anthropic.
- The same entry corpus described above (name, slug, website, location, categorisation tags, keywords, and a short description derived from `meta_description`/`ai_summary`/`notes_html`), plus the directory's admin-authored prompt (`directories.ai_search_prompt`) — same non-personal-data character as content generation.
- When a directory has web search enabled: a search-engine query Claude itself generates from the above (not sent verbatim as the visitor typed it) goes to Anthropic's web search tool, which in turn may query third-party sites.
- No account credentials or payment data is ever included.

The response (matching entry ids, optional follow-up question, optional per-entry reasons) is used only to filter the already-rendered page in the visitor's browser and is not stored anywhere.

### AI Gateway and usage metering (2026-10-05)

All calls described above are routed through a central AI Gateway inside the Edge Functions. Since 2026-11-17 every request runs on the organisation's **own** connected AI provider (Integrations → AI providers); Layercake no longer holds or uses an AI account on customers' behalf, and there is no fallback. Before that date, organisations without a connected provider ran on Layercake's Anthropic account (the retired `ai_platform_provider` flag). The relevant data is sent to the customer's chosen provider under the customer's own agreement with them (see the per-provider sections below).

The gateway records one `ai_usage_events` row per request: organisation, directory, feature, provider, model, token counts, duration, status and a short error string on failure. It stores **no prompt text, response text or entry content**, and no personal data beyond the organisation and directory ids. Customer-supplied provider API keys (see §12) are held in Supabase Vault and never returned to the browser.

### Processing location

Anthropic PBC is a **US company**. API requests are processed on Anthropic's infrastructure.

> **Action item:** Confirm Anthropic's current data-residency options and the exact current DPA/Commercial Terms link (see [anthropic.com/legal](https://www.anthropic.com/legal)) before this integration goes live for clients, and record the confirmed terms here.

### Legal basis & agreements

- Anthropic acts as a **data processor** for generation requests made under Layercake Maps' instruction.
- Governed by Anthropic's Commercial Terms of Service and Data Processing Addendum (confirm exact current links — see action item above).
- The API key (`ANTHROPIC_API_KEY`) is server-side only (Supabase Edge Function secret), never exposed to the browser — this holds for `directory_ai_search` too even though its *endpoint* is public/anonymous: the key itself is only ever read inside the Edge Function, never returned to or held by the visitor's browser.

---

## 11. Cloudflare DNS-over-HTTPS (custom domain ownership verification)

**Role:** Verifying that a client actually controls a custom domain/subdomain before publishing their directory to it, and before it's registered against the Vercel project (Bring Your Own Domain epic).

**What it is:** A server-side call from the `manage_client_domain` Edge Function (never called from the browser) to Cloudflare's public DNS-over-HTTPS JSON API (`cloudflare-dns.com/dns-query`), looking up a TXT ownership-proof record for a hostname the client themselves entered. No API key or account — this is an unauthenticated public DNS resolver, the same role a browser's own DNS lookup would play. (Whether the domain's *routing* record is correctly configured is checked via Vercel's own API instead — see §7 — since Vercel's infrastructure correctly handles apex-domain DNS nuances a plain lookup does not.)

### Data involved

- The **hostname the client is trying to verify** (e.g. `directory.theirdomain.com`) — configuration data the client entered, not personal data about any individual.
- No platform-user, map-visitor, or listing personal data is included in these requests.

### Processing location

Cloudflare operates a global anycast network; a DoH query resolves at whichever edge location is nearest the Supabase Edge Function's execution region. No data processing agreement is needed — this is a stateless public DNS lookup of already-public DNS records, not personal data processing.

---

## 12. Customer-connected AI providers (OpenAI, Google Gemini, Anthropic)

**Role:** an organisation can connect its **own** AI provider account (Integrations → AI providers, added 2026-10-05) so that Layercake's AI features run on, and are billed by, that provider. This is now the only way AI features run (the former Layercake Anthropic account fallback was removed 2026-11-17).

**Who is the processor:** the provider the customer connects. The customer holds the agreement (terms and DPA) with that provider directly, and chooses the provider. Layercake sends AI requests to the provider on the customer's behalf using the customer's key. Providers: Anthropic PBC (US), OpenAI (US), Google (Gemini API, global/US).

### Data involved

The same request content described in §10 for each AI feature (directory entry content and the directory's admin-authored prompts; for Help me choose, the anonymous visitor's conversation text and entry content), now sent to the customer's chosen provider instead of Layercake's Anthropic account. No account credentials or payment data is included.

Layercake additionally stores:

- **The customer's API key** — in Supabase Vault (encrypted at rest), referenced from `integration_credentials`. It is write-only: never returned to the browser, never written to logs or admin events, and decrypted only inside Edge Functions. Only the last four characters are stored for display. Replacing or disconnecting deletes the stored secret.
- **Usage events** (`ai_usage_events`) — organisation, directory, feature, provider, model, token counts, duration, status, short error text. No prompt, response or entry content.

### Processing location

Determined by the provider and the customer's account settings with it. Layercake does not control it.

### Legal basis & agreements

The customer contracts with the provider directly. The Integrations page tells the customer that connecting a provider sends the relevant information to that provider under their own agreement. Organisations that have not connected a provider cannot use AI features at all: since 2026-11-17 there is no Layercake-held account to fall back on, and no AI request data is sent anywhere for them.

> **Action item:** when this moves beyond early access, confirm the customer-facing terms say the customer is responsible for their provider agreement, and add each provider's current DPA link here.

---

## Summary table — personal data by third party

| Third party | Personal data shared | EU data processing | DPA available |
|-------------|---------------------|--------------------|---------------|
| **Supabase** | All platform user data, listing data, contact form submissions, engagement events | Depends on project region *(confirm)* | Yes |
| **Resend** | Contact form content (visitor name/email/message), invitee email | **Yes — EU (Ireland, eu-west-1)** | Yes (via request) |
| **Google Maps JS** | Visitor IP, referrer URL (by browser) | Partial (Google global infra) | Google's standard terms |
| **Google Analytics / GTM** | Visitor IP, cookies, page URL, event params — **only if the directory owner configured IDs and the visitor consented** | No — Google global, typically US | Client's own Google Analytics / GTM terms |
| **Google Geocoding** | Listing addresses | No — Google global, US-routed | Via Google Cloud DPA |
| **Google OAuth/Sheets** | OAuth refresh token, sheet listing content | No — Google global, US-routed | Via Google Cloud DPA |
| **Stripe** | Billing email, payment card data (Stripe-hosted) | Yes — EU entity for EU transactions | Yes |
| **Vercel** | Visitor IP, user-agent, request paths | Partial (global CDN, EU PoPs) | Yes |
| **GitHub Pages** | Visitor IP, user-agent | No — GitHub US | GitHub Privacy Statement |
| **HubSpot Forms** | Founding-partner form submissions (name, email, organisation, message) | Yes — EU hub (`eu1`) | Yes (via request) |
| **Anthropic (Claude API)** | Directory entry content (name, address, notes) for AI content generation; anonymous visitor Help me choose conversation + entry content for `directory_ai_search` — no account/payment data | No — US-based, confirm before go-live | Confirm before go-live |
| **OpenAI / Google Gemini / Anthropic (customer-connected)** | Same content as the Anthropic row, sent to whichever provider the customer connected, using the customer's own key and agreement | Depends on the customer's provider account | Customer's own agreement with the provider |
| **Cloudflare (DNS-over-HTTPS)** | Hostname being verified only — no personal data | Global anycast | Not applicable — public DNS lookup, no account |

---

## Data not sent to any third party

The following data stays within Supabase (Layercake Maps infrastructure) and is not shared with external systems:

- User passwords (stored as hashes; never transmitted)
- Map design configuration (colours, pin styles, layout)
- Publication history and rollback data
- Admin audit event logs
- Team invitation records (beyond the invitee email sent via Resend)
- Sync history logs

---

## Retention

| Data | Default retention | Controlled by |
|------|------------------|---------------|
| User accounts & contacts | Until client account deleted | Layercake Maps admin |
| Listing data | Until client deletes or overwrites | Client |
| Contact form submissions | Indefinite (for client reporting) | Layercake Maps / client agreement |
| Map engagement events | Indefinite | Layercake Maps |
| Directory engagement events | Indefinite | Layercake Maps |
| Google OAuth refresh tokens | Until client disconnects the sheet | Client (via client portal) |
| Stripe session records | Per Stripe's policy | Stripe |
| Resend delivery logs | Per Resend's policy (typically 30 days) | Resend |

> **Action item:** Agree retention periods with legal counsel and encode them as deletion policies where necessary.

---

## When to update this document

Update this document when:

- A new third-party integration is added or removed
- An existing integration changes what data it receives
- A provider changes their data processing region or DPA terms
- A client requests details of sub-processors
- The privacy policy is being reviewed or updated

---

*Last updated: 2026-11-13 (directory custom domain: hostname only is sent to the Supabase Management API to allow `https://<hostname>/login` as an Auth redirect; same processor, secret `MANAGEMENT_API_TOKEN`). Maintained by the Layercake Maps engineering and privacy team.*

## Archived data (retention)

Archiving a directory, map or customer in the app takes it offline and makes it read-only, but **does not delete anything**: every row, publication, file, setting and history entry is kept so it can be restored. Archived data is therefore still retained. This is not deletion, and a deletion request from a person or organisation is handled separately (see BACKLOG for the planned retention policy). No third party receives archived data; processing for archived items (syncs, AI jobs, outgoing email) is paused.


Plan beta settings use the existing Supabase project. The admin event contains actor identifiers, plan and flag keys, old and new choices and the number of inheriting customers. Directory functions read the effective flag using the customer ID and flag key. No additional provider or external payload is involved.
