# Shah Times public-content optimization

## What the website does now

- Public news, header, media and special-coverage cache entries use Next.js `unstable_cache` with a one-hour revalidation window. Public page ISR and the sitemap are aligned to one hour. The existing authenticated CMS revalidation endpoint can expire affected tags/paths immediately after publish, edit, unpublish or delete. Until the CMS calls that endpoint, content changes can take up to one hour to appear.
- E-paper metadata and clipping/page metadata use a ten-minute cache keyed by the selected edition and page mode. Editions, pages and legacy clipping subcollection queries use Firestore REST field projections; page queries request only image URLs, page numbers and the optional `publicClippings` array. The reader accepts a CMS-maintained `publicClippings` array on each page document, so page metadata and clipping coordinates can be read together. Until a page has that array, the website falls back to the existing `pages/{pageId}/clippings` subcollection. The per-request loader also deduplicates repeated reads of the same legacy page clipping collection.
- Public pages use one-hour ISR where route parameters permit it; the sitemap also revalidates hourly.
- Public news and media reads use the Firestore REST `StructuredQuery.select` field projection. The legacy `news` fallback requests only headline, summary, category, tags, thumbnail URL, byline and publication metadata. It does not transfer `content`, `contentHtml`, full reporter profiles, SEO maps, galleries or other unused fields for listings/search. The legacy publication states are combined into one Firestore `OR` query.
- A full article is fetched separately by document ID only when its article page/metadata is requested, with a field mask containing the article body and the metadata actually rendered by that page.
- Search filters the cached, field-projected news pages in memory instead of creating a separate full-result cache for every search term. The client debounce is 350 ms and the suggestions endpoint also uses a short shared HTTP cache.
- Article metadata and article pages use a dedicated cached article loader. When the public index is ready, only the selected full article document is fetched.
- Videos and Shorts pages load only their own media collection plus the small shared header data they need. Media documents are field-projected to title, YouTube URL/ID, thumbnail URL and creation date.
- The homepage e-paper panel and archive cards never download a full PDF merely to draw a small cover. They use the uploaded cover/page preview when present and a lightweight styled placeholder otherwise. Full PDF/PDF.js loading remains available after the visitor opens the reader.

## Public news index contract (CMS phase)

The website is prepared to use `publicNewsIndex/{newsId}`. The document ID **must match the source document ID in `news/{newsId}`**. Until the CMS backfill is complete, the website uses the legacy `news` collection but now applies Firestore field projection at query time, so the fallback also avoids downloading full article bodies for listings/search.

Recommended fields:

| Field | Purpose |
|---|---|
| `status` | Always `published` while the story is public |
| `title`, `titleHtml` | Headline and its current rich formatting |
| `slug` | Public article URL |
| `category`, `categoryId`, `categorySlug` | Category display and routing |
| `summary`, `summaryHtml` | Card/teaser summary |
| `tags`, `tagIds` | Topic navigation and filters |
| `imageUrl` | Firebase Storage image URL |
| `location` | Optional story location |
| `reporterName`, `authorName` | Listing byline |
| `createdAt`, `publishedAt`, `updatedAt` | Publication and sorting metadata |
| `readTime` | Optional precomputed display text |

Do **not** put `content`, `contentHtml`, full `reporterProfile`, large galleries, or SEO/Open Graph bodies into the public index. Those stay in `news/{newsId}` and are fetched only for the individual article.

The CMS must maintain the index on every create, edit, publish, unpublish and delete:

1. If a story is publicly published, write/update `publicNewsIndex/{newsId}` with only the fields above.
2. If a story becomes unpublished or is deleted, delete its index document.
3. After backfilling **all existing published stories**, set `publicConfig/newsIndex` to `{ "ready": true, "updatedAt": <server timestamp> }`.
4. Do not set `ready: true` before the backfill has completed. Until then, the website deliberately uses the legacy `news` fallback so no existing published story disappears.
5. After a content mutation, call `POST /api/revalidate/public-content` on the website with `Authorization: Bearer <PUBLIC_CONTENT_REVALIDATE_SECRET>` and a JSON body containing the affected `kind`: `news`, `taxonomy`, `media`, `specialCoverage`, `epaper`, or `all`. Use the narrowest matching kind to avoid invalidating unrelated caches. If omitted or unknown, the endpoint safely invalidates all public content caches.

The public Firestore rules in `firestore.rules` allow read-only access to published index entries and only the fixed `publicConfig/newsIndex` readiness document. CMS writes should use its trusted Admin SDK/server path, not public client write permissions.

## Revalidation secret

Set a long random `PUBLIC_CONTENT_REVALIDATE_SECRET` in the website server environment. The CMS must store the same value as a server-side secret and send it as a Bearer token. Never expose this secret in a `NEXT_PUBLIC_` variable or browser code.

