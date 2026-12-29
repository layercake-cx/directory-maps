# Directory Maps – User Guide

This guide explains how to use **Directory Maps** as a client: signing up, creating maps, importing data, publishing, and embedding your directory.

For a full product feature list (admin, analytics, integrations), see [FEATURES.md](./FEATURES.md).

> **Renamed (2026-11-14):** the admin you sign in to is now **Discover by Layercake** (it was Layercake Maps). The top bar has a new logo and no longer has a search box or a help icon. Published directory sites, sign-up and login pages, and emails still say Layercake Maps for now.

## Benchmark populations

Benchmarks is available in production for opted-in customers. Use synthetic data for testing until evidence retention is agreed. Staff can enable **Benchmarks** in a customer's **Plan & entitlements → Beta access**. Open **Benchmarks** in that customer workspace (`/admin/clients/:clientId/benchmarks`). Owners, primary contacts and managers use `/client/benchmarks` after signing in or refreshing the workspace.

1. Choose **New benchmark**, enter its name and optional purpose, then check search location, research and reporting languages and display currency. These are saved preferences. Current execution budgets and costs remain in GBP.
2. Open **Overview** to see the programme's editions, participant counts, segments, methodology selection and research status. Select an edition name to open it. **All benchmarks** returns to the customer list and research library.
3. Under **Organisations**, choose **Copy from directory**. Filter by name, location or classification. Selections persist across filters in one directory. Alternatively choose **Add organisation**. **Edit** updates the benchmark's own copy across drafts. Existing directory entries and frozen research stay unchanged.
4. Choose **New edition** on Overview or select it under **Editions**. Name the study, select participants individually or use **Select all**. **Clear selection** removes everyone from this draft. Check for duplicates. New organisations join only when explicitly selected and saved. Use **Add segment** to match city, country or classification. Check overlaps and missing fields, then **Save draft**.
5. Use **Duplicate edition** to start a draft from an existing study. Under **Settings**, choose **Duplicate benchmark** for settings alone, settings with all organisations, or both plus one edition. Choose a new name and **Create copy**. Edition copies keep membership, segment rules and selected methodology using current organisation details. Validate again before running. Results, approvals, grants and reports stay with the original.
6. Choose **Settings → Edit settings** to change the name, purpose or preferences. **Archive** preserves history and prevents further research changes. First finish or cancel active work and settle outstanding charges. Existing access continues until expiry or revocation. Use **Restore** to resume editing. To reuse an archived study without changing it, duplicate the benchmark with the desired edition.

## Research library and edition validation

Open **Benchmarks** and scroll to **Research library**. Staff and customer managers can author directly. In **Research authors**, a manager can grant an existing signed-in team member access to the library, including a third-party operator. Refresh the workspace after a grant changes. This permission covers the library alone.

1. Choose **Upload resource**. Select **Methodology**, **Research skill**, **Individual report skill**, **Segment report skill** or **Global report skill**. Enter a name and optional description.
2. Choose one self-contained UTF-8 `.md` file up to 256 KiB. For research skills include a heading such as `## Expected output` followed by the fields and collections you want returned. For example, specify a list of activities with name, audience and source URL. This check verifies that instructions are present. It does not validate a schema.
3. Choose **Upload**. Authorised users in this customer workspace can see the version immediately. Select its name, choose **Version history** and use **Download Markdown** to work on the file externally. **Upload new version** preserves earlier files. **Archive** stops further uploads to that resource until **Restore**. Archived versions remain readable.
4. **Previous definitions** shows existing structured skills, methodologies and your own drafts read-only. Existing published methodologies remain usable under **Editions → Validate edition**. New Markdown uploads are stored for future edition configuration. Selecting a sequence, assigning models and running the uploaded files are separate features.
5. Open a benchmark and save an edition draft with at least one included organisation. In **Validate edition**, choose a published methodology and validate. Check the edition revision, organisation total, segment counts and skill versions. Validation remembers the methodology selection. Reopen and validate again if someone changed the population.

Uploading shares the file with authorised workspace authors and managers. Validation leaves the edition editable. These actions make no external research calls, incur no provider charges and release no reports.

## Research execution

**Approve and start spends customer funds.** To explore without spending, stop at **Calculate maximum**.

1. Connect a customer AI account under Integrations. In the benchmark, save an edition. Staff can select a connected model under **Verify customer pricing**. Enter verified upper bounds in GBP pence per million tokens, the maximum billable input context including any search content, and the per-search ceiling for hosted search. Include fees and exchange-rate margin. Rates expire after 30 days. A missing price blocks the route.
2. Use skill inputs matching local fields such as `organisation`, `city`, `country` and `url`, or named outputs from earlier dependencies. Each step needs a model or hosted search. Public-page reading accepts a direct HTTPS site with no credentials, query string or redirect. Choose the public research tools needed. The worker limits each request to 60 seconds or the shorter skill timeout.
3. Validate the edition. Select a connected model for ordinary steps and a search-capable Anthropic model for search steps. Search and analysis share one call with up to one hosted search. **Calculate maximum** includes every organisation, step and allowed retry. Each attempt must fit the skill's own pence limit.
4. Review the total, enter a spending cap in pounds and confirm **Approve and start**. This freezes one run per edition. A lower cap pauses the run when the next reservation cannot fit. Use a new edition for a new assessment. Leaving the page does not stop work.
5. Reopen the edition to see settled, reserved and available amounts. **Pause** stops new dispatch. **Cancel run** closes remaining work after outstanding calls settle. Confirmed charges remain due. Status updates every ten seconds while active.
6. An owner or platform administrator can raise the total cap. Resume after checking funds, rates and connections. Staff must check uncertain attempts against the provider and record the final amount and receipt reference. Confirm zero only if the provider confirms no charge. Check queued work before resuming. A successful run ends at **Ready for review**.

### Review and approve benchmark results

1. Open the saved edition once research finishes or fails. A manager can assign another workspace user to review that run. Remove access using the same switch.
2. As the reviewer, open **Benchmarks → Assigned reviews**. Select the run, choose your access purpose and open an organisation. Private access is recorded. Management access alone does not open individual findings.
3. Select **Review finding**. Check source dates, excerpts where available and conflicting evidence. Classify each source, record confidence and explain the decision. A score from 0 to 100 requires supporting evidence. Record gaps as missing. The edition rule excludes the weight, counts zero or requires further review. A genuine measured zero counts towards coverage.
4. Check the weighted total and denominator against the question rows. The aggregate averages scored organisations equally, counting each once overall. A segment may overlap another. Discover uses a default minimum of five and hides comparisons that could isolate small groups.
5. A manager saves an aggregate draft. An assigned reviewer who neither approved the run nor created the draft checks the version, audience and output. Approval requires resolved findings and a reportable aggregate. After a correction, refresh and create a new draft for approval. Prior decisions and approvals remain recorded. Approval does not publish or send a report.

### Private reports and later entrants

1. Assign two reviewers to the finished run. After resolving the organisation’s findings, one reviewer enters recommendations and saves an individual draft. The second opens the same organisation from **Assigned reviews**, checks the score, coverage and recommendations, and approves that version. The spending approver cannot approve the report.
2. Ask the representative to sign in at `/benchmark-reports` on the Discover application and give you their account ID and confirmed email. Verify their authority independently, for example by contacting the organisation through a known channel. A listing claim alone conveys no report access.
3. As manager, reopen the run. Under **Private report access**, select the approved version. Enter the account details, a brief verification reference and an expiry date. Grant access and give the representative the portal address separately. No invitation is sent. The portal lists active reports across their accounts. Opening or downloading a text copy checks the grant again.
4. **Revoke access** removes one grant. **Archive report** withdraws that version for everyone and preserves its records. Previously saved copies remain with recipients. A correction requires a new draft, approval and grant. Withdraw the previous version separately.
5. For a later assessment, add a direct organisation to the benchmark. Open the original edition with its current approved aggregate. Select the entrant and check the cap before **Start paid assessment**. The original provider and rate must still match. Reload and select the new edition named for the entrant. Use the existing run controls, assign reviewers and approve a separate individual report. Reviewers see the frozen reference aggregate. This assessment leaves the original cohort unchanged.

---

## Overview

Directory Maps lets you build interactive, Google Maps–based directories. You can:

- Create one or more maps per organisation
- Import listing data via **CSV** or **Google Sheets**
- Design pins, groups, panels, and map style with a live preview
- **Publish** versioned snapshots and embed maps for visitors
- View **analytics** on how visitors use your published embed
- Manage **team** members (if you have permission)
- Configure a **custom email domain** for contact-form messages (optional)

**One account, one organisation:** each login can only belong to a single organisation. You cannot invite someone who already has a Directory Maps account to a second organisation.

---

## Getting started

### Public landing page

The site root (`/`) is a public, unauthenticated marketing page pitching the Founding Partner beta programme to prospective association customers — it is separate from the app shell. It links to a live example map (`/layercake/uk-associations-sample-map`) and to **Log in** / **Sign up**. Its "Apply for a founding partner spot" form is a HubSpot embedded form (portal `148819421`, form `9ab8dd2b-9c9d-4b98-af17-cadbc978a3a7`) — this is a pre-account lead-capture form, distinct from an in-app listing contact form. Submissions go directly to HubSpot, not to Directory Maps. The **Leads** admin page (`/admin/leads`) still shows leads captured before this change via the `beta_signups` table, but no longer receives new submissions — treat it as a historical record; current leads live in HubSpot.

### Event demo page

`/memcom-maps-demo` is a chromeless, full-screen embed of the `layercake/uk-associations-sample-map` sample map, built for display on a conference/event screen (e.g. memcom). It reuses the same map-embed rendering as `/embed` and the `/:clientSlug/:mapSlug` published-map URLs (no site header/footer, resolves the map via the `get_map_id_by_slugs` RPC), with a fixed white rounded overlay in the bottom-left corner containing a QR code (`src/assets/founding-partner-qr.png`) and a "Become a founding partner" CTA linking to `/#signup`. The overlay position is not configurable; if the underlying sample map's own publish settings change (e.g. list panel shown/hidden), the overlay may visually overlap it — this was a known, accepted trade-off when the page was built.

### Sign up

1. Open the site homepage and choose **Sign up** (or go to `/signup`).
2. Enter your **Organisation name** (must be unique). A **client slug** is generated automatically (e.g. `acme-ltd`) for URLs.
3. Enter your **Email** and **Password**.
4. Click **Create account**.

If the organisation name is taken, choose another. **Confirm your email** when prompted — you must verify before accessing the client portal.

### Sign in

1. Go to `/login`.
2. Enter **Email** and **Password**.
3. Click **Sign in**.

Forgot your password? Use **Forgot password** on the login page.

---

## Client portal navigation

After sign-in you'll see a top bar (the Discover by Layercake logo, the workspace switcher, background tasks, Ask Pip and your account menu) and a dark icon
rail down the left for the sections you can access:

| Section | Path | Who can access |
|---------|------|----------------|
| **Home** | `/client` | All team members — organisation dashboard: maps/directories/team counts, enquiries in the last 30 days, and a "Needs attention" list (failed data syncs, directory entries missing SEO metadata) |
| **My Maps** | `/client/maps` | All team members |
| **Directories** | `/client/directories` | All team members *(beta — only if enabled for your organisation)* |
| **Categories** | `/client/categorisations` | Owners and managers *(beta — only if enabled for your organisation)* |
| **Team** | `/client/team` | Owners and managers |
| **Messaging** | `/client/email` | Users who can manage maps |
| **Domains** | `/client/domains` | Users who can manage maps *(beta — only if enabled for your organisation)* |
| **Integrations** | `/client/integrations` | Users who can manage maps *(beta — only if enabled for your organisation)* |

Hover or focus a rail icon to see its label as a tooltip. Sign out from the account menu (your
initial, top right) when finished.

---

## Your maps

**My Maps** (`/client/maps`) lists every map for your organisation.

- **New map** — Create a new directory map.
- Click a **map name** to open the **map designer** (live preview).
- From a map card you can open **Data**, **Stats**, or the designer.

---

## Creating a map

1. From **My Maps**, click **New map**.
2. Fill in:
   - **Map name** — e.g. “UK Office Locations”.
   - **Slug** — Used in URLs; can be auto-suggested from the name.
   - **Default lat / lng / zoom** — Starting map position.
   - **Show list panel** / **Enable clustering** — Visitor UI options.
3. Click **Create map**.

You’ll return to **My Maps**; open the new map to configure it.

Your plan may cap how many maps you can create — the **New map** page shows "X of Y maps used" when a limit applies. Contact Layercake to upgrade if you've reached it.

---

## Directories

> **Beta feature.** Directories and Categories are still in development, so they're hidden by default. You'll see them only if your organisation has been given early access. If the **Directories** and **Categories** menu items aren't showing, ask your Layercake contact to enable them for your account. (Layercake staff see them automatically.)

