# aem-forms-site

Created from adobe/aem-boilerplate at 9a904130e124feebeee199f35eddb8fc8931488e.

## Local development

With the CLI that created this project available as `aem`:

```sh
aem up --studio
```

Edit local pages in `content/`. No dependency install is needed to start Studio.
For npm scripts and development tools, run `npm install`, then `npm run studio`.
`npm run dev` opens the site without Studio.
No GitHub repository, authoring connection or published site is created automatically.
After connecting GitHub and EDS, use `aem up` without `--local` for the normal origin proxy.

## Blog landing page

The `/` page is authored in `content/index.html` with the `forms-blog` template.
Its two sections contain a `columns featured` block and a `cards blog` block.
The template loads `styles/blog.css` before revealing the page, including in Studio.
Navigation and footer content live in `content/nav.html` and `content/footer.html`.
Keep images in their existing block cells; the styling also supports the paragraph
wrappers Studio generates around images.

## Inspirations and Labs

The shared navigation includes `/inspirations/` and `/labs/`, authored in
`content/inspirations/index.html` and `content/labs/index.html`. Both use the
`forms-collection` template, shared blog shell, and `styles/collection.css`.
The navigation switches to its mobile menu below 1200px to accommodate all six
links. Internal navigation marks the current page or collection.

The initial Inspirations collection contains service-request, event-registration
and feedback UI studies in `content/inspirations/adaptive-forms/`. These are
browser-only examples, not AEM Adaptive Form packages, connected forms or
downloadable AEM exports. Use synthetic data only. The `form-preview` block uses
native required-field and email validation, shows a local confirmation preview,
and supports resetting the form. It has no submission endpoint or entry storage.

Each authored `form-preview` row has a label cell and a type cell (`text`,
`email`, `select` or `textarea`). A select needs a third cell containing a list
of choices. Fields are required unless the fourth cell contains `optional`;
leave the third cell empty for an optional non-select field. Add samples under
the adaptive-forms folder and link them from the Inspirations cards. Custom
components, Interactive Communications, DoR PDFs, themes and design systems are
explicitly marked as planned collections until real samples are added.

Labs intentionally has an empty state: no experiments or access mechanism have
been supplied. Add an authored entry only with an owner-provided description,
stage, limitations, preview/access URL and feedback route. Do not imply that
experimental work is production-ready, or collect access requests without an
approved backend and data-handling policy. The official AEM Forms Early Access
link is a separate program, not enrollment in this site's Labs.

## Articles and writers

The ten articles in `content/blog/` are marked published, with December 9, 2026
publication dates matching the initial live release.
They use the `forms-article` template, shared blog navigation and
`styles/editorial.css`.
Editorial body sizing is scoped to `main` so author and article pages retain
the shared navigation typography. Author headings follow the article title
scale, with plain designation text rather than a status banner.
The homepage keeps its two authored sections and its
`columns featured` and `cards blog` blocks. Card images and headings open the full
articles through authored links; the featured image is linked too.
Article headers include an authored cover matching their landing-page card.
Keep that image and the article's `image` and `imageAlt` registry fields in sync.
Article bylines include the writer's portrait in the authored HTML. Keep its
source and alternative text aligned with the author registry. The article
template reuses that portrait and adds publication date, estimated reading time
(200 words per minute), a Share control and a scrollable Related Stories list.
Related stories show up to five other published articles, ranked by shared tags.
The layout follows the Figma detail frame with a 954px header and 710px reading
column. Covers fill a 954:251 desktop banner without letterboxing and use a
640:412 ratio on mobile. Keep important cover details near the center for the
desktop crop. Existing article sections and blocks remain authored content.
Sharing uses the device share sheet where supported, otherwise copies the link
and announces the result. Article topic links remain below the article body.
The new SVG covers are explanatory diagrams, not product screenshots.
Author article tables as `table` blocks with column labels in the first row.
The decorator restores semantic column headers and preserves inline formatting;
raw HTML tables are interpreted as block definitions by Studio.

The homepage cards block adds a collapsible **Filter by tags** panel without
changing the authored sections or block rows. Select multiple topics to show
articles matching **any** selected tag; clear filters to restore every card.
Click a topic on a card to show only articles with that topic. Click the selected
topic again to clear it. Article-page topic links open the same filtered homepage.
The `tag` query parameter preserves the selection on reload and in shared links;
multiple selected topics use repeated `tag` parameters.
The featured article is outside the filtered list and remains visible.
Tag counts describe the current card list. Communication APIs is available in
the taxonomy but currently has no matching articles, so selecting it alone shows
the empty state rather than categorizing an unrelated article.

Manage the vocabulary in the top-level `tags` array in `scripts/blog-index.json`.
Each article's `tags` array can contain multiple vocabulary entries. Keep its
`article-tags` metadata and visible tag line in the authored page consistent.
Tags appear on the homepage cards too. Invalid tag records are rejected; if
filters cannot load, the page displays an error and keeps all cards accessible.

`/authors/` lists the writer roster. Each writer has an authored profile under
`content/authors/` using the `forms-author` template and an `author-articles`
block. That block reads `scripts/blog-index.json` and lists published work,
adding a draft section only when drafts exist. Its authored rows are `View: profile` and
`Author: <writer-id>`. The directory uses `View: directory`.

The index is the listing/status source of truth. Keep article metadata,
homepage links and index entries consistent. Each article records its author ID,
version, creation and publication dates, applicability, verification limits and
sources. Creation dates are not publication dates. Run `npm run test:blog` after
editing these records.