The revalidation endpoint returns `503` until the website secret is configured and `401` for an invalid token.

## Cache behavior and deployment

- Public news/header/site data and page ISR: 3600 seconds (1 hour).
- E-paper metadata/pages/clippings: 3600 seconds (1 hour).
- Search suggestions HTTP cache: 15 seconds in browser and 60 seconds at a shared cache, with stale-while-revalidate.
- CMS-triggered invalidation uses targeted cache tags and paths. It expires affected entries immediately so the first request after publishing regenerates current content rather than briefly serving the previous version.
- The default Next.js cache uses the cache storage provided by the hosting deployment. If the site runs multiple isolated server instances, verify that the platform shares the Next.js Data Cache across instances or configure a shared cache handler so entries and invalidation tags are consistent.

## Important rollout note

Before the CMS backfill and maintenance work is completed, the public index is not considered ready. During this transition, the website remains compatible with the existing `news` collection and already applies field projection to omit full article HTML, full reporter profiles, and unrelated fields from listing/search requests. Once `publicNewsIndex` is populated and marked ready, the website can read the smaller CMS-maintained projection collection instead.


## E-paper page projection (CMS phase)

To avoid one clipping-subcollection query for every page when an edition is opened, maintain a `publicClippings` array on each `epapers/{editionId}/pages/{pageId}` document. The website reads up to 30 summaries from this array when present and uses the existing `clippings` subcollection as a backward-compatible fallback when the field is absent. An empty array means the page has been migrated and has no public clippings.

Each summary should contain `id`, `title`, `imageUrl` (or the existing `clippingUrl` / `previewUrl` alias), `updatedAt` (or `createdAt`), `x`, `y`, `width`, and `height`. Keep full-sized clipping images in Firebase Storage; only store their public URL and display coordinates in the page array. Update the array atomically whenever a clipping is created, edited, or deleted. Keep the existing nested clipping documents during rollout so older website versions remain compatible. The existing Firestore rule for published page documents already protects this embedded public metadata; do not grant public write access.


## Firestore field projection and billing

The public server data layer calls the Firestore REST `documents:runQuery` endpoint with `structuredQuery.select.fields` and calls document `get` with `mask.fieldPaths`. This is a database-side response projection: large unused fields are omitted from the response before it reaches the website server. The requests are unauthenticated public reads using the Firebase web API key, so the existing Firestore Security Rules remain the access-control boundary. Never put service-account credentials in this public read path.

This optimization targets the billed **Cloud Firestore Internet Data Transfer Out** SKU. It does not reduce the document-read count for documents still returned, and it does not itself reduce Firebase Storage image/PDF egress. Measure those separately in Google Cloud Billing.


## Firestore transfer and cache-size controls

- Public news, media, taxonomy, special-coverage and e-paper reads use Firestore REST field projections (`StructuredQuery.select` / document masks), so list and metadata requests do not transfer article bodies or unrelated fields.
- Published news and media are loaded in stable cursor pages of 500 documents. Each page is cached separately for 3600 seconds so large collections cannot create one oversized Next.js `unstable_cache` entry.
- Search filters the already cached projected news pages instead of creating another potentially oversized cache entry containing all matches.
- Special-coverage link metadata is cached separately from the resolved story objects, avoiding repeated reads of the coverage collection.
- Full article HTML is fetched only for the requested article route.
- E-paper edition, page and clipping metadata use selected fields. The PDF is not downloaded just to draw a homepage/archive cover; the reader still loads it when the user opens an edition.
- Public REST requests remain read-only and continue to be governed by the existing Firestore Security Rules. No public write permissions were added.

These changes reduce the amount of data returned by Firestore and avoid the oversized cache entries seen in the production-build log (approximately 4.38 MB). They do not prove a specific percentage of billing reduction; compare the Cloud Firestore Internet Data Transfer SKU and reads after deployment against a comparable traffic period.

## Billing region check (important)

The December billing export shows `Cloud Firestore Internet Data Transfer Out from APAC to APAC`, while the Firestore read SKU identifies the database region as Mumbai. Verify the App Engine application's region before assuming all transfer cost is caused by large documents. Firestore's pricing depends on the database location and the request destination; Google Cloud traffic within one region is free, while other inter-region routes may be billable. Check the App Engine Dashboard region or run `gcloud app describe`. App Engine's application region is fixed after creation, so do not attempt a migration without first confirming the current location and deployment architecture.


## Cache lifetime and billing trade-off

The public news, media, header, e-paper and ISR cache windows are set to one hour to reduce repeated Firestore requests when traffic repeatedly visits the same pages. This intentionally trades immediate freshness for lower recurring reads and transfer. The CMS must call the authenticated `/api/revalidate/public-content` endpoint after every content change to invalidate the relevant cache tags and paths immediately. Until that integration is active, a change may take up to one hour to appear on the public website.
