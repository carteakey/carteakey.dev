// Driver template for `utils/syndicate-to-x.mjs --via-browse`.
//
// The script injects `globalThis.__SYNDICATE_CONFIG__ = <json>;` in front of
// this file, writes the result to a temp dir, and runs it with
// `browse execute --file`. Not meant to run standalone.
//
// CONFIG shape:
// {
//   tweets: string[],      // thread texts; the first one gets the images
//   images: string[],      // local temp paths inside the browse file roots, max 4
//   reply: string | null,  // optional reply posted under the first tweet
//   dryRun: boolean,       // fill the composer but never click Post
// }
//
// Learnings encoded here (from decoding the manual flow):
// - Use data-testid selectors, not snapshot refs: refs go stale on re-render.
// - A password-manager extension popup can cover the page and block every
//   action; withPopupGuard dismisses it with a browse-level Escape and retries.
// - Clicking a photo knocks the tab into a lightbox; ensureUrl navigates back
//   to the expected URL before acting, so mid-flow page drift is survivable.
// - The profile timeline can pin an old tweet on top, so the posted tweet is
//   found by searching articles for a needle of its text, not by position.

const CONFIG = globalThis.__SYNDICATE_CONFIG__;

// Hoisted so the error path can still report what already posted; the node
// script persists progress.statusUrl to frontmatter to prevent double-posts.
const progress = { posted: [], statusUrl: null, replyPosted: false };

async function withPopupGuard(fn, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (e) {
      const msg = String((e && e.message) || e);
      if (/popup|covering the page/i.test(msg) && i < retries) {
        try {
          await browse.press({ key: "Escape" });
        } catch (_) {}
        await page.waitForTimeout(600);
        continue;
      }
      throw e;
    }
  }
}

async function ensureUrl(url) {
  if (!page.url().startsWith(url)) {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
  }
}

// Poll the current page's articles for one containing the needle text, and
// return its canonical status URL. Handles pinned tweets and lightbox drift.
async function findStatusUrl(needle) {
  for (let i = 0; i < 12; i++) {
    const href = await page.evaluate((n) => {
      const articles = Array.from(document.querySelectorAll("article"));
      for (const art of articles) {
        if (art.innerText.includes(n)) {
          const a = art.querySelector('a[href*="/status/"]');
          if (a) return a.href;
        }
      }
      return null;
    }, needle);
    if (href) {
      const m = href.match(/x\.com\/([^/]+)\/status\/(\d+)/);
      if (m) return `https://x.com/${m[1]}/status/${m[2]}`;
    }
    await page.waitForTimeout(1500);
  }
  return null;
}

async function postReply(statusUrl, text) {
  await ensureUrl(statusUrl);
  await withPopupGuard(async () => {
    const ta = page.locator('[data-testid="tweetTextarea_0"]').first();
    await ta.click();
    await page.waitForTimeout(400);
    await ta.fill(text);
  });
  await page.waitForTimeout(400);
  await withPopupGuard(() =>
    page.locator('[data-testid="tweetButtonInline"]').click(),
  );
  await page.waitForTimeout(4000);
}

async function main() {
  // 1. Compose the first tweet (images attach to it, max 4).
  await page.goto("https://x.com/compose/post", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForTimeout(3500);
  await withPopupGuard(async () => {
    const ta = page.locator('[data-testid="tweetTextarea_0"]').first();
    await ta.click();
    await ta.fill(CONFIG.tweets[0]);
  });
  if (CONFIG.images.length > 0) {
    await withPopupGuard(() =>
      page.locator('input[type="file"]').first().setInputFiles(CONFIG.images),
    );
    await page.waitForTimeout(5000);
  }

  if (CONFIG.dryRun) {
    const filled = await page.evaluate(() => {
      const el = document.querySelector('[data-testid="tweetTextarea_0"]');
      return el ? el.innerText : null;
    });
    return {
      dryRun: true,
      filled,
      images: CONFIG.images.length,
      url: page.url(),
    };
  }

  await withPopupGuard(() =>
    page.locator('[data-testid="tweetButton"]').click(),
  );
  await page.waitForTimeout(6000);

  // 2. Find the posted tweet on the profile timeline.
  await page.goto("https://x.com/home", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(2500);
  const wentToProfile = await page.evaluate(() => {
    const tab = document.querySelector(
      '[data-testid="AppTabBar_Profile_Link"]',
    );
    if (tab) {
      tab.click();
      return true;
    }
    const link = Array.from(document.querySelectorAll("a")).find(
      (a) => a.innerText.trim() === "Profile",
    );
    if (link) {
      link.click();
      return true;
    }
    return false;
  });
  if (!wentToProfile) {
    throw new Error("Could not open the profile timeline to find the post");
  }
  await page.waitForTimeout(3000);

  const firstUrl = await findStatusUrl(CONFIG.tweets[0].slice(0, 30));
  if (!firstUrl) {
    throw new Error(
      "Posted, but the tweet URL was not found on the profile timeline",
    );
  }
  progress.statusUrl = firstUrl;
  progress.posted.push(firstUrl);

  // 3. Thread: each later tweet replies to the previous one.
  let prevUrl = firstUrl;
  for (let i = 1; i < CONFIG.tweets.length; i++) {
    await postReply(prevUrl, CONFIG.tweets[i]);
    const url = await findStatusUrl(CONFIG.tweets[i].slice(0, 30));
    if (url) {
      progress.posted.push(url);
      prevUrl = url;
    }
  }

  // 4. Optional reply under the first tweet.
  if (CONFIG.reply) {
    await postReply(firstUrl, CONFIG.reply);
    progress.replyPosted = true;
  }

  return { ok: true, ...progress };
}

try {
  return await main();
} catch (e) {
  return {
    ok: false,
    error: String((e && e.message) || e),
    url: page.url ? page.url() : null,
    progress,
  };
}
