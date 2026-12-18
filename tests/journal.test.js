import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { load } from "cheerio";
import { journalPages } from "../scripts/journal.mjs";
import { renderWebsitePage, sitePages } from "../scripts/website.mjs";

test("Culture issue links to five distinct features and preserves existing page sections", async () => {
  const $ = load(await renderWebsitePage("culture"));
  const links = $(".jr-card a")
    .map((_, el) => $(el).attr("href"))
    .get();
  assert.equal(links.length, 5);
  assert.equal(new Set(links).size, 5);
  assert.equal($(".jr-card img").length, 5);
  assert.equal($('a[href="#journal"]').length, 1);
  assert.match($("#main").text(), /Culture comes first/);
  assert.match($("#main").text(), /The miles make the memories/);
  for (const link of links)
    assert.ok(sitePages.includes(link.replace(/\.html$/, "")));
});

test("each journal page has a unique route, source or image, and accessible page turns", async () => {
  const articles = JSON.parse(
    await readFile("public/website/data/journal.json", "utf8"),
  );
  assert.equal(
    journalPages.length,
    articles.reduce((n, a) => n + a.pages.length, 0),
  );
  for (const story of articles) {
    assert.ok(story.pages.length >= 3);
    assert.ok(
      (await stat(`public/website/assets/journal/${story.slug}.webp`)).size >
        1000,
    );
    for (const [i, page] of story.pages.entries()) {
      const $ = load(await renderWebsitePage(`journal-${story.slug}-${i + 1}`));
      assert.equal($("main h1").length, 1);
      assert.equal($("main h1").text(), i === 0 ? story.title : page.title);
      assert.ok($(".jr-copy").text().trim().length > 200);
      assert.equal($(".jr-numbered a").length, story.pages.length);
      assert.equal($(".jr-numbered [aria-current=step]").text(), `0${i + 1}`);
      assert.equal(
        $('a[href="culture.html"][aria-current="location"]').length,
        1,
      );
      if (i > 0)
        assert.equal(
          $(".jr-turn [rel=prev]").attr("href"),
          `journal-${story.slug}-${i}.html`,
        );
      if (i < story.pages.length - 1)
        assert.equal(
          $(".jr-turn [rel=next]").attr("href"),
          `journal-${story.slug}-${i + 2}.html`,
        );
      else assert.equal($(".jr-sources a").length, story.sources.length);
    }
  }
});