**Directories** are separate from your maps — a browsable, structured list of entries (e.g. accredited suppliers, member firms) that isn't tied to a location on a map. Publishing, branding, custom domains, and category-driven filtering are all available on the published site (see [Domains](#domains) below and `docs/DIRECTORIES.md` for the full roadmap of what's still ahead). A map can now use a directory as its live pin data source, including in its published embed (see [Directory as data source](#directory-as-data-source) below).

The **Directories** list has filtered views (All / Published / Not yet published / Archived) and shows each directory's entry count, publish status, a card image (from its SEO/social image if set), and any map it's linked to as a data source. A plan box shows your current plan and any features that need a higher plan.

A directory has its own side panel. Under the directory name, a **publish status** box shows whether the live site is up to date — green **Published**, amber **Unpublished changes** (something has been edited since the last publish, including reordering categories, pages, entry page sections, or an entry's links, tiles, media, team, evidence and accreditation schemes, and attaching or detaching a category; the box updates as soon as you drop the new order), red **Publishing failed**, or grey **Not published** — and clicking it opens Settings › Publishing. Below it, **View live site** opens the public directory in a new tab — on your custom domain when one is active (see Domain), otherwise the standard Maps address. **Overview** sits at the top; the other groups are collapsible sections — click a heading (or its arrow) to open it. One section is open at a time, and the one containing the page you're on opens automatically. The groups are **Overview**, **Content** (Entries, Pages, Categories, Accreditations, AI enrichment), **Experience** (Look & feel, Entry pages, Page blocks, Search & Discovery), **Engagement** (Claims, Insights), **Emails** (Email settings, Email log), and **Settings** (General, SEO, Publishing, Domain, Integrations). Members without manage permission only see Entries, Categories, Search & Discovery's location-search toggle, Integrations, Publishing, and Settings › General/SEO (those last few read-only for them) — Pages, Accreditations, AI enrichment, Look & feel, Entry pages, Page blocks, Claims, Domain, and the Emails group are owner/manager-only. "AI content generation" has its own **Content › AI enrichment** page, separate from Entries; "Help me choose" and SEO metadata backfill live alongside Search & Discovery and SEO respectively. Prominent Links isn't in this panel yet — it's still reachable from Settings › General while its new treatment is decided.

**Overview** is the directory's own dashboard, headed **Overview**. A row of compact tiles shows the **number of entries**, entries changed since the last publish, and counts of entries missing SEO metadata, page content, a logo, or coordinates, plus enquiries in the last 30 days. Each tile is **green** when there's nothing to do and **amber** when something needs attention, and amber tiles are clickable: *Changed since publish* opens Settings › Publishing, *Missing SEO metadata* opens Settings › SEO (where the metadata backfill lives), and the content/logo/coordinates tiles open the one affected entry directly when only one is affected, or the Entries list pre-filtered by the matching **Gaps** filter when several are. Below the tiles, short cards show when the directory was last published and at what version, claims by status, whether location search and Ask AI ("Help me choose" in the admin) are on, and (once published) direct links to the live site, `sitemap.xml`, `robots.txt`, and `llms.txt`.

**Engagement › Insights** (previously Insights › Analytics) shows real visitor activity on your published directory: directory and entry views and distinct sessions, a breakdown of activity by type, a visitor journey funnel (directory view → entry view → enquiry opened → enquiry sent), top search terms, and your most-viewed entries.

Use **Period** at the top of Insights to change the whole report. Choose the last **7, 14, 28 or 30 days**, **3 or 6 months**, or **Last year** for the rolling 12 months through today. The default is 30 days. Check the dates under the heading before comparing results. **Views over time** shows daily bars through three months and calendar months for longer periods. The first and last months can be partial. A session counts once per bar.

### Creating a directory

1. From **Directories**, click **New directory** (owners and managers only).
2. Fill in:
   - **Directory name** — e.g. "Accredited Suppliers".
   - **Web address (short name)** — used in the directory's future public URL; auto-suggested from the name.
   - **Description** (optional).
3. Click **Create directory**.

### Managing entries

Open a directory and go to **Content › Entries** to see its entries table:

- **+ Add entry** / **Edit** — opens a full-page entry editor (no longer a modal), with tabs: **Basic Info** (name, address, postcode, country, group, website, email, phone, logo, active flag, and which contact fields show publicly once published), **Categories**, **Content** (notes plus evidence/media/accreditations/prominent links/product tiles), **Search & Metadata** (meta title/description/keywords/canonical URL/structured data type/sitemap priority/noindex, plus a **Social & AI** section for the social share title/description/image, Twitter card type, and an AI-facing summary — a **Generate with AI** button on this tab drafts the meta title/description/keywords/social title/social description/AI summary from the entry's own data in one go; the draft lands in these fields for review, nothing is saved until you click **Save metadata**. Left blank instead, any of these fields get auto-filled by AI shortly after the entry is created, or via the AI tab's **Backfill missing metadata** action (see **AI** tab below) — a banner on this tab says so once that's happened, since it's worth a quick check even though nothing you've written is ever overwritten this way), **Panel Style** (an optional image and background colour override for this entry's card on the directory homepage — e.g. a white logo that needs a dark background — with a live preview; leave blank to keep using the logo and the directory's own theme), and **Preview & Publish** (an approximate live preview of this entry's homepage card and its own page, plus the directory's Publish button — publishing always goes live for the whole directory, not just this entry; a single-entry "publish just this one" action was considered and deliberately not built once a full republish came down to a few seconds). Coordinates (latitude/longitude) aren't shown or editable — they're calculated automatically from the address.
- **Search** — filters entries by name or address (server-side, so it works across directories of any size).
- **Gaps filter** — narrow the table to entries missing a logo, page content, SEO metadata, or coordinates. The choice is kept in the page address (`?gap=…`), which is how the Overview tiles link here.
- **Category filter** — narrow the table to entries tagged with one specific category term (only shown once your organisation has attached at least one category to the directory).
- **Delete** — requires typing **DELETE** to confirm, since it can't be undone.
- **Group** — a simple, single-value category per directory (add new groups inline from the Basic Info tab). This is distinct from the richer, reusable category model planned for a later phase.
- **Logo** — paste a hosted image URL, or (once the entry has been saved once) upload a PNG/JPG/WebP file directly (max 2 MB); uploading replaces any previous file-based logo.
- **Notes** use a rich text (WYSIWYG) editor — bold/italic/underline, headings, bullet/numbered lists, quotes and links. Anything else (scripts, embeds, other formatting) is stripped automatically when the entry is saved. On the published entry page, paragraphs and lists are the same size, and headings have space underneath them before the next paragraph or list.
- **Pin status** — the entries table shows a **Pin** column: **On map** once an entry has coordinates, **No pin** if it doesn't (e.g. an address that couldn't be found, or an entry created before coordinate lookup existed). Saving the Basic Info tab automatically looks up coordinates from the address/postcode/country whenever that changes or coordinates are still missing — no lat/lng fields are ever shown. Click **Geocode missing coords** above the table to look up every entry currently missing coordinates in one go, e.g. after a CSV import or to backfill older entries.

**Bulk actions:** tick entries' checkboxes (or the header checkbox to select everything on the current page) to reveal a bulk action bar — **Archive**/**Restore** several entries at once, or **Bulk tag…** to add or replace a category's term(s) across the selection.

**Export CSV:** click **Export CSV** to download every entry in the directory — including inactive/hidden ones — as a CSV file, fetched live so it always reflects the current data (including edits made directly in an entry, not just what was last imported). If the directory has no entries yet, you still get a CSV with just the header row and a message saying so. The file uses exactly the same columns, in the same order, as **Download CSV template** and **Import CSV** expect (see below) — including each entry's `id` — so you can edit it in a spreadsheet and re-import it to update those entries rather than create duplicates.

**CSV import:** click **Download CSV template** for a starter file with the seed columns, the visibility/SEO/social/panel-style columns (`show_phone`, `show_email`, `show_website`, `show_address`, `slug`, `meta_title`, `meta_description`, `noindex`, `structured_data_type`, `sitemap_priority`, `og_title`, `og_description`, `og_image_url`, `canonical_url`, `keywords`, `twitter_card_type`, `panel_image_url`, `panel_background_color`), plus one `category_<key>` column per category attached to this directory (pipe-separate multiple term slugs, e.g. `healthcare|retail`). Click **Import CSV**, choose your file, review the preview, then click **Import**. You'll be asked to choose **Replace all existing entries** or **Add to existing entries** before anything is written. Either way, rows are matched on `id`: a row whose `id` matches an existing entry updates it in place rather than creating a duplicate, and a row with no `id` (or one that doesn't match) is created as a new entry. **Replace** additionally deletes every entry not present in the CSV first. Unrecognised group names are created automatically; unrecognised category terms are skipped with a warning rather than failing the import. Leaving `slug` blank on a row that updates an existing entry keeps that entry's current slug unchanged; leaving it blank on a brand-new row lets it auto-derive from the entry's name.

A CSV's own `lat`/`lng` columns are used as-is when filled in; rows left blank are **not** geocoded automatically by the import — click **Geocode missing coords** afterward to fill them in.

**Member access:** Owners and Managers always have full access. A Member can only open a directory's entries if an Owner/Manager has granted them access on the **Team** page (see below); otherwise they'll see a "you don't have access" message instead of the entries table.

### Directory settings

On a directory's **Settings** tab, the top panel covers:

- **General settings** — **Directory title**, editable at any time (this is the same name shown throughout the admin/client UI and, once published, as the page's on-site heading). **Home navigation label** is the word used for the directory landing page in the published site's header, mobile menu, breadcrumbs, and footer; leave blank to use **Home**.
- **SEO settings** — controls how the directory's published pages appear in search results and when shared on social media:
  - **Let search engines index this directory** — a single switch. Turned off, the directory's `robots.txt` disallows crawling, its homepage is left out of `sitemap.xml`, and its homepage carries a "noindex" tag — all together. Individual entries keep their own separate index/no-index setting (see their **Search & Metadata** tab) regardless of this switch. `robots.txt` also names four AI crawlers explicitly (GPTBot, ClaudeBot, PerplexityBot, Google-Extended) so AI search/citation tools are clearly allowed or disallowed rather than only implied by the general rule — this list isn't yet client-configurable, it follows the same switch.
  - **Default SEO title** / **Default SEO description** — override what search engines and social previews show for the directory's homepage; leave blank to fall back to the directory title/description. A **Generate with AI** button on this section drafts both from the directory's own entry count and category (in the style of "A directory of 329 UK professional associations, trade bodies and regulators, categorised by industry sector and organisation type"); the draft lands in these two fields for review, nothing is saved until you click **Save settings**.
  - **Social/SEO image URL** — the image shown when the directory's homepage is shared on social media, and the fallback image for any entry that hasn't set its own.
  - **Bing verification file (BingSiteAuth.xml)** — paste the contents of the XML file Bing Webmaster Tools gives you to verify the site. After you **Save settings** and **Publish**, it is served at `/BingSiteAuth.xml` at the root of the directory's custom domain (Bing only checks a domain's own root, so it is not available on the shared Layercake address). The box accepts only a `<users>…</users>` file; clear it and publish to remove the file.

- **Analytics & Tracking** (now its own **Web Analytics** page in the Settings menu, above SEO) — optional Google Analytics 4 Measurement ID (`G-…`) and/or Google Tag Manager Container ID (`GTM-…`) for this directory only. Each can be enabled independently. After you **Save analytics** and **Publish**, every public page (homepage, entries, content pages) includes those tags. Visitors see a cookie banner and must accept analytics before Google tags load. Directory Maps still records anonymous first-party events (page views, searches, filters, listing clicks) even if a visitor rejects Google cookies — those events stay in Directory Maps and are not sent to Google. Invalid IDs are rejected on save.

Click **Save settings** or **Save analytics**, then **Publish** (or republish) for changes to reach the live site.

### Directory email

On a directory's **Emails → Email settings** page (owners and managers only):

- **Contact button on entry pages** — when messaging is turned on (below), each published entry page shows **Contact** in the sidebar's Contact & address panel, under **Visit website**. It opens a side panel where the visitor writes a message. The message is emailed to **that entry's own email address** (the one on the entry's Basic Info tab), and the visitor is copied. Entries with no email address don't show the button. It doesn't matter whether the entry's "Show publicly" email box is ticked — the visitor never sees the address. **Publish** again after changing settings — the button is written into the public pages at publish time.
- **Sending profile**, **Enable messaging**, **Test mode**, and the **message text** (prompt, subject, opening line) are set for this directory only, in the same form as a map’s Messaging settings — they don’t change your maps, and your maps’ settings don’t change this directory. Choose a [sending profile](#sending-profiles) first (no suitable profile yet? use **Create a new profile** under the Sending profile list — it opens the New profile form on your organisation's Messaging page); messaging stays off until you do. Test mode sends enquiries to the test recipient instead of the contact email. Subject and opening line use `{listing}` for the entry name. **Publish** again after changing them — the Make an Enquiry button is written into the public pages at publish time.

Sent messages are listed on the separate **Emails → Email log** page (the latest 20).

#### System emails (branded, editable)

Below the messaging settings, **System emails** controls the emails the platform sends on the directory's behalf: **Claim sign-in link**, **Claim invitation** and **Claim request notification**. Every one uses the directory's own look from the **Look & feel** (Branding) tab — logo, heading and body fonts, header background and text colour, and the primary colour for the button — so a claimant sees your directory, not Layercake or a generic message.

Pick an email, then edit its **Subject**, **Heading**, **Message** and **Button label**. Placeholders such as `{{directory_name}}`, `{{listing_name}}`, `{{requester_name}}`, `{{requester_email}}` and `{{message}}` are filled in when it is sent (each email lists the ones it supports). A blank line starts a new paragraph. The sign-in button and link are added automatically. The preview on the right updates as you type, using sample values. **Send test to me** emails a copy to your own address, **Save** keeps your wording, and **Reset to default** goes back to the built-in text. Changes apply to the next email sent; there is no need to Publish.

These emails are sent from the directory's chosen sending profile (a verified custom domain sends from your own address); with no profile chosen they go from the platform address under the directory's name. Unlike the Contact button, they are not stopped by the messaging on/off switch or test mode, because a sign-in link has to reach its recipient.

### Ask Pip (preview)

**Ask Pip** is a preview of an in-app assistant. It answers common directory branding questions from a built-in guide. Other topics still use example answers. Pip does not inspect your settings, send your question to an AI, change anything or publish. It is available to everyone who signs in to the app, in the client portal and the staff admin.

- Open it from the **Ask Pip** button in the top bar, with **Cmd+J** (Mac) or **Ctrl+J**, or from an **Ask Pip about this** link on a page. A link pre-fills the question without sending it.
- Pip shows which page it is helping with, suggests three questions for that page, and answers with links to the right pages. **Apply** on a suggestion only shows a "Preview" message; a drafting action shows a clearly fake progress card. **Show me where** takes you to the page and closes the drawer.
- From any directory page with Pip, ask “Where do I change my logo?”, “Why didn’t my header change with my brand colour?” or “How do I make my headings bigger?”. In **Experience → Look & feel**, **Ask Pip about this** prepares a question for your current tab. Edit it or select **Send**.
- Follow the answer links to the relevant tab in the same directory. An owner, manager or staff admin can open design settings. Other members get instructions to ask a manager. Outside a directory, mention “directory” in your question and select a directory before following the steps.
- If Pip cannot match your wording, try a shorter phrase such as “logo height”, “colour palette” or “font size”. Layercake staff can also type `/error` or `/unavailable` to see those states.
- Your conversation is kept for the browser session, per organisation. **New conversation** clears it. Opening Pip and picking a suggested question are logged as admin events (the question you type is never recorded).

### What changed on directory pages (new look)

Every directory page now follows one layout: a page title, then stacked cards, with Save buttons at the bottom of the card they belong to. Things that moved:

- **Entries:** **Add entry** is the main button. **Export CSV**, **Download CSV template**, **Import CSV** and **Geocode missing coords** are under the **More entry actions** menu. Search and filters are labelled. Row actions (Edit, Delete) are in each row's **Actions** menu.
- **Entry editor:** a breadcrumb back to Entries, an Active/Hidden label by the name, and the same tabs as before.
- **Claims:** the claims list is a table; selecting a claim shows its details in a card below. Revoke, Approve and Transfer ownership now ask in a dialog instead of a browser prompt.
- **Deleting a directory or category** still asks you to type DELETE; the dialog now looks like the rest of the app.
- Pages that had no heading (General, SEO, Search & Discovery, AI enrichment, Insights) now have one.

### What changed on client pages (new look)

Home, Team, Domains, Integrations, Email, the maps list, map Data, map Listings, map stats and the map design page now share the same layout as the directory pages: a page title, then cards. Things that moved:

- **Map Data** shows its progress (Sheets sync, CSV import) first, above the tabs. Manual entries and the listings table are tables with an **Actions** menu per row; **Bulk edit filters** appears when rows are selected.
- **Map settings** (design page): the tab strip is light with the active tab underlined; **Publish map** shows "Unpublished changes" on its tab when there are edits.
- **Maps list:** the placeholder search box, Filter and Sort controls that didn't do anything are gone; map names are real links.
- **Team:** Remove and Cancel invitation ask in a dialog.
- **Email:** the sending-profile editor has separate cards for the profile, **Domain & DNS** (with Verified/Pending labels) and **Delete profile**; deleting asks first.

### What changed on staff admin pages (new look)

The Layercake staff pages (Customers, customer detail, Directories, Maps, Listings, Users, Leads, Error log, User activity, Sync log, Deployments) use the same layout as the rest of the app: a page title, then cards and tables with an **Actions** menu per row.

- **Customers and Directories:** the name is the link; the old separate Open/Settings column is gone. Deleting a customer is in the row's **Actions** menu (disabled with a reason while the customer still has maps).
- **Customer navigation** — Open **Customers** and select a customer. The black icon bar still opens platform pages. The panel under the customer name groups Maps, Directories and Benchmarks together, then Categories and Users, then Messaging, Domains and Integrations. Plan & entitlements and Customer details are at the bottom.
- **Customer details** contains Customer, Billing and Primary contact. Publishing subscription overrides stay in Billing.
- **Plan defaults** — Platform admins open **Plans & Entitlements** using the sliders icon below Customers (`/admin/plans`). Select a value, review inheriting customers including archived accounts and choose **Save changes**. Changes take effect immediately. Founding Partner commercial defaults are protected. Under **Beta access**, select a plan cell and choose **Allow**, **Deny** or **Inherit platform default**. Review the customer list before saving. This applies to existing and future customers on that plan unless they have an override. Listing rows count across maps, including archived maps. Directory entries are separate.
- **Customer exceptions** — Open **Customers → customer → Plan & entitlements** (`/admin/clients/:clientId/entitlements`). Compare Plan, Override, Commercial access and Used. Counts load separately. If a count is unavailable, choose **Refresh**. Missing counts do not mean zero. If access settings fail to load, choose **Retry**. **Change plan** previews the new values and preserves exceptions. **Edit** offers Allow or Deny for switches and Set limit or Unlimited for quantities. Zero blocks new additions. **Inherit plan default** clears the exception after **Save changes**. If Portal reports a different value, check for an explicit unlimited exception before changing it.
- **Beta access** — On the same tab, choose **Edit** beside a flag, select Allow, Deny or Inherit plan default, then **Save changes**. Inherit removes the customer choice. Map listing page generation requires both the flag and plan access. Staff visibility can differ from customer access. Benchmarks requires an effective grant and workspace permissions. Both plan screens are staff-only.
- **Map design and Map data (staff):** the same pieces as the client portal. On the map design page, **Publish map** is now a full-page view with embed size options, a thumbnail embed code and the version history.
- **Logs:** filters are labelled, statuses are labelled pills, and expanding a row shows its details.

### Progress and background tasks

Long-running work now shows a **progress card** at the top of the page that owns it, and a **task indicator** in the top bar ("1 running", then a green "Done" for a few seconds, or a red "1 failed" until you open it). Click the indicator to see every running task and jump to its page.

- **Work that runs on our servers** (publishing, Restore, regenerating pages, AI content drafting, SEO metadata backfill) keeps going if you leave the page. The card says so, shows elapsed time, and shows a percentage and "about N min left" only when there is real progress to base it on. If you reload mid-run, the card comes back. When a task finishes while you are on another page, you get a short message, and the directory's publish chip in the side panel shows the same running state.
- **Work that runs in your browser** (CSV import, Google Sheets sync) needs the tab open. A banner says **Keep this tab open**, and leaving the page asks you to confirm first.
- While a publish is running, **Publish** and **Restore** are paused with a short reason beside them. Editing other things stays available.
- If something fails, the card turns red, says what is still live, and offers **Try again**. It stays until you dismiss it.

### Publishing a directory

> **Beta within a beta.** Publishing makes your directory's pages generate as a real, crawlable public website. It currently only reaches customers who also have this specific piece enabled.

On a directory's **Publish** tab (visible to everyone with access; only owners and managers can actually publish), the panel shows whether the directory has been published, when, and a link to the live public page once it has been. Click **Publish** (optionally add a note) to snapshot the directory's settings and category taxonomy and to update the public pages. Editing an entry, a content page, branding, or search settings does not change the live site until you publish again.

**Which entries get published.** Only entries whose status is **Active** are built. An entry set to **noindex** is also left off the site's own homepage listing, the sitemap and `llms.txt`, even though its page is still built. If a directory has entries but none would be listed, the Publish tab shows a warning before you publish, with how many are hidden and how many are noindex. If only some are left out, it says how many will be listed. In a CSV, these are the `is_active` and `noindex` columns: `false`/`no`/`0` in `is_active` hides an entry, and `true`/`yes`/`1` in `noindex` excludes it.

Publish rewrites only the pages affected by what changed since the last successful generation:

- **Colours, fonts, the logo image, logo height, and the hero banner** update one shared stylesheet. The pages themselves stay as they are.
- **Search, filters, Ask AI, the map, and directory SEO** rewrite the homepage and the site indexes (`sitemap.xml` and `llms.txt`).
- **An edited entry or content page** rewrites that page, the homepage, and the indexes. Related-entry cards on other entry pages stay as they were until a full rebuild.

The first publish, and **Restore**, rewrite every public page. So does a change to the site title wording, the favicon, the navigation, the Contact button, or analytics tags — those are copied into each page. **Restore** on an earlier version asks you to confirm, then publishes a new version with that version's settings and rebuilds the public pages. It never deletes anything.

Each publish also regenerates `sitemap.xml` and `llms.txt`. Every sitemap URL includes a last-modified date: the directory homepage uses when the directory itself was last saved; each entry and content page uses when that entry or page was last saved. Search engines use this to decide what to recrawl.

`llms.txt` is a short Markdown overview for AI tools (`/llms.txt` on a custom domain, or `/directories/{your-organisation}/{your-directory}/llms.txt` on the Layercake site). It names the directory, repeats the SEO description (or the directory description), says how listings are categorised, explains that each listing lives at its own address, and links the homepage, the pages in your navigation, and the sitemap. Pages you have published but hidden from navigation are listed under Optional. Listings marked noindex, and anything not yet published, are left out. There is nothing to edit by hand: change the directory title, SEO description, categories, or pages, then **Publish** again. On a custom domain, the links inside the file use that domain.

The published homepage has a fast search across each listing's public content (name, acronym/slug, description, body, keywords, website, location, tags — no account or API key needed). Results are ranked by relevance, not just by whether a word appears: a visitor's search needs every distinctive word, a word that appears in almost every listing (such as "association" in a directory of associations) counts for very little and only when it is in a listing's name, keywords, tags, description or location rather than its body text, and a match in a listing's name ranks above one deep in its body. Filler words such as "find", "for" and "of" are ignored. Directories already published need a **Publish** to pick this up. Alongside that, when entries have coordinates set, there is when entries have coordinates set, a pins-only map whose markers follow the same result set, plus a working filter rail built from the directory's attached categories (see **Categories** below). If the directory's **AI** tab has Help me choose instructions set, visitors also get **Ask AI** — see **Ask AI (formerly Help me choose)** below. The search box itself never calls Claude.

**Location search** is optional. On the directory **Settings** tab, turn on **Location search** and **Publish** again. Visitors then get a **Distance from** filter (a town, city, or postcode, plus 5, 10, 25, or 50 miles, and **Use my location**). A search such as “ultimate frisbee near Stroud” fills that filter and keeps “ultimate frisbee” as the keywords, so a club in a nearby town can appear even when its listing does not contain the word Stroud. Listings need coordinates. With location search off, the homepage stays keyword search only.

The header, mobile menu, and footer on every published page are generated from the **Pages** tab (see **Content pages** below): a Home link back to the directory, plus your pages in the order you set. Child pages appear in a dropdown on desktop and an expandable section on a phone.

**If publishing succeeds but the public page doesn't work:** the panel will now tell you directly if page generation was skipped or failed (previously this failed silently). The most likely reason: Layercake staff can see and use the Directories UI for any customer without it being explicitly turned on for them, but generating a real public page still requires **Directories & Categories** to be allowed under that customer’s **Plan & entitlements → Beta access**. Save the change, then publish again.

If generation fails with a temporary file-host error (for example "Blob service is currently unavailable"), the directory is already published — only the public HTML failed to rewrite. Click **Retry** on the Publish tab; you do not need to publish a new version.

### Look & feel

For help with the current tab, choose **Ask Pip about this**. See [Ask Pip](#ask-pip-preview).

Under **Experience › Look & feel** (owners and managers only; the old **Design** link redirects here) you set how the published directory looks. Choose **Brand**, **Site styles**, **Page areas** or **Themes**. All sections share one draft. Links such as `…/look-and-feel?tab=footer` still open the relevant section.

1. In **Brand › Colour palette**, name your colours with **Rename** or use **Add colour**. Use six-digit hex values. Each colour lists the styles linked directly to it. Unlink a colour you added before removing it. Choose heading and body fonts under **Brand › Fonts**.
2. In **Site styles › Colours** or **Typography**, choose a named colour or brand font above a setting. Change that brand value to update every linked style. Choose **Custom** to keep the current value and edit it independently. Existing directories start with independent values. New blank directories link the five starter colours and both fonts.
3. In **Page areas**, choose **Header**, **Hero banner**, **Listings**, **Ask AI** or **Footer**. Header and footer colours can follow a **Site default**, use a named colour or stay custom. Choose Custom for gradients. **Reset to default** reconnects a region to its site colour, restores a starter brand role or restores the Natural value for other site colours. For Ask AI it restores automatic styling.
4. Switch the sample preview between **Desktop** and **Mobile** and try **Homepage**, **Entry page** and **Content page**. Select the header, body or footer to jump to its settings. Ask AI has its own preview. These are illustrations with sample content.

- **Save and publish are separate.** The bar at the bottom shows how many changes are unsaved. **Save** writes them; **Discard** reverts to the last saved look (after a confirmation). Saving does not change the live site: open **Publishing** (or follow the **Review and publish →** link that appears after a save) to put it live. Leaving the page with unsaved changes asks you to confirm.
- **Theme** — **Your themes** lists looks your organisation saved (visible from all its directories); the one matching your current colours and fonts is marked **In use**. Use the **⋯** menu to **Apply**, **Rename** or **Delete**. **Save current as theme** asks for a name. **Built-in themes** — Natural, Midnight, Coastal, Heritage and Slate — each have an **Apply** button. Applying replaces colours, fonts, header and footer styling and asks first if you have unsaved edits. Built-in themes keep your logo, favicon, banner, site name and text sizes; a theme you saved also carries the logo, favicon and banner it was saved with. Applying copies the palette and replaces its links. Existing Ask AI colour overrides stay as custom values. Changes to a saved theme do not propagate to other directories.
- **Logo & identity** — upload a primary logo, optional reversed logo for dark backgrounds and square favicon (PNG, JPG or WebP up to 2 MB each). Set a site name or leave it blank to use the directory name. **Header** controls logo version, height (24–240 px) and whether to show the logo, site name or both. The selected logo also feeds system emails.
- **Site colours** — choose colours for buttons and links, backgrounds and surfaces, text, badges and tags. Readability badges warn about contrast without blocking saving.
- **Ask AI** — colours for the Ask AI sidebar and its buttons: accent, text on accent, tint, text on tint, border, panel background, your message bubble and text, and the floating launcher with its text. Every colour is optional; anything left blank follows your Primary colour, so switching theme restyles Ask AI too, and a colour you set stays when you change theme. Hover a colour to outline where it is used in the preview, which shows the open panel with AI picks applied. Readability badges cover the four text-on-colour pairs. A value that is not a hex colour is not saved. **Reset Ask AI colours** clears them all, and a checkbox hides the floating Ask AI button (it still appears while the panel is minimised). The tab only offers colours once Ask AI is turned on in the AI tab; if no accent is set and white text would be hard to read on your Primary colour, the default accent is darkened slightly so the text stays readable.
- **Typography** — heading and body fonts from a curated list of Google Fonts, with a live sample of each, and a table of text sizes: body (px) and headings 1–3 (rem), each with a sample at that size.
- **Header** — background (solid, or a linear/radial gradient with angle and 2–4 colour stops) and text colour with a readability badge (gradients are checked against every stop). Dropdown menus under the header use these colours too.
- **Hero banner** — an optional full-width image behind the header and the top of every published page (wide PNG/JPG/WebP, up to 5 MB) with a **banner height** slider. It fades into the page background colour. While a banner is set, the header goes 40% transparent so the image shows through, and the image runs 100px past the chosen height.
- **Listings** — how entries are laid out on the directory's home page. **Layout** is **List** (the default: one row per entry, logo on the left) or **Cards** (a grid of panels). Each card has a coloured stripe along the top, a badge with the entry's category, the name, the location (only when the entry shows its address), and a button line at the bottom; the whole card is the link to the entry. With a map beside the results you get two columns on a desktop screen; without a map, three or four; on a phone, one. Search, filters, distance and Ask AI work the same in both layouts. When Cards is on:
  - **Colour cards by** picks the category whose colours set each card's stripe and badge. **Automatic** (the default) uses the first single-choice category that has colours; the hint says which one. **Don't colour** gives every stripe your Primary colour. Colours come from each category value's colour in **Categories** — if the category you pick has none, a link takes you there. An entry with no value in that category, or a value with no colour, gets the Primary colour. The filter options for that category (and the chips above the results when one is selected) show a small dot in the same colour, so visitors can read the colours.
  - **Show summary on cards** adds the entry's short description (up to three lines) and up to three tags. Off by default.
  - **Button text** is the line at the bottom of every card, followed by an arrow (default "View details", up to 30 characters).
  Applying a built-in theme never changes these settings; a theme your organisation saved carries the settings it was saved with. Save, then publish, for the change to appear.
- **Footer** — background (same editor as the header, colour stops behind **Edit colour stops**), and text, link and link-hover colours with readability badges. **Match header** copies the header background and keeps the footer in step with it until you untick it. Every published footer also carries a **Built on Layercake Maps** panel with no settings of its own; its colours follow your footer background, text colour and primary colour.

Corner radius isn't built yet. Logo and favicon uploads only accept PNG/JPG/WebP — SVG isn't supported (the underlying storage bucket deliberately restricts SVG uploads platform-wide).

### Entry pages

Every published entry page has a fixed shell — a **hero band** (a landscape logo tile, or the organisation's initials if it has no logo; the name as a large heading; a one-line summary drawn from the entry's meta description, or the first sentence of its notes if that's blank; and a chip for each category the entry holds a value for, each linking to that filtered view of the directory) — above a **breadcrumb** (Directory → the entry's first single-select category → its name). When claims are open on the entry, a full-width **Claim this listing** banner sits between the hero and the two-column layout (see *Claim banner* under Claims). Below the hero, a two-column layout holds the body sections on the left and a sidebar on the right: a **Contact & address panel** (Visit website button, Contact button when messaging is on and the entry has an email address, the website's domain, and the address), a **map card** (the interactive directory map showing only this entry's pin, centred, with no zoom bar, when a map is attached to the directory; otherwise a static map thumbnail if the entry has coordinates), then **Directory attributes** (every single/boolean category, including "—"/"No" for values the entry doesn't hold) and a chip list per multi-select category. A full-width **Related entries** section (up to 4, sharing a tag) sits below the two-column layout. On narrow screens, the whole sidebar (contact, map, attributes) renders before the body text, not after. Every one of these appears exactly once on the page — none of it is duplicated between the hero, sidebar, and body.

Under **Experience › Entry pages** (owners and managers only), you control the order of the sections (blocks) in the *main column*: hero image, photo gallery, accreditation badges, notes, evidence, product tiles, links, and one block per category attached to this directory (shown as clickable tag chips). **Logo, Name, Address and Contact details are no longer configurable here** — those moved into the fixed hero and sidebar described above, so adding one of those four blocks back on this tab has no visible effect on the published page (they're kept only so an existing saved layout doesn't error).

- **Reorder a section** by dragging it, with the ▲/▼ buttons, or with the keyboard (focus the ⋮⋮ handle and press Alt + Up/Down). Click **×** to leave it out entirely — removing a block only hides that section; the underlying data (e.g. notes) is kept and reappears if you add the block back later.
- **Show** (checkbox per section) — untick to hide a section on the published page without removing it. Its heading and "On this page" chip disappear too; the section and its settings stay in the list, dimmed, and reappear when you tick it again. Hidden sections are skipped in the preview as well.
- **+ Add section** adds one you've previously removed, or a category's tag block.
- **Heading on page** (optional, per section) — when set, the published entry page wraps that block in its own anchored section with a heading, and adds a chip for it to the sticky "On this page" bar at the top. Leave it blank for a section that should just render inline with no heading or chip. The **Evidence** section does not show its own heading automatically — give it one (e.g. "Evidence") to get one back.
- The **preview** on the right shows an entry you pick from the directory (or a placeholder if it has none yet) reflecting your unsaved changes — it approximates only these main-column blocks, not the fixed hero/sidebar, which don't change based on anything set on this tab.
- Use the bar at the bottom to **Save** (or **Discard**), then **Publish** from the Publishing page for it to reach the live site.
- **Additional templates**: click **+ New template** (it asks for a name and what it applies to) to create a layout that only applies to a specific **group** or **category term** — e.g. a different page layout for entries tagged "Healthcare". Only one template can target a given group or term; entries with no matching template use the **Default** layout. Switch templates with the **Template** selector, which shows how many entries use each one.

A directory that has never opened this panel keeps its original section order — nothing changes until you save a layout here.

### Page blocks

Entry pages and content pages can be built from **blocks**: reusable sections such as a heading, rich text, a callout, an FAQ, a table, cards or a list of actions. Blocks work the same way on both, and the same editor appears in three places: an entry's **Content** tab, the **Pages** screen, and (for listing owners) the Listing Manager.

**Switching a page to blocks.** A page uses its standard layout until you open it and choose **Switch to blocks**. It looks the same afterwards: its notes become a Rich text block, and its standard sections (hero image, photo gallery, links, contact panel, map and so on) become blocks you can move, edit or remove. The old notes editor and AI draft step are hidden once a page uses blocks. **An entry's notes are never lost when you switch:** if the page showed its notes, they become a visible Rich text block; if the page's layout had left the notes out or hidden them, they still become a Rich text block, marked **Hidden from visitors**, at the end of the main column, so nothing is published that was not before. Change its **Visibility** under Block settings to show it. Every switched entry has this text block, empty if it had no notes. Notes written or imported *after* the switch (AI content generation, CSV import, restoring a version) update the block automatically, as long as nobody has edited the block; once someone edits it, it stays as they left it and later notes do not change it. If you delete the block, later notes are not added back. There is no automatic switch back.

**Editing a page's blocks.** The editor shows the page as three regions: **Hero**, **Main** and **Sidebar**.
- **Add block** puts a new block in a region. Pick one from the block list or, if the directory has a library, from **From the library**. A form opens for its content and a collapsible **Block settings** (anchor ID, theme, spacing, visibility: everyone, desktop only, mobile only, or **Hidden**, which keeps the block in the editor but shows visitors nothing). **Cancel** discards your changes; **Save** applies them.
- **Reorder** by dragging a block's handle, or with the keyboard: focus the handle, press Space, use the arrow keys, press Space again. The **⋯** menu has **Move to Hero / Main / Sidebar**, **Use the template again**, **Save as library template…** (Owners and Managers) and **Remove**.
- Rich text, FAQ, table and the other content blocks check what you type (required fields, lengths, links and image addresses) and say what to fix. Pasted scripts and unsafe links are not allowed and are removed when the page is built.
- Changes apply to the page straight away in the editor. As with other edits, the publish box shows **Unpublished changes** until you publish.

**The block library (Owners and Managers).** **Experience › Page blocks** lists the directory's templates: content you set once, such as a safeguarding notice. A page's block starts as a copy that stays linked to its template, so editing the template updates every page that has not changed its own copy; a page whose editor has changed it is marked **Edited here** and no longer follows the template. For each template you can:
- **Add to every page** so new pages get it automatically, and **Add to existing pages** to add it to pages that already exist (each page is switched to blocks first so it keeps its content; pages that removed the block get it back).
- **Lock position**: editors cannot move or remove it; it stays at the start or end of its region.
- **Lock content**: editors can see it but not change it, and it always shows the template's wording.
Owners and Managers are never limited by locks. Deleting a template keeps what each page shows today, and those pages stop following it.

**Who can edit.** Owners, Managers and platform staff can edit any block and manage the library. Other team members and listing owners can edit blocks on their pages, except blocks an administrator has locked (shown as **Position locked** or **Content locked**, and view-only where content is locked).

Visitors do not need to do anything differently. An FAQ question that opens and closes is recorded as an engagement event (`listing_faq_toggle`), and links in blocks are recorded as call-to-action clicks.

**Editing on the page (the page editor).** From an entry's **Content** tab choose **Open the page editor**, or from **Pages** choose **Edit on the page**. Listing owners open it from the Listing Manager's **Listing** tab. The editor takes the whole window: only a dark header with a **Back** button, the page's name and whether it is saved, a **Listing content / SEO** toggle (**Page content / SEO** on a site page), an **Editor / Preview** toggle, **Save draft** and **Publish**.
- **Editor** shows the listing as visitors will see it, without the site's own header and footer. Hover a block for its outline and toolbar (Edit, Move up, Move down, Remove, plus **Position locked** or **Content locked** badges); click a block to edit it. The left panel adds blocks (**+** puts a block in the first region that accepts it) and, under **On this page**, lists every block with the same actions and a **Move to…** menu, so everything works from the keyboard.
- **Preview** removes every control and shows the page exactly as visitors see it, at **Desktop** or **Mobile** width (390 px).
- **Drag and drop.** Drag a block from the left panel onto the page, or drag a block by its grip (⋮⋮) in its toolbar. While you drag, each region is outlined: dashed where the block can go, faded and labelled "Doesn't accept …" where it cannot, with a line showing where it will land. Press Escape to cancel. Dropping a new block opens it for editing. Every move also has a non-drag way: the **+** button, the toolbar arrows, and the **Move to…** menu under **On this page**.
- **Undo and redo** (the arrows in the header, or Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z) step back and forward through your unsaved changes. Saving starts a fresh history.
- **Editing a block** opens a panel with the form and a **live preview** that updates as you type, using the directory's own look. Cancel closes it without changing the page; if you had changed something it asks first.
- **SEO** (the toggle in the header) has the search title and description with live counts, the page address, social sharing and indexing settings on the left, and on the right a live search result, a live social card and **checks** (title and description missing, short or too long, leftover [bracketed] placeholder text in the title, description or blocks, and noindex). Each check says OK, Check or Fix in words. SEO changes are part of the same draft: Save draft saves blocks and SEO together. Listing owners can edit the title and description only.
- **Save draft** saves your changes together; until then they live only in the editor, and **Back** asks whether to stay, discard or save first. If someone else saved the page in the meantime you are told and asked to reload before saving.
- **Publish** puts **only this page** live: other pages, the navigation, the listings page and the sitemap are not changed. It saves your draft first, checks every block, shows what will go live and asks you to confirm. It refuses, with the reason, if the directory has never been published, if this page has never been published (publish the directory first so it joins the navigation and listings), if the page is switched off, if the page changed since you loaded it, or if a block has a problem. Whatever is saved in the draft, including SEO settings, goes live. If the SEO checks found anything to look at, the confirmation lists it and offers **Publish anyway**.

### Archiving or deleting a directory

From a directory's page (owners and managers only):

- **Archive** — hides the directory from your list; entries are kept. If a map uses this directory as its live pin source, archiving does **not** remove it from that map's public embed — you'll see a warning naming the map(s); archive or delete the map itself to take it out of public view.
- **Delete** — permanently removes the directory and all its entries. Requires typing **DELETE** to confirm. If a map uses this directory as its live pin source, you'll see a warning naming the map(s) — deleting the directory removes that link and the map reverts to being manually-edited data, rather than losing its pins with no explanation.

### Reordering lists

Anywhere you can change the order of a list (a directory's or map's attached categories, map filter fields and groups, directory pages, entry page sections, and the lists of links, product tiles, media, team members, evidence and accreditation schemes), every row has a **grip handle** on the left and a **⋯ menu**.

- **Mouse:** drag the handle to the new position and let go. Press **Esc** or drop outside the list to cancel.
- **Touch:** press and hold the handle for a moment, then drag. Scrolling the page still works anywhere else.
- **Keyboard:** Tab to the handle, press **Space** or **Enter** to pick the row up, use **↑ / ↓** (or **Home / End**) to move it, **Space** or **Enter** to drop, **Esc** to cancel.
- **⋯ menu:** **Move to top / up / down / bottom**, plus the row's other actions.

On lists that save by themselves, the new order is saved the moment you drop, with an **Order saved.** message and an **Undo** button for a few seconds; if saving fails, the list goes back to the old order and says so. On lists inside a form (entry page sections), reordering counts as an unsaved change until you click **Save**. Directory pages can be nested one level: drag a page 32px to the right (or press **→**) to nest it under the page above, and left (or **←**) to move it back out. Reordering a directory's lists (and attaching or detaching a category) turns its publish status amber, **Unpublished changes**, until you publish.

### Categories

**Categories** (`/client/categorisations`, owners and managers only) are reusable taxonomies — e.g. "Sector" or "Region" — shared across every map and directory you own. They're separate from a directory's simple **Group** field:

- **Group** is per-directory, single-value, and drives the CSV import `group_name` column.
- A **category** has its own term list, and an entry, directory, or map listing can carry any number of terms from it.

When creating a category, choose its **facet type** — this can't be changed later:
- **Tags** (the original behaviour) — an entry can carry any number of the category's terms.
- **Single choice** — an entry can carry at most one term (e.g. Region); picking a different value replaces the previous one.
- **Yes / No toggle** — a plain on/off switch (e.g. "Awards chartered status") with no term list to manage.

Add a label and, for Tags/Single choice, a set of terms (each with an optional colour) — a new category isn't usable anywhere yet. To make it usable, **attach** it to one or more maps or directories: on a map, from the Filters panel; on a directory, from **Content › Categories** (that page only chooses which categories are available; tags are applied to individual entries, not to the directory itself). The same category can be attached to any number of maps and directories independently, and detached again at any time — attaching/detaching doesn't delete any tags already applied. Where a directory or map has several categories attached, use the ▲/▼ buttons next to each one to set the order they're offered in. Archiving hides a category without losing its tags; permanent deletion (typing **DELETE** to confirm) removes the category, its terms, and every tag using it.

Once a category is attached to a directory, it appears as a checkbox picker (Tags), a set of single-pick chips (Single choice), or a switch (Yes/No):
- On that directory's **Settings** tab, to tag the whole directory.
- On an entry's create/edit form, to tag that entry.

Only categories attached to that specific directory (or map) are offered — attach it first if you don't see it.

A published directory's site has a search box and a filter bar built from your attached categories. On the published site, a **Tags** category renders as a compact multi-pick dropdown (its terms live behind a "Any"/"N selected" button, with a search box inside the panel once there are more than 8 terms) rather than a wall of buttons — this keeps the bar readable as you attach more categories to a directory. **Single choice** still renders as a native dropdown, and **Yes/No** as a switch. See `docs/DIRECTORIES.md` for the roadmap of what's still ahead (portal-side faceted filtering). On desktop, the filter bar spans the full width above the results, which take two-thirds of the width with the map (if one is attached — see **Directories** under a map's Data tab, above) alongside at one-third. Each result is two columns: a logo cell on the left (full height of the row, background colour filling the cell, logo centred) and the name, description, address, and category on the right. On smaller screens the page layout stacks instead: filters sit above the list, and a **List / Map** toggle switches between the two rather than showing them side by side; on phone-sized screens the filters also collapse into a **Filters** drawer you open on demand. Filtering or searching the directory narrows the map's pins the same way it narrows the list; the map embed itself only shows its own controls (zoom, clustering) here, not a second copy of the search box or results.

### Entry details: evidence, media, team, accreditations, links and product tiles

Open an existing entry (**Edit**) to see these below the main form — they're not available until the entry has been saved once, since they attach to the entry's own record:

- **Evidence** — record a claim (e.g. "No riding") with an optional value, source URL, date checked, confidence (Verified / Unverified / Disputed), and note. Where something couldn't be verified, record that rather than leaving it blank.
- **Media** — pick a gallery photo (PNG/JPG/WebP, max 5MB) to see a preview, then either type alt text or click **Generate with AI** to have Claude describe the actual image (not just guess from the entry's name) — alt text is required before you can upload. Mark one image as the **hero** image.
- **Team** — the people shown publicly on this entry (Claimed Directory Listings epic). Name, role/title, photo URL, and a short bio; **Hide**/**Show** without deleting. Separate from who's allowed to *edit* the listing (that's the claim's own Users tab, once the entry is claimed). Listing owners and editors don't have a Team tab in the Listing Manager (removed 2026-11-13), so only admins and client staff manage these people — a CEO can be shown here without editing access, and a claim editor can have editing access without appearing here.
- **Accreditations** — a checkbox list of the accreditation schemes your directory has defined (see below); tick to grant, untick to remove. Nothing to check if the directory hasn't defined any schemes yet.
- **Prominent links** — this entry's own link tiles (distinct from the directory-level ones below), e.g. a booking page or brochure. Primary/secondary styling, open-in-new-tab, and a sponsored/affiliate flag are all set per link.
- **Product tiles** — external booking cards (e.g. a Viator listing): title, image, price, currency, rating, provider, and a destination URL. These never affect where an entry appears in search or listings.
- **Show publicly** checkboxes (in the main form) control which contact fields — phone, email, website, address — will appear once the entry is published; there's no public page yet, so these have no visible effect today.

### Directory-level accreditation schemes and prominent links

On a directory's **Accreditations** and **Prominent Links** tabs (owners and managers only):

- **Accreditation schemes** — define the badges entries can hold (name, issuing body, badge image, description, verification note). Archiving a scheme hides it without losing which entries hold it; deleting it removes it from every entry that holds it.
- **Prominent links (directory homepage)** — link tiles for the directory as a whole, separate from any single entry's own links.

### Claims

**Claimed Directory Listings** requires the Professional plan or above. On a directory's **Claims** tab (owners and managers only):

- **Overview** — claim activity and commercial analytics, once claiming is in wider use.
- **Claims** — a searchable, filterable list of every claim against this directory's listings, with a **Create claim** button:
  1. Pick one of this directory's unclaimed listings.
  2. Enter the owner's name and email.
  3. Verify: either against the listing's own website domain (automatic — the owner's email domain must match), or an **admin override** with a required note, for cases where the organisation's email and website domains legitimately differ.
  4. The claim is created and verified in one step. Click a claim's row to expand it and: send (or resend) a magic-link sign-in invitation to the owner, record a payment status for an offline/invoiced arrangement, **Activate** the claim once ready, **Transfer ownership** to someone else (enter their email — see below), and **Suspend**/**Reactivate**/**Revoke** it later. Revoking keeps the historical record but frees the listing for a new claim, and republishes that one listing so **Claim this listing** comes back on its public page. **Activating** republishes that listing too.
- **Settings** — turn claiming on or off for this directory, choose **how claims are handled** (below), set the price, currency, and payment type (one-off or annual recurring), and write the introduction shown to an organisation before it starts claiming a listing.

Without the Professional plan, the tab shows an upgrade message instead of these controls. Claims can now be created two ways: manually by an admin (above), or by the organisation itself — see below. There's still no online payment; a self-service claim activates immediately once the organisation verifies its email, and an admin-created claim's payment status is still recorded manually. Online payment ships in a separate, later epic.

#### Automatic or manual claims

Under **Claims → Settings**, **How claims are handled** has two options:

- **Automatic verification** (default): the visitor enters a work email that matches the listing's website and signs in with an emailed link (see *Claiming a listing yourself* below).
- **Manual review**: the claim dialog asks for **Your name**, **Email** and a **Message**, and **Send request** emails them to the mailbox you enter under **Send requests to**. Nothing is verified automatically and no sign-in link is sent. Reply to the email to talk to the person (their address is the Reply-To).

Every request also appears straight away in the **Claims** list with the status **Awaiting review**, which reserves the listing so nobody else can claim it meanwhile (the claim banner and dialog disappear from that listing's public page straight away, even if the page hasn't been republished, and nothing is shown in their place). Expand the row to read their name and message, then **Approve request** (optional note) to make them the listing's owner, or **Revoke** to reject it and free the listing again. Approving verifies the claim and lets that email sign in; you can then **Send invitation** and **Activate** as for any claim. Until a claim is approved, nobody can sign in to manage the listing: a sign-in link sent to that email gives no access.

The email is a notification: the request is recorded and reviewable in Claims even if email isn't set up or fails. Emails are sent with the directory's own email settings (Settings → Email sending): messaging must be enabled with a sending profile chosen, and in test mode the request goes to the test recipient instead of your mailbox. The same person asking about the same listing twice in a day is only emailed once. Each request is also stored for the record. Changing the mode takes effect on listing pages the next time the directory is published. Visitor activity is recorded as `listing_cta_click` (`cta_type: claim`) when the dialog opens and `listing_claim_request_sent` when a request is sent.

#### Claim banner

Under **Claims → Settings**, the **Claim banner** section controls the call to action shown on every unclaimed listing while **Claims enabled** is on (there is no separate switch: turning claims off hides the banner too).

- **Heading, Body text, Button label** (80, 240 and 30 characters). Required while claims are enabled. You can use **`{{org_name}}`** (the listing's name, with or without spaces inside the braces) in any of the three; use **Insert variable…** beside a field to add it at the cursor. An unknown variable such as `{{foo}}` shows a warning and is left blank on the page. Organisation names are always shown as plain text.
- **Secondary link label and URL** (optional, e.g. "How claiming works"). The link only appears when both are filled in; the URL must be `https://…` or a path starting with `/`.
- **Four colours**: button and icon, button text, banner background, banner border.
- A **live preview** (desktop or mobile width) uses the directory's fonts, your unsaved values and the first unclaimed listing's name.
- A **contrast warning** with the ratio appears if the button text on the button colour, or the body text on the banner background, is below 4.5:1. It does not block saving. Note: the default theme's grey body text on the default banner background is 4.1:1, so the warning appears out of the box; darken the background or the theme's muted text colour to clear it.

Changes reach the public site the next time the directory is published. Everyone who can edit Claims settings (Owner or Manager) can edit the banner. Visitor activity is recorded as `claim_banner_view`, the button's `listing_cta_click` (`cta_type: claim`), and `claim_banner_secondary_click`.

### Claiming a listing yourself (self-service)

When a directory has claiming enabled (Settings tab above) and the listing has no claim already in progress, its public page shows a **Claim this listing** banner between the listing's heading and its details. Clicking the banner's button shows the directory's own introduction and price, then asks for a work email:

1. **Enter your work email.** It must use the same domain as the listing's own website (e.g. `you@ioic.org.uk` for a listing whose website is `ioic.org.uk`) — personal email providers (Gmail, Outlook, etc.) aren't accepted as proof of organisational control.
2. If the domain matches, a sign-in link is emailed immediately — no payment, no waiting for an admin.
3. Clicking that link signs you in on the directory’s own login page — the same header and layout as the rest of the site — and activates the claim straight away. The listing’s public page updates automatically at the same time (no button, correct provenance). **Edit your listing** on that page opens the **Listing Manager** (see above), still on the directory’s address.

If your email domain doesn't match the listing's website (a common, legitimate situation — e.g. a rebrand, or a listing whose website belongs to a parent organisation), self-service can't verify you — ask the directory's admin to create the claim manually with an override instead.

Once a claim has started on a listing (self-service or admin-created), the claim banner disappears from that listing's public page until the claim is revoked. Revoking puts **Claim this listing** back. A listing page that was published while a claim was active already contains the banner, hidden, so it can reappear without another publish. A page built before that still needs one **Publish** of the directory after the revoke.

#### Claimant login link

While **Claims enabled** is on (and your plan includes claims), every page of your published directory shows a person icon at the end of the header (on a phone it sits beside the menu button). Its name is **Listing login**. It opens a login page on your directory’s own address, where a claimant enters their email and is shown “Check your email”. When the directory has an active custom domain, that email opens the same login page on the directory’s address, inside the directory’s own header and layout. Once you are signed in, that icon shows your organisation’s logo or initials and opens an account menu: **Edit my listing**, **View public listing**, and **Sign out**. Clicking it no longer returns you to the login form. **Edit your listing** opens the Listing Manager on that same address, with the directory’s header rather than the Layercake Maps header. Without a custom domain, the email opens the Listing Manager on the Layercake address. There is no separate switch: turning claims off removes the icon, but only after you **Publish** the directory again. Clicks on the icon are counted in Insights as `claim_login_click`.

**Signing in as a claimed listing's owner or editor:** after an admin (or, for an editor, the claim owner) sends an invitation, the recipient opens the login page on the directory, enters their email, and gets a one-time sign-in link — no password. The invitation and the sign-in link are branded emails from the directory (wording editable under [System emails](#system-emails-branded-editable)); a sign-in link is only sent if that email belongs to a live claim, and the page shows the same "check your email" message either way. The link returns to that same login page. **Edit your listing** opens the Listing Manager. If they're linked to exactly one listing, that opens it straight away; linked to more than one, they choose which to open first.

The Listing Manager shows the listing name, the signed-in person's role and the claim's status, then four tabs. **Editing any of them requires the claim to be Active** — a claim that's only verified or payment-pending can look but not touch yet:

- **Listing** — the page's blocks (see [Page blocks](#page-blocks)), or, until you switch the listing to blocks, the rich-text editor for its body content. Choose **Switch to blocks** to arrange sections, add text, FAQs, tables, cards and links, and move or remove them. The directory's administrators may have added blocks (for example a safeguarding notice) and can lock them: a locked block shows **Position locked** or **Content locked** and cannot be moved, removed or (for content) changed by you; everything else on the page is yours to change. Once a listing uses blocks, the text editor, **Generate with AI** and **Save listing content** are hidden, because the text is now a block. Changes to blocks are saved as you make them; press **Publish** to put them on the public listing. The rest of this bullet describes the text editor. A **Generate with AI** button puts a draft in the editor. The AI works from the details held for the listing, including the web address in Contact details, and follows the drafting prompt the directory's administrators set. Nothing is saved or published until you press **Save listing content** and **Publish**. If you have unsaved edits you're asked before they're replaced. **View drafting prompt** (in the note under the title, and in the side panel) shows that prompt read-only. The button is greyed out, with a hint, when the listing has no web address or the claim isn't Active.
- **SEO** — page title and meta description.
- **Contact details** — website, email, phone, and address, each with its own "Show publicly" checkbox.
- **Users** — anyone linked can see who else has access; the **owner** can invite a new editor (name + email — sends them their own magic-link invitation immediately) and remove one. The owner themselves can't be removed here directly — use **Transfer ownership** below instead.

Every edit marks the listing's content as organisation-managed (shown under the Listing tab as "Source: Claimed organisation · Last edited …"), so a future automated content refresh won't silently overwrite what an organisation has written.

**Transferring ownership:** on the Users tab, the current owner can hand ownership to anyone else by entering their email under "Transfer ownership to a new person" (an admin can do the same thing from the directory's Claims tab). What happens next depends on who that email belongs to:

- If it's someone already listed as an editor **who has signed in before**, ownership moves immediately — no further steps needed. The old owner becomes an editor; the new owner can now do everything an owner can, including transferring ownership again later.
- Otherwise (a brand-new email, or an editor who was invited but never actually signed in), that person gets a magic-link invitation. Ownership only actually moves once they click it and sign in at `/claim/login` — until then, the current owner stays the owner.

**Publish** is live once the claim is Active: it republishes only that one listing's own page — never the directory homepage, its own search-result row, any other listing, or any directory-wide setting. Because of that isolation, publishing an edit today updates the listing's dedicated page immediately, but its homepage summary card and its entry in sitemap.xml won't reflect the change until the directory's next ordinary (admin-triggered) publish. **Preview** is visible but disabled — not part of this epic's scope.

### AI content generation

On a directory's **Content › AI enrichment** page (owners and managers only), the panel lets Claude write each entry's page content for you:

1. **Set a content prompt** — describe what you want written (e.g. "a warm, factual 2–3 paragraph description covering what this organisation does, who it serves, and why it's included"). Leave it blank to turn this off for the directory.
2. **New entries** with no content yet are written automatically once a prompt is set — this can take a couple of minutes, since it runs in the background rather than instantly.
3. **One entry, any time** — on that entry's **Content** tab, click **Generate with AI**. This always runs immediately, even if the entry already has content (you'll be asked to confirm, since it overwrites what's there).
4. **The whole directory at once** — click **Generate all entry content**. This regenerates *every* entry's content, including ones you've already written by hand, so it asks you to type **CREATE** to confirm before it starts. It queues in the background; a progress card shows how many entries are done while it runs, and you can leave the page.

**How each listing is written.** Every entry goes through three steps, so the listing is built from research and not from the data held about the entry:

1. **Research.** Claude reads the supplier's own website (the web address on the entry, plus a few of its most informative pages) and, when your organisation's AI provider supports web search, looks for independent sources too. It records specific, source-backed facts, and notes anything it couldn't confirm. Those notes are kept internally for your team and are never published.
2. **Write.** Claude writes the listing from those findings only, following your content prompt for voice and structure. Any instruction in the prompt to browse, research or produce SEO fields is ignored at this step: research is already done, and SEO titles, descriptions and keywords are filled in separately (see **SEO metadata backfill**).
3. **Check.** The draft is rejected if it sounds like database documentation ("recorded range"), mentions missing information or verification, includes SEO text, or doesn't use the supplier-specific details that were found. It gets one rewrite; if it still fails, nothing is saved.

If research doesn't find enough (for example the website can't be reached, or there's very little to say), **the existing listing is left exactly as it was** and the job is marked failed with a plain reason, such as "Couldn't research Oxton Organics well enough to write a listing… Check the website address is correct and publicly reachable." Fix the website address, or add one, and run it again. Because each entry is researched, runs are slower than before: expect roughly a minute per entry, and a few entries per two minutes for a whole-directory run.

Every save — whether you typed it or AI wrote it — is kept in that entry's **version history**, shown at the bottom of the Content tab. Click **Restore** on an older version to load it back into the editor for review; it doesn't go live until you click **Save notes**, so nothing is ever silently lost, even after a bulk regenerate.

### SEO metadata backfill

The next panel on the **AI** tab shows how many active entries are missing any of their SEO/social fields (meta title, meta description, keywords, social title, social description, AI summary) and lets you fill them all in one go:

1. It tells you upfront how many entries are missing something, before you click anything.
2. **Backfill missing metadata** queues a background job for exactly those entries — never entries that already have everything, so there's nothing to confirm or type first (unlike "Generate all entry content" above, this can't overwrite anything you've written). A progress card shows how many entries are done while it runs, and you can leave the page.
3. New entries missing any of these fields get them filled in automatically as they're created, without needing this button at all.
4. Each field this fills in shows a small "auto-drafted by AI" note on that entry's own Search & Metadata tab, so you know it's worth a quick look — though there's no obligation to change anything.

This is separate from the single-entry **Generate with AI** button on an entry's own Search & Metadata tab, which works immediately and lets you review before saving; this panel is for catching up a whole directory's backlog at once.

### Ask AI (formerly Help me choose)

Below the content panel on the same **AI** tab, a second panel controls **Ask AI** on the published site (not the main search box). The tab and panel are still labelled "Help me choose" in the admin; visitors only ever see **Ask AI**.

1. **Set Help me choose instructions** — free text describing how the AI should interpret a visitor's circumstances and pick relevant entries. Leave it blank to turn this off — the published homepage then has keyword search only, and no Ask AI controls.
2. Once instructions are set, visitors get **Ask AI** as a chat sidebar docked beside the results. They can open it from the **Ask AI** button next to Search, the "Describe your situation" line under the search box, the **Narrow these N with AI** chip beside the result count, or a floating **Ask AI** button at the bottom right (after scrolling past the search box; you can switch that button off in Look & feel › Ask AI).
3. With nothing searched, Ask AI opens by asking what the visitor is looking for (support for them or their business) and their profession or industry, using your directory's own **Industry sector** options as quick answers. If the visitor has already searched, it says what it sees ("I see you've searched for…") and works from just those results. The AI may ask follow-up questions (often with tap-to-answer options), then shows its picks as cards (with **View entry** and **Show on map**) and applies them to the list, result count and map. Picked entries get a short reason, the heading shows a **Picked by Ask AI** pill, and its **×** (or **Show all N**) restores the previous results.
4. The panel has the controls you would expect in a chat window: **New conversation**, **Expand**, **Minimise** and **Close**, **Send** (which becomes **Stop** while the AI is thinking) and **Esc** to close. On phones it is a full-screen sheet, and Minimise collapses it to a bar at the bottom. The conversation and picks survive a page reload in the same tab.
5. **Let Claude search the web for extra context** (optional, off by default) — lets the AI look things up online to better understand a place, term, or accreditation. This never adds a result that isn't already an entry in the directory.

If Ask AI is busy (rate limited), visitors see a short "busy" message and a 60-second countdown; keyword search and filters keep working.

Turning Ask AI on sends visitors' conversation text (and, with web search enabled, related lookups) to Anthropic (Claude's API) — see `docs/DATA_AND_PRIVACY.md` for the full detail on this integration. The search box does not. Visitor use is counted in the directory's **Insights** (opens, messages sent, picks applied or cleared, thumbs up/down, rate-limit hits); message text is never recorded there.

### Content pages

A directory's **Pages** tab (owners and managers only) is for editor-built pages that sit alongside your entry listings — an "About" page, "How to join", a sector guide — rather than describing a single organisation. Together they form a small website around the directory: the page tree you set here is what visitors see in the header, on a phone menu, in breadcrumbs, and in the footer.

1. Type a title and click **+ Add page** to create one — it's saved immediately so you can start editing it.
2. The list on the left shows the hierarchy. Drag the ☰ handle to reorder pages, drop a page onto a top-level page to nest it (one level only — a page that already has children has to stay top-level), or drag a nested page back to the top level.
3. Select a page to edit its **Title**, **URL slug**, **Parent page**, **Navigation label** (optional shorter wording for the header; leave blank to use the title), **Show in site navigation**, **Published**, and its **Content**, written in the same rich text editor entries use. Published pages use that same sizing: paragraphs and lists match, and headings have space underneath them.
4. A published page with **Show in site navigation** turned off stays reachable at its URL and can still appear in breadcrumbs, but it is left out of the header, phone menu, and footer.
5. An unpublished page is omitted from the live site entirely until you publish it and republish the directory.
6. Child pages get a nested address, e.g. `/membership/why-join`. Changing a parent or slug changes that address; the previous address redirects after the next time you publish.
7. **Generate content with AI** — give Claude an outline (headings, bullet points, or a short brief) and it writes a full draft into the content editor for you to review; nothing is saved until you click **Save**. This only writes the page body — it never touches the SEO fields.
8. **Generate SEO with AI** — in the **Search engine (SEO)** section, drafts the **Meta title** and **Meta description** from the page title and whatever is currently in the content editor (including unsaved edits). It needs some page content to work from, and it never changes the content. Run it independently of, or after, the content generator; edit the result as you like — nothing is saved until you click **Save**.
8. **Meta title**, **Meta description**, and **Hide from search engines (noindex)** work the same as an entry's own Search & Metadata fields.
9. **Delete page** — if the page has children, you must choose to move them to the top level, move them under another page, or delete them too. The live site updates on the next publish.

Every content page also shows a breadcrumb under the header (for example **Home > Membership > Membership Benefits**). The logo/title in the header always links back to the directory.

---

## Map designer

The designer shows a **live preview** of your map. Use the header buttons to open settings panels. The preview omits the visitor zoom/fullscreen control so it doesn’t cover **Map Settings**; a small zoom-level readout stays bottom-left while you set the default centre and zoom. Published embeds still show the full zoom controls for visitors.

| Panel | What you can change |
|-------|---------------------|
| **General** | Name, slug, **description**, default center/zoom, clustering (saves automatically as you edit) |
| **Pin Design** | Marker style (pin, rounded pin, dot, custom icon), size, colour, border, favicon overlay, drop shadow — previews match the actual map size |
| **Panels** | Listing side panel layout and behaviour |
| **Groups** | Categories for listings; per-group style overrides (style, colour, border, icon) — drop shadow always inherits from Pin Design |
| **Map Style** | Presets, base map type, land/water/road colours, map detail levels, and map overlays |
| **Filters** | Create custom, filterable fields (e.g. Sector, Languages spoken); manage their options; choose which appear in the published search bar and how |
| **Publish Map** | Publish, view history, rollback, embed URL, subscription |
| **Search** | Set **Display options** (search panel, logo, title, groups key, listings — see below), upload a **logo**, and style the search panel (background colour & transparency, **font colour**, listing background, border, and transparency). Shows a read-only summary of your custom filter fields with a link to the **Filters** panel |

**Custom Icon pins:** upload your own SVG or PNG (max 200KB) instead of a built-in shape. It's shown exactly as uploaded — colour, border and drop shadow don't apply to it, and small/medium/large sizing still works. Groups can upload their own custom icon too, independent of the map's default.

Use the **Publish** button in the top navigation bar when you’re ready to go live. The button turns amber when there are unpublished draft changes. Publishing creates a snapshot visitors see on the embed; you can roll back to earlier versions from the publish panel.

### Map Style panel

Inside **Map Style** you can now customise the map in five sections:

1. **Presets** — Pick a ready-made style (Roadmap, Silver, Dark, Muted, Atlas, Satellite, Hybrid, Terrain).
2. **Base type** — Switch between Roadmap, Satellite, Hybrid, and Terrain.
3. **Colours** — Set **Land**, **Water**, and **Roads** colours.
4. **Map detail** — Tune visibility for places, businesses, transport, road labels, and administrative labels.
5. **Overlays** — Turn **Traffic**, **Public transport routes**, **Bike lanes**, and **Terrain & contours** on/off (**Traffic is off by default**).

Changes appear in the live preview immediately and are saved as part of your map draft.

### Filters panel

**Filters** let you add your own filterable metadata to a map — separate from Groups. For example a supplier directory might add **Sector**, **Languages spoken**, or **Membership tier**. Visitors can then narrow the map and list by those values.

1. **Create a field** — click **New filter field**, enter a **Label**, and pick a **type**:
   - **Single choice** — the listing has exactly one value (shown to visitors as a dropdown, checkbox list, or typeahead).
   - **Multiple choice** — the listing can have several values; visitors can select more than one.
   - **Yes/No toggle** — a single on/off switch per listing (e.g. "Wheelchair accessible"). No option list to manage — just an optional colour if you want to use it to colour pins (see below).
   - **Free text** — a free-text tag visitors filter with a type-to-search box.
2. **Key** — each field has a short **key** (auto-generated from the label). This is the column name used in CSV/Sheet imports (`filter_<key>`). The key can't be changed once options exist, so imports keep matching.
3. **Options** — for single/multiple choice fields, add the option list (each with an optional colour). You can also let them build themselves: importing via CSV or Google Sheets **creates any new option automatically** from the values in the sheet, so you don't have to type every category by hand. Option labels can be renamed freely; the underlying import value stays stable. In the published search bar, only options that at least one listing actually uses are shown — empty options (and any select field with no populated options) are hidden automatically.
4. **Show in search bar** — turn this on for each field you want visitors to see, and choose the **control** (dropdown, checkbox list, or typeahead). Only valid combinations are offered (e.g. dropdown isn't available for multiple-choice fields).
5. **Order** — use the up/down arrows to set the order fields appear in the search bar.
6. **Archive / Delete** — archive hides a field without losing its data; delete (type-to-confirm) permanently removes the field, its options, and all listing tags.

Filter fields, options, and display settings follow the **draft → publish** cycle: they appear in your live preview immediately but only reach visitors when you **Publish**. Matching within one field is "any of" (OR); across different fields a listing must match **all** active filters (AND) — the same behaviour as group and continent filters.

Tag listings with filter values in three ways: individually (the **Data → Manual entry** editor), in bulk (select rows in the manual table, then **Bulk edit filters**), or via **CSV / Google Sheets** using `filter_<key>` columns. For a Yes/No field, the cell just needs a recognisable Yes (`yes`/`y`/`true`/`1`) or No (`no`/`n`/`false`/`0`) — blank means "not set", same as No.

**Colour pins by** — at the top of the Filters panel, choose which field's option colours set each pin's colour, in place of Group. Only single-choice and Yes/No fields can be picked (a listing can only have one pin colour). Choosing "Group (default)" keeps today's behaviour — every existing map is set to this until you change it. This setting saves immediately and updates your live preview straight away; visitors see it once you **Publish**.

### Co-located pins (same address)

When two or more listings share the exact same address, the map handles them automatically:

- At lower zoom levels they appear as a **cluster** showing the count.
- Clicking the cluster **zooms to level 17** and then **fans the pins out** in a circle with connecting lines so each one is individually clickable.
- If you are already at zoom 17 or above, clicking the cluster fans them out immediately.
- Click any spread pin to open its listing. Click the map background or zoom out to collapse the fan.

### Search panel (published map)

The whole panel only appears if **Show search panel** is on (see **Display options** below). When it is, the panel sits flush to the **top-left** of the published map, full height, and is laid out top to bottom as:

1. **Logo** *(toggle: Show logo)* — the image you upload in the **Search** settings panel (optional).
2. **Title** *(toggle: Show title)* — your map name.
3. **Description** — the text from the **General** panel's Description field (only shown if set).
4. **Search & filter** — a search box (find listings or jump to a place/location), plus **filter lozenges** for each group. Tap a lozenge to show only that group on the map and in the list; tap again to clear. Lozenges use each group's colour and border. When the **continent filter** is enabled, a second row of continent chips appears (derived automatically from each listing's country); these combine with the group filters. Any **custom filter fields** you set to show in the search bar (see **Filters panel**) appear here too, as dropdowns, checkbox lozenges, or type-to-search boxes.
5. **Key** *(toggle: Show groups key)* — every group listed in your chosen group order with a colour square.
6. **Listings** *(toggle: Show listings)* — all listings in **alphabetical order**, each showing the logo (left), organisation name, city and country, and its group label. This list scrolls to the bottom of the screen.

**Styling the panel (Search settings):**

- **Display options** — at the top of the **Search** panel:
  - **Show search panel** — master switch for the whole panel (logo, title, search & filter, key, listings). Off hides all of it. On by default.
  - **Show logo** — on by default; only has a visible effect once a logo is uploaded below.
  - **Show title** — shows/hides the map name at the top of the panel. On by default.
  - **Show groups key** — shows/hides the Key section. On by default.
  - **Show listings** — shows/hides the scrolling listings list. On by default.
  - *(Display continent filter is currently hidden from this panel — see note below.)*
- **Logo** — Upload an SVG, PNG, JPG or WebP (max 500 KB) with a live preview; use **Remove** to clear it.
- **Background colour** and **Background transparency** — the panel's background.
- **Font colour** — text colour for the title, description, section labels, filter labels, inactive filter tabs (lozenges), and the Key. Does **not** change listing card text (those stay dark on the listing background).
- **Search listing background colour**, **Search listing border**, and **Search listing transparency** — the appearance of each listing card.

All Search and Description settings save automatically to your draft and go live when you **Publish**.

> **Continent filter (deprecated):** the continent-filter toggle has been removed from the Search panel UI as tech debt — existing maps keep whatever setting they already had, but it can no longer be changed from the dashboard.

**Sub-navigation** (when editing a map):

- **Design** — Map designer (this page)
- **Data** — CSV upload and Google Sheets
- **Stats** — Visitor analytics (published embed only)

---

## Importing data

Open **Data** from the map sub-nav (`/client/maps/<id>/data`).

### CSV upload

1. **Download template** — CSV with expected columns.
2. Fill columns such as:  
   `name`, `address`, `postcode`, `country`, `lat`, `lng`, `website_url`, `email`, `phone`, `logo_url`, `notes_html`, `allow_html`, `group_name`, `is_active`.  
   **name** is required; leave `lat`/`lng` blank to geocode addresses (if enabled).  
   If the map has custom **filter fields**, the template also includes a `filter_<key>` column per field. Enter the option value(s) for each listing; separate multiple values with a pipe (`|`). You don't need to pre-create the options first — any value that isn't already an option is **added automatically** on import (the import summary tells you how many new options were created).
3. **Upload CSV** and choose your file.
4. Optionally enable **Geocode rows missing lat/lng**.
5. Click **Import**.

### Google Sheets

Connect a Google account, then click **Choose a file from Google Drive** to open Google's own file picker and select a Sheet, CSV, or Excel file from your Drive. The app only gets access to the file you pick — not your whole Drive. Validate columns, then sync. To import a CSV from your computer without Drive, use the **Spreadsheet / CSV** tab instead.

Under **Auto-sync schedule**, choose **Off** (manual only) or **Daily**, then pick the time of day (shown in your local time) when the sync should run each day. See [GOOGLE_SHEETS_SYNC.md](./GOOGLE_SHEETS_SYNC.md).

### Manual entry

On **Data** (`/client/maps/<id>/data`), open **Manual entry** to add, edit, or delete individual listings. Use the **Filter by name or address…** field above the table to narrow a long list. If Google Drive sync is connected, disconnect it first — manual editing is locked while sync is active.

When you change the **Address** (and leave the field, or save), latitude and longitude update automatically from geocoding. You can still override the coordinates manually if needed.

### Directory as data source

*(Requires the Directories beta — see above.)* On **Data**, the **Directories** tab lets a map read its pins live from one of your directories instead of its own listings — pick a directory and click **Use this directory**, or click **Build a directory from this map** to copy this map's own groups and listings into a brand-new directory first (you'll review and publish it, then come back here to attach it). **Building a directory from a map also carries across the map's own filter fields as categories** attached to the new directory (single-choice, multiple-choice, and Yes/No fields — free-text fields have no category equivalent and aren't carried across), so entries stay just as filterable as the source map's listings were. The Directories tab is always open, even if a Google Sheets sync is currently active — attaching a directory automatically disconnects that sync, since a map is either self-authored or directory-sourced, never both. There's no separate sync step once attached: the map's published embed shows the directory's published entries as they currently stand, and updates automatically the next time the directory is published — not on every draft edit. **Manual entry**, **Upload CSV**, and **Sync data** lock while a directory is linked; click **Disconnect** on the Directories tab to revert the map to its own listings. Note: a directory-sourced map already shows the directory's own categories as filter chips in its search bar — a directory entry's filterable metadata is **categories** (`categorisations`), the directory-side equivalent of a map's own filter fields, not the same underlying data.

**A directory entry needs coordinates to show a pin.** An entry without them still appears in the map's list panel, silently without a pin — before attaching a directory to a map, check its entries' **Pin** column (see [Managing entries](#managing-entries)) and click **Geocode missing coords** if any show **No pin**.

### Loaded Data (logo + logo background per listing)

In **Data** (`/client/maps/<id>/data`), open the **Map data** tab to set a logo and its background for each listing:

1. Use the search field to filter by listing name or address.
2. Review each listing’s **ingestion method** (**Integration**, **CSV**, or **Manual**) and logo thumbnail preview.
3. Pick a swatch per row (**None**, **Light**, **Mid**, **Dark**) or use the custom colour picker for the logo background.
4. If the listing has no logo yet, the **Logo** column shows an **Upload** control — pick an SVG, PNG, JPG or WebP (max 500 KB) to use as that listing's logo. If the listing already has a logo URL (e.g. from a CSV import or Google Sheets sync, or a URL typed in **Manual entry**), that URL always takes precedence and the upload control is hidden; clear the URL in **Manual entry** first if you want to upload a file instead.
5. Changes save immediately and appear in the listing details panel on your map preview and published map.

### Listings table

**Listings** (`.../listings`) shows all entries with search and filters.

### Sync History tab

If your map has had at least one Google Sheets sync attempt, a **Sync History** tab appears on the Data page (`/client/maps/<id>/data`).

The table shows each sync run with:

| Column | Description |
|--------|-------------|
| Started | When the sync began |
| Duration | How long it took (e.g. "3s", "1m 12s") |
| Status | Success, Warning, Error, or Running |
| Provider | Always "google_sheets" for now |
| Total rows | Rows imported |
| Inserted | New rows added |
| Updated | Existing rows updated |
| Error | First 80 characters of any error message |

Click a row to expand it and see the full error code, message, and raw error detail.

Pagination: 100 rows per page, with Prev / Next controls and a "Page X of Y" indicator.

### Sync error alert on the dashboard

If any sync run has failed for your organisation, a red **Sync errors detected** alert appears at the top of **My Maps** (`/client`). Each line shows the map name, how long ago the failure occurred, and a link directly to the Sync History tab for that map.

---

## Publishing and embedding

1. Open the map designer and click **Publish** in the top navigation bar (turns amber when changes are pending).
2. Add an optional publish note and confirm **Publish**.
3. Copy the **embed URL** from the publish panel (e.g. `/your-org/your-map` or `/embed?map=<MAP_ID>`). The live embed shows only the map — no Layercake header or footer.
4. Use **Launch map** to open the live embed in a new tab.
5. Paste the **embed code** on your site. Include `allowfullscreen` on the `<iframe>` so visitors can expand the map to the full browser window (without it, fullscreen only fills the iframe box).

Only **published** maps are visible on the embed.

**Fullscreen in a directory:** When a map is embedded in a published directory, its sidebar (search, filters, listings) is hidden because the directory page does the filtering. The ⛶ button now expands the map to the whole browser window (directory pages include `allowfullscreen` on the map frame), and the sidebar is shown while it is fullscreen so visitors can still search and filter. The fullscreen sidebar follows the map's settings: the map's filter fields are shown, and the search box and group buttons appear only if **Show search** / **Show group dropdowns** are on for the map. It hides again on exit. Directories must be republished to pick up the fix.

**Fullscreen zoom:** Normally the map ignores mouse-wheel/trackpad scrolling so the surrounding page can still scroll (visitors zoom with the +/− buttons, or Ctrl/⌘ + scroll). When a visitor enters **fullscreen** (the ⛶ button), the standard Google Maps gestures take over — scroll-to-zoom, pinch-to-zoom and one-finger pan all work — and revert automatically on exit.

---

## Analytics (Stats)

Open **Stats** from the map sub-nav for visitor engagement on your published embed. The dashboard includes daily charts, a conversion funnel, **Top listings** (interactions per listing), and **Top search queries**. See [MAP_ENGAGEMENT.md](./MAP_ENGAGEMENT.md).

---

## Team

Owners and managers can open **Team** (`/client/team`) to:

- View members and roles (Owner, Manager, Member), plus anyone with an **Invite pending**
- See each person’s **status** (Active, Invite pending, Awaiting verification, etc.) and **last logged in**
- **Send invitation email** to a colleague’s address
- **Cancel** a pending invitation if needed
- Invited people join with the access level you chose. **Members** can open every directory in your organisation (there is no directory picking for new invitations, and no map picking on the invite form; tick the maps a Member can use on the Team page once they have joined, under **Map access**); **Managers** also manage the team and organisation settings; **Primary contacts** are managers who are also marked as a primary contact. More than one primary contact is fine.
- Older Members who were set up with per-directory checkboxes keep them. Click **Give access to all** on their row to switch them to all directories. Primary contacts show a **Primary** label, as do pending invitations for one.
- Change roles, **Make primary** / **Remove primary**, or remove members (owners and primary contacts only)

### Inviting someone

1. Enter their **email** and choose an **access level**: Member, Manager, or Primary contact. Only primary contacts (and Layercake admins) see the Primary contact option.
2. Click **Send invitation email**.
3. They receive an email: *“You’re invited to join …”* with a link to **set a password** and create their account.
4. They must sign up with the **same email** you invited.
5. When they create their account they join your organisation with exactly the access level you chose, including primary-contact status.

### When invitation is not allowed

You will see an error instead of sending email if:

| Situation | Message (typical) |
|-----------|-------------------|
| They already have a Directory Maps login | *This user already has an account. Each person can only belong to one organisation.* |
| They are on another organisation’s team | *This user already belongs to another organisation.* |
| They are already on your team | *This email is already on your team.* |
| Invite already pending | *A pending invitation already exists for this email.* |
| No team seats left on the plan | *No team seats left for this organisation: 1 seat on its plan…* — existing members and pending invitations both use a seat. Upgrade the plan or ask a Layercake admin to add a seat override. |

Invitations expire after **7 days** — send a new one if needed.

---

## Messaging

Messaging is set up in two places:

- **Organisation level — the Messaging page** (`/client/email`) holds your **sending profiles**: the address messages come *from*, and the domain that proves you own it. It also has a **Sent messages** log.
- **Per map and per directory — each one's own Messaging settings** choose which profile to use, switch messaging on, set test mode, and write the message text.

Nothing is sent from a map or directory until a sending profile has been chosen for it.

Messaging requires the **Professional plan or above**. On the Basic plan the screens show a note to upgrade; contact Layercake to change your plan.

### Sending profiles

Open **Messaging** (`/client/email`). The **Sending profiles** tab lists every profile with its From address, domain status, and the maps and directories using it.

Create as many profiles as you need — for example one for events and one for membership — each with its own address and domain.

1. Click **New profile**. Enter a **profile name** (only used to tell profiles apart), an optional **display name**, and the **email address** messages should come from. Click **Create profile**.
2. Under **Domain & DNS**, click **Set up domain**. Resend registers your domain and generates DNS records. If something goes wrong, a message appears directly under the button.
3. **Add the DNS records** shown to your DNS provider (where you registered or host your domain — often Cloudflare, GoDaddy, Namecheap, etc.):
   - Use the **copy button** next to each value to avoid transcription errors.
   - DNS propagation can take up to 48 hours, though it’s usually minutes.
4. Click **Verify DNS settings**. When the status badge turns green ("Verified"), messages using this profile send from your address.

If someone else manages your DNS (IT support, web agency, etc.), click **Setup instructions** (shown while verification is pending) to copy a ready-made email with all required DNS records.

**DMARC (recommended):** For the strongest deliverability, also add a `TXT` record at `_dmarc` with value `v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com`. DMARC is not required for verification but protects your domain from spoofing.

Until a profile’s domain is verified, messages send from the platform email address, shown with the profile’s **display name**.

Two profiles on the same domain (for example `info@` and `events@yourcompany.com`) share one verification — verifying one verifies both.

**Changing or deleting a profile:** changing a profile’s email address to a different domain detaches the old domain, so run **Set up domain** again. **Delete profile** asks you to confirm; any map or directory using it stops sending messages until you choose another profile for it.

### Messaging settings on a map

Open the map, then **Messaging** in the Map Settings list. (Directories: **Emails → Email settings** — see [Directory email](#directory-email).)

- **Sending profile** — choose which profile messages from this map are sent from. Until one is chosen, the enable switch is locked and messaging is off. If the profile’s domain isn’t verified yet you’ll see a note that messages use the platform address for now.
- **Enable messaging** — **Off (default):** the "Send message" button is hidden on this map. **On:** it appears on listings that have an email address. Each map has its own switch; turning it on for one map doesn’t affect your others.
- **Test mode** — **On (default):** the Send message form shows a test banner and sends to the **test recipient** you enter, not the listing’s address. **Off:** messages go to each listing’s email address. Turn it off when you are ready to go live.
- **Message text** — the **prompt message** (shown above the contact form; required when messaging is on, e.g. *"Complete the form below and we’ll pass your message on."*), the **email subject** (required when messaging is on; use `{listing}` for the listing name), and an optional **email opening message** shown at the top of the email above the visitor’s details (also supports `{listing}`).

Click **Save messaging settings**. Changes to a map apply on the published map immediately — you do not need to republish.

### Sent messages

Open the **Sent messages** tab to review contact form submissions from all your maps, newest first. Each row shows when the message was sent, which map and listing it relates to, the visitor’s details, the listing email it was sent to, and delivery status.

Click a message preview to expand the full text. If email delivery failed, the row is marked **Send failed** and you can view the error detail.

See also: [RESEND_EMAIL.md](./RESEND_EMAIL.md).

---

## Domains

The **Domains** page (`/client/domains`) lets you register your own domain or subdomain and publish a map or a directory to it. Once verified: the root of your domain shows the published entity's landing page — for a map, that's the SEO-friendly listing page, with `/map` showing the full interactive map (also usable as an iframe source elsewhere); for a directory, that's the directory's own landing page. Either way, each listing/entry gets its own page at the root.

A directory also has its own **Settings → Domain** page (owners and managers only) showing just that directory's domains, where you can add one that always publishes that directory. **Settings → Publishing** is a separate page for publishing the directory itself.

Custom domains for **maps** require the **Professional plan or above** — on the Basic plan, that option is unavailable and the section shows a note to upgrade. Custom domains for **directories** are included with early access to the Directories beta — no separate upgrade needed while that feature is in beta.

### Add a domain

1. Choose which **map or directory** this domain will publish, from the **Publishes** dropdown (each domain publishes exactly one map or directory — register a second domain if you want a different address for another one).
2. Enter the **domain or subdomain** you own, e.g. `directory.yourcompany.com` or a root domain like `yourcompany.com`. Don't include `https://` or a trailing path.
3. Click **Add domain**. Two DNS records appear — a `TXT` record (proves you own the domain) and a routing record. **A root/apex domain** (e.g. `yourcompany.com`) gets an `A` record; **a subdomain** (e.g. `directory.yourcompany.com`) gets a `CNAME` record — DNS doesn't allow a literal CNAME on a root domain, so the record type differs depending on which you use.

### Verify a domain

1. Add both records shown to your DNS provider (wherever you manage DNS for that domain — often Cloudflare, GoDaddy, Namecheap, your IT team, etc.). Use the **copy button** next to each value to avoid transcription errors. **If your provider offers a "proxy" toggle for the routing record (Cloudflare calls this the orange cloud), turn it off** — set it to "DNS only." A proxied record hides the real destination from our verification check and it will never succeed.
2. Click **Verify DNS settings**. This checks DNS ownership immediately, then connects the domain to hosting — that second part can take a minute or two the first time. DNS propagation itself can take anywhere from a few minutes to 48 hours depending on your provider. For a directory, the same step allows listing-owner sign-in emails to open that domain. Removing the domain withdraws that. There is no separate setting.
3. When the status badge turns green ("Active"), your domain is live.

### Remove a domain

Click **Remove** on a domain's card. This can't be undone — you'd need to add it again and re-verify from scratch.

---

## Integrations

The **Integrations** page (`/client/integrations`) is where your organisation connects outside services once, for use across Layercake products. Today it covers **AI providers**: Anthropic, OpenAI and Google Gemini.

Layercake provides the AI-enabled capabilities (search, content and metadata generation); the AI usage itself is billed by **your own provider account**, not by Layercake. Connecting a provider means the listing and visitor information needed for each AI request is sent to that provider under your own agreement with them.

### Connect an AI provider

1. Create an API key in your provider's console (each card links to the right page).
2. On the provider's card, click **Connect**, paste the key and click **Test & connect**. The key is tested first and only saved if it works.
3. The card turns green ("Connected") and shows the last four characters of the key. The full key is stored encrypted and can't be viewed again, by you or by Layercake staff.

### Test, replace or disconnect

- **Test connection** re-checks the stored key and shows any problem (key rejected, no access to the model, quota or billing issue). A failing connection shows as "Connection error" with the reason.
- **Replace key** tests a new key and swaps it in.
- **Disconnect** deletes the stored key. AI features that relied on it stop working until a provider is connected; everything else (browsing, keyword search, manual editing) carries on.

### Choose providers and models for each AI feature

Below the provider cards, **AI features** lists each AI task (SEO & social metadata, image alt text, Ask AI (Help me choose), listing content, content page drafts) and shows which model it currently runs on.

- **Default AI provider** applies to every feature unless that feature has its own. "Automatic" uses your first connected provider.
- **Use recommended model** (the default) lets Layercake pick the cheapest model that is suitable for the task, with a short explanation. Most tasks, such as metadata, classification and search interpretation, don't need a premium model.
- **Select model manually** lets you choose the provider and model yourself, for example to follow your own AI policy or an existing agreement. Each model shows a cost guide (£ very low cost, ££ low, £££ higher, ££££ premium). Layercake advises ("Not recommended for this task") but never stops you choosing.

The cost symbols are a rough guide, not prices; providers change prices often, so use the pricing links on the page.

### AI usage

The **AI usage** tab on the Integrations page shows the AI usage generated through Layercake, for a period you choose (last 7, 30 or 90 days, this month or last month), optionally narrowed to one directory or one provider:

- headline totals: requests, input tokens, output tokens, total tokens and an estimated provider cost;
- tokens per day;
- tables by feature (with each feature's share), by directory, and by provider and model, including the provider account each request ran on. Every request now runs on your own account; older rows from before 2026-11-17 may show "Layercake's".

Two things to keep in mind:

- **It is Layercake's usage, not your whole account.** If you use the same provider account for other things, those are not included. Older requests that ran on Layercake's own account (before 2026-11-17) are counted but flagged, because your provider didn't bill those.
- **Costs are estimates.** They use published provider pricing, shown only for models whose price is known (otherwise the page says how many requests were left out). Cached tokens, discounts, agreements, credits and currency conversion can all make your real bill differ. Your provider account is the authoritative source for billing.

### When no provider is connected

**AI only runs on your own AI account.** Layercake no longer provides an AI account to fall back on (removed 2026-11-17, including for organisations that used it before). Until you connect Anthropic, OpenAI or Google Gemini under **Integrations → AI providers**, every AI action is greyed out and says so in plain English, with a link to set it up: the "Generate with AI" buttons on entries, SEO fields, content pages and image descriptions, the bulk "Generate all entry content" and "Backfill missing metadata" actions, and the Help me choose settings. Visitors to your published site don't see Help me choose while it is unavailable, and keyword search carries on. In the claimed-listing manager, a claim user sees the same greyed-out button with a note that the directory's administrators need to connect an AI account, and can still write the listing by hand. Browsing, keyword search, publishing and manual editing are never affected.

### Bulk AI runs

Before "Generate all entry content" runs, the confirmation shows how many entries will be processed, which provider and model will do it, and, once there is usage history to base it on, a rough usage size ("Light", "Moderate", "Heavy") and an estimated provider cost where the model's prices are known. It is an estimate only; your provider account is the authoritative source for billing.

Afterwards the AI enrichment and SEO pages show how many requests and tokens the run used and how many entries failed, with the reason. After fixing the cause (for example reconnecting a provider), **Retry failed** re-queues just the failures. A job left stuck by a crashed worker is picked up again automatically.

Staff can open the same page for any customer from **Customers → (customer) → Integrations**. Connecting, testing, replacing and disconnecting are recorded in the admin event log.

---

## Archiving and restoring

You can archive a directory, a map, or (Layercake staff only) a whole customer when it is no longer needed. **Nothing is deleted.** You can restore it at any time and it comes back exactly as it was.

**What goes offline**
- An archived **directory** shows visitors a "no longer available" page, on its address and on any custom domain. Linked maps stop updating from it.
- An archived **map** and every embed of it show "This map is no longer available". Scheduled Google Sheets syncs pause.
- An archived **customer** takes all its maps and directories offline and its users cannot sign in: they see "This account is archived. Contact Layercake to restore it." Billing and plan are not changed. Items archived separately before stay archived when the customer is restored.

**What is kept:** listings, entries, pages, settings, publish history, files and queued AI jobs.

**How to archive**
1. Open the ⋯ menu on a row in **Directories**, **Maps** or **Customers** (or select several directories or maps and use **Archive…**). Directory settings and a customer's details tab also have an Archive control.
2. Read what will happen, type `ARCHIVE` in capitals and confirm. The row moves to the **Archived** view and a message appears with **Undo**.

**How to restore:** open the **Archived** view and choose **Restore** from the row's ⋯ menu, or use the **Restore** button in the banner on an archived item's page. Restoring needs no typing. If it was published, it is live again within about a minute.

**Who can:** managers of the organisation and Layercake staff can archive and restore directories and maps. Only staff can archive or restore a customer. View-only users can see archived items, read-only, with no archive or restore controls.

An archived item's pages show a banner and are read-only: you can look around and export, but not edit, publish, sync, import or invite.

## Quick reference

| Action | Where |
|--------|--------|
| Sign up / Sign in | `/signup`, `/login` |
| Upload or download a skill | **Benchmarks → Research library** |
| Create or review a benchmark | `/client/benchmarks` in an enabled workspace |
| Open a private benchmark report | `/benchmark-reports` with an active grant |
| View your maps | `/client` |
| Create a map | My Maps → New map |
| Add a map description | Map → Design → General → Description |
| Upload search-panel logo & style it (incl. font colour) | Map → Design → Search |
| Create a custom filter field | Map → Design → Filters → New filter field |
| Show a filter field in the search bar | Map → Design → Filters → Show in search bar |
| Colour pins by a category instead of Group | Map → Design → Filters → Colour pins by |
| Tag a listing's filter values | Map → Data → Manual entry → edit listing → Filters |
| Bulk-tag filter values | Map → Data → Manual entry → select rows → Bulk edit filters |
| Search manual listings | Map → Data → Manual entry → Filter by name or address |
| Import CSV / Sheets | Map → Data |
| Publish & embed URL | Map → Publish Map panel |
| View analytics | Map → Stats |
| Review sent contact messages | `/client/email` → Sent messages |
| Create a sending profile (From address) | `/client/email` → Sending profiles → New profile |
| Enable messaging on a map | Map → Messaging → choose a sending profile → Enable messaging → Save |
| Customise contact email subject and opening line | Map or directory → Messaging settings → Message text → Save |
| Turn test mode off for live contact emails | Map or directory → Messaging settings → Test mode → Save |
| Show Contact on entry pages | Directory → Emails → Email settings → sending profile chosen, messaging on, Save, then Publish (entries need an email address) |
| Configure custom sending domain | `/client/email` → Sending profiles → open a profile → Domain & DNS |
| Copy DNS setup email for IT supplier | `/client/email` → Sending profiles → open a profile → Domain & DNS → Setup instructions |
| Add a custom domain for a map or directory | `/client/domains` → Add domain |
| Add a custom domain for just one directory | Directory → Settings → Domain → Add domain |
| Verify a custom domain | `/client/domains` → Verify DNS settings |
| Add or reorder directory content pages | Directory → Pages |
| Show or hide the directory header title | Directory → Look & feel → Logo & identity → Header shows |
| Set the directory header logo height | Directory → Look & feel → Logo & identity → Logo height |
| Set the published directory favicon | Directory → Look & feel → Logo & identity → Favicon |
| Set a full-width hero banner | Directory → Look & feel → Hero banner |
| Show entries as cards instead of a list | Directory → Look & feel → Listings, then Publish |
| Set the published site's Home nav label | Directory → Settings → Home navigation label |
| Connect GA4 or GTM to a directory | Directory → Settings → Web Analytics |
| Turn on location search | Directory → Settings → Search → Location search, then Publish |
| Read a published directory's AI overview | `llms.txt` on the public site (updates when you Publish) |
| Filter a published directory by distance | Published homepage → Distance from |
| Turn on Ask AI for a directory | Directory → AI → Help me choose instructions |
| Change Ask AI colours or hide the floating Ask AI button | Directory → Look & feel → Ask AI |
| Invite team member | `/client/team` → Send invitation email |
| Accept invite (invitee) | Link in email → create account and set password → automatic sign-in |
| Listing owner sign-in | Directory header → Listing login. Once signed in, the icon opens the account menu. |

---

## Admin users

Users with **admin** access use `/admin` to manage customers and their maps. Each customer is managed from the admin customer pages (`/admin/clients/:id`), which mirror the client portal (maps, directories, categories, users, messaging, domains).

**Navigation:** The dark top bar is platform admin only (Customers, Maps, Admin Users, Leads, Logs, and so on). **Logs** is a dropdown containing **User activity**, **Error log**, and **Sync log**. **Leads** lists founding-partner enquiries submitted via the public landing page (name, email, organisation, submission date), newest first; admins can update each lead's status inline (**To be actioned**, **In progress**, **Successful**, **Lost**). When you open a customer (`/admin/clients/:id`), a second strip shows **Maps**, **Customer details**, **Users**, and **Messaging**. When you edit one of that customer’s maps (`/admin/clients/:id/maps/:mapId`), a map sub-nav appears below the breadcrumb trail — **Design**, **Data**, **Stats**, and **Publish Map** — matching the client portal layout.

When an admin creates a customer in `/admin/clients/new`, they only need:

- Customer name
- Customer slug (or leave blank to auto-suggest)

On a customer’s **Messaging** tab (`/admin/clients/:id`), admins have the same controls as the client portal: **Sending profiles** (create profiles, From address, DNS) and **Sent messages** (contact form log for that organisation). Enabling messaging, test mode and message text are on each map’s **Messaging** setting and each directory’s **Email** tab, in both the admin and client views.

On a customer's **Maps** tab, **New map** now matches the client-portal create-map form exactly (map name, web address/slug, a place search that sets the default centre/zoom, fine-tune lat/lng/zoom, list panel and clustering options). If the customer is already at their plan's map limit, clicking **New map** shows a closeable "Plan limit reached" dialog instead of opening the form — the admin isn't taken to the create-map page at all in that case.

From a customer’s **Users** tab, admins can add a user by entering:

- Email
- Name (required)
- Optional permissions (Manage maps, Manage users)

On submit, Directory Maps sends an invitation email that opens a create-account / set-password screen. The contact is linked to the customer after the invitee completes signup.

The invitation is refused up front if the customer has no free team seats (members plus pending invitations versus the plan's seat limit, including any seat override). Fix it by changing the plan or adding a `maps.seats` override on the **Entitlements** tab, then add the user again.

Admins can also remove users (including primary contacts) from the same list using the trash icon. Deleting requires typing `delete` to confirm.
If a user is associated with another customer, deletion is blocked and a warning above the table lists those customers.

In **Admin users** (`/admin/users`), open an admin user to see:

- **Details** tab (account and linked contacts)
- **Activities** tab (audit log events performed by that user)

Admins can also reset their own password from the **Admin sign-in** screen:

- Enter your admin email
- Click **Forgot password?**
- Use the reset email link to open `/reset-password` and set a new password

---

## Need help?

Contact your administrator or Layercake support. Ops: [DEPLOY.md](./DEPLOY.md), [RESEND_EMAIL.md](./RESEND_EMAIL.md).