The writer roster includes Khushwant Singh (Senior Lead), Pankaj Parashar,
Sakshi Arora, Neeraj Garg, Anurag Sharma (Head of product) and
Utkarsha Sharma (UX designer), plus Vijay Kumar Jalagiri (Senior Engineering Manager)
and Arneh Jain.
Sakshi Arora, Neeraj Garg and Arneh Jain are Computer Scientists at Adobe.
Arneh Jain writes "From Brief to Reviewed Adaptive Form with Coworker."
Vijay Kumar Jalagiri has no assigned articles yet.
Designations not supplied are shown as pending.
Author records include `designation`, `image` and `imageAlt`; keep those fields
consistent with the authored profile header. User-supplied portraits are stored
as optimized WebP files in `content/images/writers/`; the site does not hotlink
expiring LinkedIn URLs. Smaller originals are not upscaled. Use the local
`writer-placeholder.svg` for a new writer whose portrait has not been supplied.
Adobe LDAP/SSO login and profile-photo retrieval are not implemented. A future
integration needs approved identity-provider access and a trusted backend; never
collect LDAP passwords, expose service credentials or query LDAP from browser
code. Replace placeholders with approved local portraits in both the author
record and profile page when available.
Assignment does not mark a review as approved. To add another writer, obtain the
owner's approved display name and biography, add an author record and matching
profile page, then update the article's `authorId`, metadata, linked byline and
homepage card together. Never invent credentials or attribute unverified work.
The writer block rejects a `published` record without a valid publication date.
Publication status does not assert author, technical or editorial approval.
Changing this local status does not publish anything to AEM.

Product workflows have not been executed against an AEM tenant. Form filling is
Early Access, and runnable MCP/REST integrations need the authorized service
contract. The Brand Concierge article is an integration-readiness guide, not a
verified connector recipe. Preserve factual availability and integration limits
in the article body; publication is not evidence that product tests were run.

Article pages, writer pages and the landing page use `index,follow` and display
publication dates rather than draft/review banners. Do not deploy local changes
without the publishing owner's authorization. No publishing automation or schedule is set up.
The original files touched in this cycle have a rollback copy in the current
Copilot session's `files/before-blog-cycle/` directory.

# Your Project's Title...
Your project's description...

## Environments
- Preview: https://main--aemformsx--khushwantsehgal.aem.page/
- Live: https://main--aemformsx--khushwantsehgal.aem.live/

## Deployment

Code is maintained in `Khushwantsehgal/aemformsx`; authored pages are maintained
in the matching DA workspace, `https://da.live/#/khushwantsehgal/aemformsx`.
Verify a code branch on its `aem.page` URL before merging into `main`.
Back up existing DA sources before uploading changed pages, then preview and
verify all pages before publishing them live.

The committed `content/` HTML files are source copies, not code-served pages.
`.hlxignore` excludes those HTML files while allowing `/content/images/` assets
to be delivered from GitHub. Studio baselines, DA credentials and logs must not
be committed. GitHub authentication and Adobe content authentication are separate.
Publishing does not execute product procedures or establish review approvals.
Before comparing live and preview designs, use the same viewport and a fresh
browser context, and compare the delivered template metadata, HTML, CSS and JS
versions. Different browser caches or viewport widths must not prompt speculative
design changes.

### Preparing DA content locally

Run `npm run prepare:da` to generate an ignored `.da-export/` bundle. This command
does not upload, refresh preview or publish anything, and leaves Studio's authored
pages and EDS block/section structure unchanged.

The manifest lists **assets first, then pages**. When remote changes are authorized,
upload only the manifest's listed files under `source/` to the same relative
paths in the DA Source API.
In particular, local `content/images/` files must land at `/content/images/` in DA,
not `/images/`. Exported pages use absolute `content.da.live` image URLs so DA and
EDS can resolve them independently of GitHub code delivery. The bundle includes
all authored HTML and image files, excluding Studio state and credentials.
Missing referenced images stop the export rather than producing a partial bundle.
Blocks, scripts, styles, icons and the blog registry remain code assets delivered
from GitHub, not DA pages.

Uploading HTML alone is insufficient: images existing on the code preview host
does not make them available to DA's content-processing pipeline. After an
authorized media/page upload, refresh the affected previews and verify rendered
images have a nonzero natural width and that plain HTML contains no `about:error`
image sources; successful HTTP status checks alone do not catch this failure.

## Documentation

Before using the aem-boilerplate, we recommend you to go through the documentation on https://www.aem.live/docs/ and more specifically:
1. [Developer Tutorial](https://www.aem.live/developer/tutorial)
2. [The Anatomy of a Project](https://www.aem.live/developer/anatomy-of-a-project)
3. [Web Performance](https://www.aem.live/developer/keeping-it-100)
4. [Markup, Sections, Blocks, and Auto Blocking](https://www.aem.live/developer/markup-sections-blocks)

## Installation

```sh
npm i
```

## Linting

```sh
npm run lint
```

## Local development

1. Create a new repository based on the `aem-boilerplate` template
1. Add the [AEM Code Sync GitHub App](https://github.com/apps/aem-code-sync) to the repository
1. Install the [AEM CLI](https://github.com/adobe/helix-cli): `npm install -g @adobe/aem-cli`
1. Start AEM Proxy: `aem up` (opens your browser at `http://localhost:3000`)
1. Open the `{repo}` directory in your favorite IDE and start coding :)
