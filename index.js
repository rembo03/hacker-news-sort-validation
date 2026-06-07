// EDIT THIS FILE TO COMPLETE ASSIGNMENT QUESTION 1
const { chromium } = require("playwright");

// Scrape every story row currently on the page into plain objects.
// HN puts the story in <tr class="athing" id="..."> and the timestamp in the
// NEXT sibling row's <span class="age" title="ISO8601 epoch">.
async function scrapePage(page) {
  return page.$$eval("tr.athing", (rows) =>
    rows.map((row) => {
      const id = row.id;
      const rank = parseInt(row.querySelector(".rank")?.textContent ?? "", 10);
      const ageSpan = row.nextElementSibling?.querySelector("span.age");
      const title = ageSpan?.getAttribute("title") ?? "";
      const [iso, epoch] = title.split(" "); // e.g. "2026-06-07T12:11:03 1780834263"
      return { id, rank, iso, unixTime: Number(epoch) };
    })
  );
}

// Page through /newest (30 per page) clicking "More" until we have `target`
// unique articles, deduped by id, then return exactly the first `target`.
async function collectArticles(page, target = 100) {
  const byId = new Map(); // Map preserves insertion (page) order

  while (byId.size < target) {
    for (const article of await scrapePage(page)) {
      byId.set(article.id, article);
    }
    if (byId.size >= target) break;

    // Click "More" and wait for the new rows before scraping again,
    // otherwise we query the old DOM mid-navigation and it throws.
    await page.click("a.morelink");
    await page.waitForSelector("tr.athing");
  }

  return [...byId.values()].slice(0, target);
}

// Validate the articles are ordered newest -> oldest.
// Design choice: "sorted" = non-increasing time. Two posts sharing the same
// second (a tie) are acceptable; only a later-listed item being strictly
// NEWER than the one before it counts as a violation.
function validateSorted(articles) {
  const failures = [];
  for (let i = 0; i < articles.length - 1; i++) {
    const current = articles[i];
    const next = articles[i + 1];
    if (current.unixTime < next.unixTime) {
      failures.push({ position: i + 1, current, next });
    }
  }

  if (failures.length === 0) {
    console.log(`✅ PASS — all ${articles.length} articles are sorted newest to oldest`);
  } else {
    console.log(`❌ FAIL — ${failures.length} ordering violation(s):`);
    console.log(failures);
  }
  return failures.length === 0;
}

async function sortHackerNewsArticles() {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto("https://news.ycombinator.com/newest");

  const articles = await collectArticles(page, 100);
  console.log("collected:", articles.length);
  validateSorted(articles);

  await browser.close();
}

(async () => {
  await sortHackerNewsArticles();
})();