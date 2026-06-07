# Hacker News "Newest" — Sort Validation (Playwright + JavaScript)

A small end-to-end automation script that opens [Hacker News / newest](https://news.ycombinator.com/newest),
collects the first **100 articles**, and validates that they are sorted from **newest to oldest**.

Built with [Playwright](https://playwright.dev/) and Node.js.

## What it does

1. Launches Chromium and navigates to `news.ycombinator.com/newest`.
2. Scrapes each story's `id`, `rank`, and timestamp, then pages through the
   "More" link until exactly 100 unique articles are collected.
3. Validates that the 100 articles are ordered newest → oldest and prints a
   clear PASS / FAIL result, listing any ordering violations.

## Run it

```bash
npm install
npx playwright install chromium
node index.js
```

Expected output:

```
collected: 100
✅ PASS — all 100 articles are sorted newest to oldest
```

## Design decisions

These were deliberate choices, not defaults:

- **Timestamp source.** HN renders a human-readable age ("5 minutes ago"), but
  that text is lossy — two posts in the same minute look identical. The
  `<span class="age">` element carries a `title` attribute with a precise
  value (`ISO 8601` + Unix epoch seconds), so the script sorts on the **epoch
  integer**, not the displayed text.

- **Dedup by id.** The "More" link uses the last item as a cursor, so pages can
  occasionally repeat a row. Articles are stored in a `Map` keyed by `id`,
  which both deduplicates and preserves page order, then sliced to exactly 100.

- **Definition of "sorted."** "Newest to oldest" is treated as **non-increasing**
  time: two posts sharing the same second (a tie) are acceptable. A violation is
  only recorded when a later-listed item is *strictly newer* than the one before
  it. This is documented in the code so the intent is explicit.

- **Waiting on content, not load events.** Clicking "More" triggers a navigation.
  Scraping too early throws `Execution context was destroyed`. The fix is to wait
  on `waitForSelector("tr.athing")` — i.e. wait for the data we actually need to
  exist in the new DOM — which is both more robust and more honest than waiting
  on a generic load event.

## Possible extensions

- Run on a schedule via GitHub Actions and alert on failure.
- Cross-check timestamp order against HN item-id order (IDs are assigned
  sequentially, so they're an independent proxy for recency).
- Parameterize the target count and run headless in CI.

## Tech

JavaScript · Node.js · Playwright · Chromium